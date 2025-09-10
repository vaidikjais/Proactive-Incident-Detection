"""
Safe GenAI client wrapper for OpenAI integration
"""

import json
import hashlib
import asyncio
import re
from typing import Dict, Any, Optional
from datetime import datetime, timedelta
import httpx
import logging

from .config import config
from .models import Decision

logger = logging.getLogger(__name__)


class GenAIClient:
    """Safe wrapper around OpenAI API with caching and limits"""

    def __init__(self):
        self.cache: Dict[str, Dict[str, Any]] = {}
        self.base_url = "https://api.openai.com/v1"

    def _get_cache_key(self, base_decision: Decision, incident_payload) -> str:
        """
        Generate a stable cache key using the incident id and a few numeric features.
        Uses incident_id + action + failure_rate + p95_latency + top error codes.
        """
        try:
            features = incident_payload.features
            top_errors = sorted(list(features.error_code_counts.keys()))[:2]
            cache_data = {
                "incident_id": getattr(incident_payload, "id", None),
                "action": base_decision.action,
                "confidence": round(float(base_decision.confidence), 3),
                "failure_rate": round(float(getattr(features, "failure_rate", 0.0)), 4),
                "p95_latency_ms": int(getattr(features, "p95_latency_ms", 0)),
                "top_errors": top_errors,
            }
        except Exception:
            # Fallback minimal key if payload shape unexpected
            cache_data = {
                "incident_id": getattr(incident_payload, "id", str(base_decision.incident_id)),
                "action": base_decision.action,
            }

        cache_str = json.dumps(cache_data, sort_keys=True)
        return hashlib.md5(cache_str.encode()).hexdigest()

    def _is_cache_valid(self, cache_entry: Dict[str, Any]) -> bool:
        """Check if cache entry is still valid"""
        if not cache_entry:
            return False
        try:
            cached_at = datetime.fromisoformat(cache_entry["cached_at"])
            return datetime.now() - cached_at < timedelta(seconds=config.GENAI_CACHE_TTL_SEC)
        except Exception:
            return False

    def _build_prompt(self, base_decision: Decision, incident_payload) -> tuple[str, str, str]:
        """Build system and user prompts for OpenAI"""
        features = incident_payload.features
        top_errors = list(features.error_code_counts.keys())[:2]
        
        # Include cohort information if available
        cohort_info = ""
        if hasattr(features, 'cohort_customers') and features.cohort_customers:
            cohort_info = f", cohort_size={len(features.cohort_customers)}"

        system_prompt = (
            "You are a short, factual incident reasoner for payments systems. "
            "Output compact JSON only with keys: rationale, suggested_message, followups. "
            "Keep the message neutral, avoid PII, and keep fewer than 40 words for suggested_message."
        )

        user_prompt = (
            f"Features: failure_rate={features.failure_rate:.2f}, "
            f"p95_latency={features.p95_latency_ms}ms, "
            f"top_errors={top_errors}{cohort_info}\n"
            f"Base decision: {base_decision.action} (confidence={base_decision.confidence:.2f})\n"
            f"Return JSON exactly: {{\"rationale\":\"...\",\"suggested_message\":\"...\",\"followups\":[\"...\",\"...\"]}}"
        )

        # Combine prompts for storage
        full_prompt = f"System: {system_prompt}\n\nUser: {user_prompt}"

        return system_prompt, user_prompt, full_prompt

    def _extract_json_from_text(self, text: str) -> str:
        """
        Extract JSON substring from text. This tries a few heuristics:
         - strip triple-backtick fences
         - find first '{' ... '}' JSON object if extra text exists
        """
        text = text.strip()

        # Remove common markdown fences
        if text.startswith("```json"):
            text = text[len("```json") :].strip()
            if text.endswith("```"):
                text = text[: -3].strip()
        elif text.startswith("```"):
            text = text[3:].strip()
            if text.endswith("```"):
                text = text[: -3].strip()

        # If it looks like direct JSON, return
        if text.startswith("{") and text.endswith("}"):
            return text

        # Otherwise try to extract first {...} block using regex (non-greedy)
        match = re.search(r"(\{(?:.|\n)*\})", text)
        if match:
            return match.group(1)

        # Fallback: return full text (will likely fail JSON parse)
        return text

    def _validate_response(self, response_text: str) -> Dict[str, Any]:
        """Validate and parse OpenAI response and ensure it has the required keys"""
        try:
            json_text = self._extract_json_from_text(response_text)

            data = json.loads(json_text)

            # Validate required keys
            required_keys = ["rationale", "suggested_message", "followups"]
            if not all(key in data for key in required_keys):
                raise ValueError(f"Missing required keys: {required_keys}")

            # Validate types
            if not isinstance(data["rationale"], str):
                raise ValueError("rationale must be string")
            if not isinstance(data["suggested_message"], str):
                raise ValueError("suggested_message must be string")
            if not isinstance(data["followups"], list):
                raise ValueError("followups must be list")

            # Safety checks
            rationale = data["rationale"].lower()
            message = data["suggested_message"].lower()

            # Check for PII requests or hallucination indicators
            unsafe_phrases = [
                "personal information",
                "pii",
                "social security",
                "ssn",
                "credit card number",
                "account number",
                "phone number",
                "i don't know",
                "i cannot",
                "i'm not sure",
                "as an ai",
            ]

            for phrase in unsafe_phrases:
                if phrase in rationale or phrase in message:
                    raise ValueError(f"Unsafe content detected: {phrase}")

            return data

        except json.JSONDecodeError as e:
            raise ValueError(f"Invalid JSON response: {e}")
        except Exception as e:
            raise ValueError(f"Response validation failed: {e}")

    async def enrich(self, base_decision: Decision, incident_payload) -> Optional[Dict[str, Any]]:
        """
        Enrich decision with GenAI reasoning

        Returns:
            Dict with rationale, suggested_message, followups, prompt_text, tokens_used, cache_hit or None if failed
        """
        if not config.GENAI_ENABLED:
            return None

        # Build prompts
        system_prompt, user_prompt, full_prompt = self._build_prompt(base_decision, incident_payload)

        # Handle MOCK_MODE
        if config.MOCK_MODE:
            mock_result = {
                "rationale": f"Mock GenAI rationale for {base_decision.action} action with {base_decision.confidence:.2f} confidence",
                "suggested_message": "Mock: Please check your payment status",
                "followups": ["Check payment history", "Contact support"],
                "prompt_text": full_prompt,
                "tokens_used": 0,
                "cache_hit": False
            }
            logger.info(f"GenAI MOCK_MODE response for incident={getattr(incident_payload, 'id', 'unknown')}")
            return mock_result

        # Check cache first
        cache_key = self._get_cache_key(base_decision, incident_payload)
        if cache_key in self.cache and self._is_cache_valid(self.cache[cache_key]):
            cached_result = self.cache[cache_key]["result"]
            cached_result["cache_hit"] = True
            cached_result["prompt_text"] = full_prompt  # Include prompt text even for cached results
            logger.debug(f"GenAI cache hit for key={cache_key}")
            return cached_result

        headers = {"Authorization": f"Bearer {config.OPENAI_API_KEY}", "Content-Type": "application/json"}

        payload = {
            "model": config.OPENAI_MODEL,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
            "max_tokens": config.GENAI_MAX_TOKENS,
            "temperature": config.GENAI_TEMPERATURE,
        }

        last_error = None
        for attempt in range(config.GENAI_RETRY_COUNT + 1):
            try:
                timeout_val = config.GENAI_TIMEOUT_SEC
                async with httpx.AsyncClient(timeout=timeout_val) as client:
                    resp = await client.post(f"{self.base_url}/chat/completions", headers=headers, json=payload)
                    if resp.status_code != 200:
                        raise httpx.HTTPError(f"HTTP {resp.status_code}: {resp.text}")

                    resp_json = resp.json()
                    # Safely access choice content
                    content = resp_json.get("choices", [{}])[0].get("message", {}).get("content", "")
                    if not content:
                        raise ValueError("Empty content from GenAI response")

                    # Validate and parse response content to JSON dict
                    result = self._validate_response(content)
                    result["cache_hit"] = False
                    result["prompt_text"] = full_prompt
                    
                    # Extract tokens_used from response
                    tokens_used = resp_json.get("usage", {}).get("total_tokens", 0)
                    result["tokens_used"] = tokens_used

                    # Cache the result (store minimal info)
                    self.cache[cache_key] = {"result": result, "cached_at": datetime.now().isoformat()}

                    logger.info(f"GenAI enrichment succeeded for incident={getattr(incident_payload, 'id', 'unknown')}, tokens_used={tokens_used}")
                    return result

            except Exception as e:
                last_error = e
                logger.warning(f"GenAI attempt {attempt + 1} failed: {e}")
                if attempt < config.GENAI_RETRY_COUNT:
                    # small backoff
                    await asyncio.sleep(0.5 * (attempt + 1))
                continue

        logger.error(f"GenAI enrichment failed after {config.GENAI_RETRY_COUNT + 1} attempts: {last_error}")
        return None


# Global client instance
genai_client = GenAIClient()