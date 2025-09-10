"""
Unit tests for Agentic Reasoner service
"""

import pytest
import json
import tempfile
import os
from datetime import datetime
from unittest.mock import patch, AsyncMock, Mock

from src.models import IncidentPayload, Features, Transaction, Decision
from src.reasoner import rule_based_reason, handle_reasoning
from src.storage import storage
from src.config import config


@pytest.fixture
def sample_transactions():
    """Sample transactions for testing"""
    return [
        Transaction(
            txn_id="TXN_001",
            customer_id="CUST_001",
            region="us-east",
            amount=1000.0,
            status="failed",
            error_code="INSUFFICIENT_FUNDS",
            latency_ms=1500,
            payment_method="credit_card",
            due_date="2024-01-15",
            timestamp="2024-01-01T10:00:00Z"
        ),
        Transaction(
            txn_id="TXN_002",
            customer_id="CUST_002",
            region="us-west",
            amount=2000.0,
            status="success",
            error_code=None,
            latency_ms=800,
            payment_method="bank_transfer",
            due_date="2024-01-16",
            timestamp="2024-01-01T10:01:00Z"
        ),
        Transaction(
            txn_id="TXN_003",
            customer_id="CUST_003",
            region="us-east",
            amount=500.0,
            status="failed",
            error_code="NETWORK_ERROR",
            latency_ms=3000,
            payment_method="paypal",
            due_date="2024-01-17",
            timestamp="2024-01-01T10:02:00Z"
        )
    ]


@pytest.fixture
def sample_incident_payload(sample_transactions):
    """Sample incident payload for testing"""
    features = Features(
        total_txns=3,
        failure_rate=0.67,  # 2 out of 3 failed
        avg_latency_ms=1766.67,
        p95_latency_ms=3000,
        error_code_counts={"INSUFFICIENT_FUNDS": 1, "NETWORK_ERROR": 1},
        error_code_entropy=1.0,
        unique_customers=3,
        sample_transactions=sample_transactions
    )
    
    return IncidentPayload(
        id="INC_001",
        timestamp="2024-01-01T10:05:00Z",
        features=features,
        score=0.95,
        reason="High failure rate detected",
        sample_transactions=sample_transactions,
        status="active"
    )


class TestRuleBasedReasoning:
    """Test rule-based reasoning logic"""
    
    def test_high_failure_rate_escalation(self, sample_incident_payload):
        """Test escalation for high failure rate"""
        decision = rule_based_reason(sample_incident_payload)
        
        assert decision.action == "escalate"
        assert decision.confidence == 0.98
        assert "Critical failure rate" in decision.rationale
        assert decision.cohort_query == "region:us-east"  # Dominant region
        assert decision.cohort_count == 2  # 2 unique customers in us-east
        assert decision.source == "rule_based"
    
    def test_medium_failure_rate_notification(self):
        """Test notification for medium failure rate"""
        features = Features(
            total_txns=4,
            failure_rate=0.3,  # 30% failure rate
            avg_latency_ms=1000,
            p95_latency_ms=1500,
            error_code_counts={"TIMEOUT": 1},
            error_code_entropy=0.5,
            unique_customers=4,
            sample_transactions=[]
        )
        
        incident = IncidentPayload(
            id="INC_002",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.7,
            reason="Medium failure rate",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "notify"
        assert decision.confidence == 0.85
        assert "Elevated failure rate" in decision.rationale
    
    def test_high_latency_notification(self):
        """Test notification for high P95 latency"""
        features = Features(
            total_txns=5,
            failure_rate=0.1,  # Low failure rate
            avg_latency_ms=2000,
            p95_latency_ms=3500,  # High P95 latency
            error_code_counts={},
            error_code_entropy=0.0,
            unique_customers=5,
            sample_transactions=[]
        )
        
        incident = IncidentPayload(
            id="INC_003",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.6,
            reason="High latency",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "notify"
        assert decision.confidence == 0.80
        assert "High P95 latency" in decision.rationale
    
    def test_high_entropy_escalation(self):
        """Test escalation for high error code entropy"""
        features = Features(
            total_txns=6,
            failure_rate=0.2,  # Low failure rate
            avg_latency_ms=1000,
            p95_latency_ms=1500,
            error_code_counts={"ERROR_A": 1, "ERROR_B": 1, "ERROR_C": 1},
            error_code_entropy=1.5,  # High entropy
            unique_customers=6,
            sample_transactions=[]
        )
        
        incident = IncidentPayload(
            id="INC_004",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.8,
            reason="High entropy",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "escalate"
        assert decision.confidence == 0.90
        assert "Diverse error codes" in decision.rationale
    
    def test_low_volume_early_warning(self):
        """Test notification for low volume with failures"""
        features = Features(
            total_txns=2,  # Low volume
            failure_rate=0.2,  # 20% failure rate (below 0.25 threshold)
            avg_latency_ms=1000,
            p95_latency_ms=1500,
            error_code_counts={"ERROR_A": 1},
            error_code_entropy=0.0,
            unique_customers=2,
            sample_transactions=[]
        )
        
        incident = IncidentPayload(
            id="INC_005",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.6,
            reason="Low volume warning",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "notify"
        assert decision.confidence == 0.55
        assert "Low transaction volume" in decision.rationale
    
    def test_no_anomaly_ignore(self):
        """Test ignore for no significant anomalies"""
        features = Features(
            total_txns=10,
            failure_rate=0.05,  # Very low failure rate
            avg_latency_ms=500,
            p95_latency_ms=1000,
            error_code_counts={},
            error_code_entropy=0.0,
            unique_customers=10,
            sample_transactions=[]
        )
        
        incident = IncidentPayload(
            id="INC_006",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.1,
            reason="No anomalies",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "ignore"
        assert decision.confidence == 0.05
        assert "No significant anomalies" in decision.rationale
    
    def test_cohort_customers_inclusion(self):
        """Test that cohort_customers and cohort_size are included in decision"""
        features = Features(
            total_txns=5,
            failure_rate=0.4,  # High failure rate
            avg_latency_ms=2000,
            p95_latency_ms=3000,
            error_code_counts={"TIMEOUT": 2},
            error_code_entropy=0.5,
            unique_customers=5,
            sample_transactions=[],
            cohort_customers=["CUST001", "CUST002", "CUST003"],
            cohort_size=3
        )
        
        incident = IncidentPayload(
            id="INC_007",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.8,
            reason="High failure rate with cohort",
            sample_transactions=[],
            status="active"
        )
        
        decision = rule_based_reason(incident)
        
        assert decision.action == "notify"  # 40% failure rate triggers notify
        assert decision.cohort_customers == ["CUST001", "CUST002", "CUST003"]
        assert decision.cohort_size == 3


class TestHandleReasoning:
    """Test the full reasoning pipeline"""
    
    @pytest.mark.asyncio
    async def test_rule_based_only(self, sample_incident_payload):
        """Test reasoning without GenAI enrichment"""
        # Mock the config to disable GenAI
        mock_config = Mock()
        mock_config.GENAI_ENABLED = False
        with patch('src.reasoner.config', mock_config):
            decision = await handle_reasoning(sample_incident_payload)
            
            assert decision.action == "escalate"
            assert decision.source == "rule_based"
            assert decision.genai_metadata is None
    
    @pytest.mark.asyncio
    async def test_with_idempotency_key(self, sample_incident_payload):
        """Test idempotency key handling"""
        idempotency_key = "test-key-123"
        
        # First call
        decision1 = await handle_reasoning(sample_incident_payload, idempotency_key)
        
        # Second call with same key should return cached result
        decision2 = await handle_reasoning(sample_incident_payload, idempotency_key)
        
        assert decision1.id == decision2.id
        assert decision1.idempotency_key == idempotency_key
        assert decision2.idempotency_key == idempotency_key
    
    @pytest.mark.asyncio
    async def test_genai_enrichment_success(self, sample_incident_payload):
        """Test successful GenAI enrichment"""
        mock_genai_result = {
            "rationale": "GenAI: High failure rate indicates systemic payment processing issues.",
            "suggested_message": "Payment system experiencing issues. Please try again later.",
            "tokens_used": 80,
            "cache_hit": False,
            "prompt_text": "System: You are a short, factual incident reasoner...\n\nUser: Features: failure_rate=0.67..."
        }
        
        mock_config = Mock()
        mock_config.GENAI_ENABLED = True
        mock_config.MOCK_MODE = False
        mock_config.OPENAI_MODEL = "gpt-3.5-turbo"
        
        with patch('src.reasoner.config', mock_config), \
             patch('src.reasoner.genai_client.enrich', return_value=mock_genai_result):
            
            decision = await handle_reasoning(sample_incident_payload)
            
            assert decision.source == "genai"
            assert "GenAI: High failure rate" in decision.rationale
            assert decision.genai_metadata is not None
            assert decision.genai_metadata.model == "gpt-3.5-turbo"
            assert decision.genai_metadata.tokens_used == 80
            assert decision.genai_metadata.prompt == "System: You are a short, factual incident reasoner...\n\nUser: Features: failure_rate=0.67..."
    
    @pytest.mark.asyncio
    async def test_genai_enrichment_failure_fallback(self, sample_incident_payload):
        """Test fallback to rule-based when GenAI fails"""
        mock_config = Mock()
        mock_config.GENAI_ENABLED = True
        mock_config.MOCK_MODE = False
        mock_config.OPENAI_MODEL = "gpt-3.5-turbo"
        
        with patch('src.reasoner.config', mock_config), \
             patch('src.reasoner.genai_client.enrich', return_value=None):
            
            decision = await handle_reasoning(sample_incident_payload)
            
            assert decision.source == "rule_based"  # Should fallback
            assert decision.genai_metadata is not None
            assert decision.genai_metadata.error == "GenAI enrichment failed"
    
    @pytest.mark.asyncio
    async def test_mock_mode(self, sample_incident_payload):
        """Test mock mode behavior"""
        mock_config = Mock()
        mock_config.GENAI_ENABLED = True
        mock_config.MOCK_MODE = True
        mock_config.OPENAI_MODEL = "gpt-3.5-turbo"
        
        # Mock the genai_client.enrich method to return mock result
        mock_genai_result = {
            "rationale": "Mock GenAI rationale for escalate action with 0.98 confidence",
            "suggested_message": "Mock: Please check your payment status",
            "followups": ["Check payment history", "Contact support"],
            "prompt_text": "System: You are a short, factual incident reasoner...\n\nUser: Features: failure_rate=0.67...",
            "tokens_used": 0,
            "cache_hit": False
        }
        
        with patch('src.reasoner.config', mock_config), \
             patch('src.reasoner.genai_client.enrich', return_value=mock_genai_result):
            
            decision = await handle_reasoning(sample_incident_payload)
            
            assert decision.source == "genai"  # Mock mode should return genai source
            assert decision.genai_metadata is not None
            assert decision.genai_metadata.model == "gpt-3.5-turbo"
            assert decision.genai_metadata.tokens_used == 0  # Mock mode uses 0 tokens
            assert "Mock GenAI rationale" in decision.rationale
            assert decision.genai_metadata.prompt is not None  # Should include prompt text
    
    @pytest.mark.asyncio
    async def test_cohort_customers_with_genai(self):
        """Test that cohort_customers are included in GenAI prompt and decision"""
        features = Features(
            total_txns=3,
            failure_rate=0.4,
            avg_latency_ms=2000,
            p95_latency_ms=3000,
            error_code_counts={"TIMEOUT": 1},
            error_code_entropy=0.5,
            unique_customers=3,
            sample_transactions=[],
            cohort_customers=["CUST001", "CUST002"],
            cohort_size=2
        )
        
        incident = IncidentPayload(
            id="INC_008",
            timestamp="2024-01-01T10:00:00Z",
            features=features,
            score=0.8,
            reason="High failure rate with cohort",
            sample_transactions=[],
            status="active"
        )
        
        mock_genai_result = {
            "rationale": "GenAI: High failure rate with cohort of 2 customers.",
            "suggested_message": "Payment issues affecting multiple customers.",
            "tokens_used": 45,
            "cache_hit": False,
            "prompt_text": "System: You are a short, factual incident reasoner...\n\nUser: Features: failure_rate=0.40, p95_latency=3000ms, top_errors=[], cohort_size=2..."
        }
        
        mock_config = Mock()
        mock_config.GENAI_ENABLED = True
        mock_config.MOCK_MODE = False
        mock_config.OPENAI_MODEL = "gpt-3.5-turbo"
        
        with patch('src.reasoner.config', mock_config), \
             patch('src.reasoner.genai_client.enrich', return_value=mock_genai_result):
            
            decision = await handle_reasoning(incident)
            
            assert decision.source == "genai"
            assert decision.cohort_customers == ["CUST001", "CUST002"]
            assert decision.cohort_size == 2
            assert decision.genai_metadata.prompt is not None
            assert "cohort_size=2" in decision.genai_metadata.prompt


class TestStorage:
    """Test storage functionality"""
    
    def test_save_and_retrieve_decision(self, sample_incident_payload):
        """Test saving and retrieving decisions"""
        decision = rule_based_reason(sample_incident_payload)
        decision.idempotency_key = "test-storage-key"
        
        # Save decision
        storage.save_decision(decision.model_dump())
        
        # Retrieve by idempotency key
        retrieved = storage.get_by_idempotency("test-storage-key")
        assert retrieved is not None
        assert retrieved["id"] == decision.id
        assert retrieved["action"] == decision.action
    
    def test_get_all_decisions(self, sample_incident_payload):
        """Test retrieving all decisions"""
        # Clear existing decisions
        storage.clear_all()
        
        # Create and save multiple decisions
        decision1 = rule_based_reason(sample_incident_payload)
        decision1.idempotency_key = "key1"
        storage.save_decision(decision1.model_dump())
        
        decision2 = rule_based_reason(sample_incident_payload)
        decision2.idempotency_key = "key2"
        storage.save_decision(decision2.model_dump())
        
        # Retrieve all
        all_decisions = storage.get_all()
        assert len(all_decisions) == 2
        assert all_decisions[0]["idempotency_key"] in ["key1", "key2"]
        assert all_decisions[1]["idempotency_key"] in ["key1", "key2"]


if __name__ == "__main__":
    pytest.main([__file__])
