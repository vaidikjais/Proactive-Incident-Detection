"""
Rule-based reasoning with optional GenAI enrichment
"""

import uuid
import logging
from datetime import datetime
from typing import Optional
from collections import Counter

from .models import (
    Decision,
    IncidentPayload,
    SuggestedButton,
    SuggestedMessage,
    GenAIMetadata,
)
from .genai_client import genai_client
from .storage import storage
from .config import config

logger = logging.getLogger(__name__)


def _build_base_suggested_message() -> SuggestedMessage:
    """Return a default SuggestedMessage with structured buttons"""
    return SuggestedMessage(
        type="hsm",
        template_id="emi_incident_cover_call_v1",
        variables=["{customer_name}", "{due_date}", "{status_line}", "{action_link}"],
        buttons=[
            SuggestedButton(type="reply", title="Check Status", payload="CHECK_STATUS"),
            SuggestedButton(type="reply", title="Retry Payment", payload="RETRY_PAYMENT"),
        ],
    )


def rule_based_reason(incident_payload: IncidentPayload) -> Decision:
    """
    Deterministic rule-based reasoning for incident decisions

    Args:
        incident_payload: Incident data from Stream Aggregator

    Returns:
        Decision with rule-based reasoning
    """
    features = incident_payload.features

    # Rule-based decision logic
    if features.failure_rate >= 0.5:
        action = "escalate"
        confidence = 0.98
    elif features.failure_rate >= 0.25:
        action = "notify"
        confidence = 0.85
    elif features.p95_latency_ms >= 3000:
        action = "notify"
        confidence = 0.8
    elif features.error_code_entropy > 1.0:
        action = "escalate"
        confidence = 0.9
    elif features.total_txns < 3 and features.failure_rate > 0:
        action = "notify"
        confidence = 0.55
    else:
        action = "ignore"
        confidence = 0.05

    # Compute cohort query (dominant region)
    regions = [txn.region for txn in features.sample_transactions] if features.sample_transactions else []
    if regions:
        region_counts = Counter(regions)
        dominant_region = region_counts.most_common(1)[0][0]
        cohort_query = f"region:{dominant_region}"
        cohort_count = region_counts[dominant_region]
    else:
        cohort_query = "region:unknown"
        cohort_count = 0

    # Create base suggested message structure (structured buttons)
    suggested_messages = [_build_base_suggested_message()]

    # Generate decision ID
    decision_id = f"DEC_{int(datetime.now().timestamp() * 1000)}_{uuid.uuid4().hex[:8]}"

    # Generate appropriate rationale based on action
    if action == "escalate":
        if features.failure_rate >= 0.5:
            rationale = "Critical failure rate detected, immediate escalation required."
        elif features.error_code_entropy > 1.0:
            rationale = "Diverse error codes suggest a systemic issue, requiring escalation."
        else:
            rationale = "Rule-based escalation triggered."
    elif action == "notify":
        if features.failure_rate >= 0.25:
            rationale = "Elevated failure rate, notification to relevant teams."
        elif features.p95_latency_ms >= 3000:
            rationale = "High P95 latency, indicating performance degradation."
        elif features.total_txns < 3 and features.failure_rate > 0:
            rationale = "Low transaction volume with failures, potential early warning."
        else:
            rationale = "Rule-based notification triggered."
    else:  # ignore
        rationale = "No significant anomalies detected based on current rules."

    # Extract cohort information from features
    cohort_customers = getattr(features, 'cohort_customers', None)
    cohort_size = getattr(features, 'cohort_size', None)

    # Create base decision
    decision = Decision(
        id=decision_id,
        incident_id=incident_payload.id,
        action=action,
        confidence=confidence,
        rationale=rationale,
        cohort_query=cohort_query,
        cohort_count=cohort_count,
        cohort_customers=cohort_customers,
        cohort_size=cohort_size,
        suggested_messages=suggested_messages,
        created_at=datetime.now(),
        source="rule_based",
    )

    return decision


async def handle_reasoning(
    incident_payload: IncidentPayload,
    idempotency_key: Optional[str] = None,
) -> Decision:
    """
    Handle reasoning workflow with optional GenAI enrichment

    Args:
        incident_payload: Incident data
        idempotency_key: Optional idempotency key for caching

    Returns:
        Final decision with reasoning
    """
    # 1) Idempotency lookup
    if idempotency_key:
        existing = storage.get_by_idempotency(idempotency_key)
        if existing:
            logger.info(f"Idempotency hit for key={idempotency_key}, returning stored decision")
            return Decision(**existing)

    # 2) Rule-based decision
    base_decision = rule_based_reason(incident_payload)

    # Attach idempotency key if provided
    if idempotency_key:
        base_decision.idempotency_key = idempotency_key

    # Extract cohort information from incident payload features
    features = incident_payload.features
    cohort_customers = getattr(features, 'cohort_customers', None)
    cohort_size = getattr(features, 'cohort_size', None)
    
    # Set cohort information in base decision
    base_decision.cohort_customers = cohort_customers
    base_decision.cohort_size = cohort_size

    # 3) GenAI enrichment (if enabled)
    if config.GENAI_ENABLED:
        try:
            genai_result = await genai_client.enrich(base_decision, incident_payload)
        except Exception as e:
            genai_result = None
            logger.warning(f"GenAI client raised exception: {e}")

        if genai_result:
            # Merge GenAI outputs into the decision safely
            base_decision.source = "genai"
            base_decision.rationale = genai_result.get("rationale", base_decision.rationale)

            # Update suggested message variables to include the GenAI suggested message in 3rd slot
            if base_decision.suggested_messages and len(base_decision.suggested_messages) > 0:
                msg = base_decision.suggested_messages[0]
                genai_msg = genai_result.get("suggested_message", "")
                msg.variables = [
                    "{customer_name}",
                    "{due_date}",
                    genai_msg,
                    "{action_link}",
                ]

            # Attach genai metadata
            base_decision.genai_metadata = GenAIMetadata(
                model=config.OPENAI_MODEL,
                tokens_used=genai_result.get("tokens_used") if isinstance(genai_result, dict) else None,
                cache_hit=genai_result.get("cache_hit", False) if isinstance(genai_result, dict) else False,
                prompt=genai_result.get("prompt_text") if isinstance(genai_result, dict) else None,
            )

            logger.info(f"GenAI enrichment applied for incident={incident_payload.id}")
        else:
            # annotate fallback metadata
            base_decision.genai_metadata = GenAIMetadata(
                model=config.OPENAI_MODEL,
                error="GenAI enrichment failed",
            )
            logger.info(f"GenAI enrichment unavailable for incident={incident_payload.id}; using rule-based decision")
    else:
        # Not using GenAI
        base_decision.genai_metadata = None
        logger.debug("GenAI not enabled; skipping enrichment")

    # 4) Persist final decision (best-effort)
    try:
        decision_dict = base_decision.model_dump()
        storage.save_decision(decision_dict)
        logger.info(f"Decision saved: id={base_decision.id}, action={base_decision.action}, source={base_decision.source}")
    except Exception as e:
        logger.error(f"Failed to persist decision {getattr(base_decision, 'id', 'unknown')}: {e}")

    return base_decision