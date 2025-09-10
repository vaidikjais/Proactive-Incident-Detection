"""
ML Service - Simple ML scoring service for demo purposes
Provides anomaly scoring based on transaction features
"""

from fastapi import FastAPI
from pydantic import BaseModel
import random
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="ML Service",
    description="Simple ML scoring service for proactive incident detection demo",
    version="1.0.0"
)

class Features(BaseModel):
    """Transaction features for ML scoring"""
    total_txns: int
    failure_rate: float
    avg_latency_ms: float
    p95_latency_ms: float
    error_code_counts: dict
    error_code_entropy: float
    unique_customers: int
    cohort_customers: list = []  # New field for cohort customers
    cohort_size: int = 0  # New field for cohort size

class ScoreResponse(BaseModel):
    """ML scoring response"""
    score: float
    confidence: float
    reasoning: str

@app.get("/health")
async def health():
    """Health check endpoint"""
    return {
        "ok": True,
        "service": "ml-service",
        "version": "1.0.0",
        "status": "healthy"
    }

@app.post("/score", response_model=ScoreResponse)
async def score(features: Features):
    """
    Score transaction features for anomaly detection
    
    Returns a score between 0.0 (normal) and 1.0 (highly anomalous)
    """
    logger.info(f"Scoring features: {features.model_dump()}")
    
    # Simple ML scoring logic for demo
    # Higher failure rate = higher anomaly score
    failure_score = features.failure_rate * 0.4
    
    # Higher latency = higher anomaly score (normalized to 0-1)
    latency_score = min(1.0, features.p95_latency_ms / 5000) * 0.3
    
    # Higher error entropy = more diverse errors = higher anomaly score
    entropy_score = min(1.0, features.error_code_entropy / 2.0) * 0.2
    
    # Low transaction volume with failures = suspicious
    volume_score = 0.0
    if features.total_txns < 5 and features.failure_rate > 0.1:
        volume_score = 0.1
    
    # Calculate base score
    base_score = failure_score + latency_score + entropy_score + volume_score
    
    # Add some randomness for demo purposes (simulate model uncertainty)
    noise = random.uniform(-0.05, 0.05)
    final_score = min(1.0, max(0.0, base_score + noise))
    
    # Calculate confidence based on data quality
    confidence = 0.8
    if features.total_txns < 3:
        confidence = 0.6
    elif features.total_txns > 20:
        confidence = 0.9
    
    # Generate reasoning
    reasoning_parts = []
    if features.failure_rate > 0.3:
        reasoning_parts.append(f"High failure rate ({features.failure_rate:.1%})")
    if features.p95_latency_ms > 2000:
        reasoning_parts.append(f"High latency ({features.p95_latency_ms}ms)")
    if features.error_code_entropy > 1.0:
        reasoning_parts.append("Diverse error patterns")
    if features.total_txns < 5:
        reasoning_parts.append("Low transaction volume")
    
    reasoning = "; ".join(reasoning_parts) if reasoning_parts else "Normal transaction patterns"
    
    response = ScoreResponse(
        score=final_score,
        confidence=confidence,
        reasoning=reasoning
    )
    
    logger.info(f"ML Score: {final_score:.3f} (confidence: {confidence:.3f})")
    
    return response

@app.get("/")
async def root():
    """Root endpoint with service information"""
    return {
        "service": "ML Service",
        "version": "1.0.0",
        "description": "Simple ML scoring service for anomaly detection",
        "endpoints": {
            "health": "/health",
            "score": "/score (POST)"
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
