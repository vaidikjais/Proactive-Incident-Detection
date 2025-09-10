"""
FastAPI application for Agentic Reasoner service
"""

import logging
from typing import Optional
from fastapi import FastAPI, HTTPException, Header, Request
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from .models import IncidentPayload, Decision
from .reasoner import handle_reasoning
from .storage import storage
from .config import config

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Agentic Reasoner",
    description="AI-powered incident reasoning service with optional OpenAI enrichment",
    version="1.0.0"
)


@app.post("/reason", response_model=Decision, status_code=201)
async def reason_incident(
    incident_payload: IncidentPayload,
    request: Request,
    idempotency_key: Optional[str] = Header(None, alias="Idempotency-Key")
):
    """
    Analyze incident and provide reasoning decision
    
    Args:
        incident_payload: Incident data from Stream Aggregator
        idempotency_key: Optional idempotency key for caching
        
    Returns:
        Decision with reasoning and suggested actions
    """
    try:
        logger.info(f"Processing incident {incident_payload.id} with idempotency key: {idempotency_key}")
        
        # Handle reasoning
        decision = await handle_reasoning(incident_payload, idempotency_key)
        
        # Log whether GenAI was used
        if decision.source == "genai":
            logger.info(f"GenAI enrichment used for incident {incident_payload.id}")
        else:
            logger.info(f"Rule-based reasoning used for incident {incident_payload.id}")
        
        return decision
        
    except ValidationError as e:
        logger.error(f"Validation error for incident {incident_payload.id}: {e}")
        raise HTTPException(status_code=400, detail=f"Invalid incident payload: {e}")
    except Exception as e:
        logger.error(f"Error processing incident {incident_payload.id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/decisions")
async def get_all_decisions():
    """
    Get all stored decisions
    
    Returns:
        List of all decisions with metadata
    """
    try:
        decisions = storage.get_all()
        stats = storage.get_stats()
        
        return {
            "decisions": decisions,
            "stats": stats,
            "total": len(decisions)
        }
    except Exception as e:
        logger.error(f"Error retrieving decisions: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/decisions/{decision_id}")
async def get_decision(decision_id: str):
    """
    Get specific decision by ID
    
    Args:
        decision_id: Decision ID
        
    Returns:
        Decision data
    """
    try:
        decision = storage.get_by_id(decision_id)
        if not decision:
            raise HTTPException(status_code=404, detail="Decision not found")
        
        return decision
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error retrieving decision {decision_id}: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


@app.get("/health")
async def health_check():
    """
    Health check endpoint
    
    Returns:
        Service health status
    """
    return {
        "ok": True,
        "service": "agentic-reasoner",
        "genai_enabled": config.GENAI_ENABLED,
        "mock_mode": config.MOCK_MODE,
        "openai_model": config.OPENAI_MODEL if config.OPENAI_API_KEY else None,
        "storage_file": config.STORE_FILE
    }


@app.get("/stats")
async def get_stats():
    """
    Get service statistics
    
    Returns:
        Service statistics
    """
    try:
        stats = storage.get_stats()
        return {
            "storage_stats": stats,
            "config": {
                "genai_enabled": config.GENAI_ENABLED,
                "mock_mode": config.MOCK_MODE,
                "openai_model": config.OPENAI_MODEL if config.OPENAI_API_KEY else None,
                "genai_limits": {
                    "max_tokens": config.GENAI_MAX_TOKENS,
                    "timeout_ms": config.GENAI_TIMEOUT_MS,
                    "retry_count": config.GENAI_RETRY_COUNT,
                    "cache_ttl_sec": config.GENAI_CACHE_TTL_SEC
                }
            }
        }
    except Exception as e:
        logger.error(f"Error retrieving stats: {e}")
        raise HTTPException(status_code=500, detail="Internal server error")


# Global exception handler
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    """Global exception handler for unhandled errors"""
    logger.error(f"Unhandled error on {request.url}: {exc}")
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error"}
    )
