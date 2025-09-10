"""
Pydantic models for Agentic Reasoner service
"""

from datetime import datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


class Transaction(BaseModel):
    """Transaction model from incident payload"""
    txn_id: str
    customer_id: str
    region: str
    amount: int
    status: str
    error_code: Optional[str] = None
    latency_ms: int
    payment_method: str
    due_date: str
    timestamp: str


class Features(BaseModel):
    """Feature vector from incident payload"""
    total_txns: int
    failure_rate: float
    avg_latency_ms: float
    p95_latency_ms: float
    error_code_counts: Dict[str, int]
    error_code_entropy: float
    unique_customers: int
    sample_transactions: List[Transaction]
    cohort_customers: Optional[List[str]] = None
    cohort_size: Optional[int] = None


class IncidentPayload(BaseModel):
    """Incident payload from Stream Aggregator"""
    id: str
    timestamp: str
    features: Features
    score: Optional[float] = None
    reason: str
    sample_transactions: List[Transaction]
    status: str = "created"

    
class SuggestedButton(BaseModel):
    """Structured button for HSM / interactive messages"""
    type: str = Field("reply", description="Button type, e.g., 'reply' or 'url'")
    title: str = Field(..., description="Button label shown to user")
    payload: str = Field(..., description="Internal payload or deep link identifier")

class SuggestedMessage(BaseModel):
    """Suggested message structure (HSM-like)"""
    type: str = Field("hsm", description="Message format/type")
    template_id: str = Field(..., description="Pre-approved HSM template id")
    variables: List[str] = Field(..., description="Template variables placeholders")
    buttons: List[SuggestedButton] = Field(..., description="Structured action buttons")


class ToolCall(BaseModel):
    """Tool call for agentic actions"""
    id: str = Field(..., description="Unique tool call ID")
    type: str = Field(..., description="Tool type, e.g., 'function'")
    function: Dict[str, Any] = Field(..., description="Function call details")
    
class GenAIMetadata(BaseModel):
    """Metadata from GenAI enrichment"""
    model: str
    tokens_used: Optional[int] = None
    cache_hit: bool = False
    error: Optional[str] = None
    tool_calls: Optional[List[ToolCall]] = None
    # NEW: include the prompt text returned for display in UI (no PII)
    prompt: Optional[str] = None


class Decision(BaseModel):
    """Decision model with all reasoning results"""
    id: str
    incident_id: str
    action: str  # 'escalate', 'notify', 'ignore'
    confidence: float  # 0.0 to 1.0
    rationale: str
    cohort_query: str
    cohort_count: int
    # NEW: cohort customer list + size (optional for backward compat)
    cohort_customers: Optional[List[str]] = None
    cohort_size: Optional[int] = None
    suggested_messages: List[SuggestedMessage]
    created_at: datetime
    idempotency_key: Optional[str] = None
    source: str = "rule_based"  # 'rule_based' or 'genai'
    genai_metadata: Optional[GenAIMetadata] = None

    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }


# Example schemas for documentation
EXAMPLE_INCIDENT_PAYLOAD = {
    "id": "INC_1705312200000_abc123",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "features": {
        "total_txns": 15,
        "failure_rate": 0.6,
        "avg_latency_ms": 2500.0,
        "p95_latency_ms": 4500.0,
        "error_code_counts": {
            "TIMEOUT": 5,
            "NETWORK_ERROR": 4
        },
        "error_code_entropy": 1.2,
        "unique_customers": 8,
        "sample_transactions": [
            {
                "txn_id": "TXN_001",
                "customer_id": "CUST_001",
                "region": "us-east",
                "amount": 1500,
                "status": "failed",
                "error_code": "TIMEOUT",
                "latency_ms": 5000,
                "payment_method": "credit_card",
                "due_date": "2024-02-15",
                "timestamp": "2024-01-15T10:29:45.000Z"
            }
        ]
    },
    "score": 0.9,
    "reason": "ML score 0.9 >= threshold 0.85",
    "sample_transactions": [],
    "status": "created"
}

EXAMPLE_DECISION = {
    "id": "DEC_1705312200000_def456",
    "incident_id": "INC_1705312200000_abc123",
    "action": "escalate",
    "confidence": 0.98,
    "rationale": "High failure rate (60%) indicates systemic payment processing issues requiring immediate escalation to engineering team.",
    "cohort_query": "region:us-east",
    "cohort_count": 5,
    "suggested_messages": [
        {
            "type": "hsm",
            "template_id": "emi_incident_cover_call_v1",
            "variables": ["{customer_name}", "{due_date}", "{status_line}", "{action_link}"],
            "buttons": ["Check Status", "Retry Payment"]
        }
    ],
    "created_at": "2024-01-15T10:30:05.000Z",
    "idempotency_key": "abc123",
    "source": "genai",
    "genai_metadata": {
        "model": "gpt-3.5-turbo",
        "tokens_used": 45,
        "cache_hit": False
    }
}
