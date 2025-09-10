#!/usr/bin/env python3
"""
Simple test script to verify the Agentic Reasoner service works
"""

import requests
import json
import time
from src.models import IncidentPayload, Features, Transaction

def test_service():
    """Test the service endpoints"""
    base_url = "http://localhost:5000"
    
    # Test health endpoint
    print("Testing health endpoint...")
    try:
        response = requests.get(f"{base_url}/health", timeout=5)
        if response.status_code == 200:
            print("✅ Health check passed")
            print(f"Response: {response.json()}")
        else:
            print(f"❌ Health check failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Health check failed: {e}")
        return False
    
    # Test reasoning endpoint
    print("\nTesting reasoning endpoint...")
    
    # Create sample incident payload
    sample_transactions = [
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
        )
    ]
    
    features = Features(
        total_txns=2,
        failure_rate=0.5,  # 50% failure rate
        avg_latency_ms=1150,
        p95_latency_ms=1500,
        error_code_counts={"INSUFFICIENT_FUNDS": 1},
        error_code_entropy=0.0,
        unique_customers=2,
        sample_transactions=sample_transactions
    )
    
    incident_payload = IncidentPayload(
        id="INC_001",
        timestamp="2024-01-01T10:05:00Z",
        features=features,
        score=0.95,
        reason="High failure rate detected",
        sample_transactions=sample_transactions,
        status="active"
    )
    
    try:
        response = requests.post(
            f"{base_url}/reason",
            headers={
                "Content-Type": "application/json",
                "Idempotency-Key": "test-123"
            },
            json=incident_payload.model_dump(),
            timeout=10
        )
        
        if response.status_code == 201:
            print("✅ Reasoning endpoint passed")
            decision = response.json()
            print(f"Decision: {decision['action']} (confidence: {decision['confidence']})")
            print(f"Rationale: {decision['rationale']}")
        else:
            print(f"❌ Reasoning endpoint failed: {response.status_code}")
            print(f"Response: {response.text}")
            return False
            
    except requests.exceptions.RequestException as e:
        print(f"❌ Reasoning endpoint failed: {e}")
        return False
    
    # Test decisions endpoint
    print("\nTesting decisions endpoint...")
    try:
        response = requests.get(f"{base_url}/decisions", timeout=5)
        if response.status_code == 200:
            print("✅ Decisions endpoint passed")
            decisions = response.json()
            print(f"Total decisions: {decisions['total']}")
        else:
            print(f"❌ Decisions endpoint failed: {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Decisions endpoint failed: {e}")
        return False
    
    print("\n🎉 All tests passed! Service is working correctly.")
    return True

if __name__ == "__main__":
    print("Starting Agentic Reasoner service test...")
    print("Make sure the service is running on http://localhost:5000")
    print("You can start it with: python -m src.main")
    print()
    
    success = test_service()
    exit(0 if success else 1)
