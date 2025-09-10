"""
Main entry point for Agentic Reasoner service
"""

import uvicorn
import logging
from .config import config

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


def main():
    """Start the FastAPI server"""
    logger.info("Starting Agentic Reasoner service...")
    logger.info(f"Configuration:")
    logger.info(f"  - Port: {config.PORT}")
    logger.info(f"  - GenAI Enabled: {config.GENAI_ENABLED}")
    logger.info(f"  - Mock Mode: {config.MOCK_MODE}")
    logger.info(f"  - OpenAI Model: {config.OPENAI_MODEL if config.OPENAI_API_KEY else 'Not configured'}")
    logger.info(f"  - Storage File: {config.STORE_FILE}")
    
    if config.GENAI_ENABLED:
        logger.info(f"  - GenAI Limits:")
        logger.info(f"    - Max Tokens: {config.GENAI_MAX_TOKENS}")
        logger.info(f"    - Timeout: {config.GENAI_TIMEOUT_MS}ms")
        logger.info(f"    - Retry Count: {config.GENAI_RETRY_COUNT}")
        logger.info(f"    - Cache TTL: {config.GENAI_CACHE_TTL_SEC}s")
    
    uvicorn.run(
        "src.api:app",
        host="0.0.0.0",
        port=config.PORT,
        reload=True,
        log_level="info"
    )


if __name__ == "__main__":
    main()
