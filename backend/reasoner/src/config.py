"""
Configuration management for Agentic Reasoner service
"""

import os
from typing import Optional
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()


class Config:
    """Configuration class with environment variable defaults"""
    
    # Server Configuration
    PORT: int = int(os.getenv("PORT", "5000"))
    
    # OpenAI Configuration
    OPENAI_API_KEY: Optional[str] = os.getenv("OPENAI_API_KEY")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-3.5-turbo")
    
    # GenAI Safety Limits
    GENAI_TIMEOUT_MS: int = int(os.getenv("GENAI_TIMEOUT_MS", "5000"))
    GENAI_MAX_TOKENS: int = int(os.getenv("GENAI_MAX_TOKENS", "150"))
    GENAI_TEMPERATURE: float = float(os.getenv("GENAI_TEMPERATURE", "0.0"))
    GENAI_RETRY_COUNT: int = int(os.getenv("GENAI_RETRY_COUNT", "1"))
    GENAI_CACHE_TTL_SEC: int = int(os.getenv("GENAI_CACHE_TTL_SEC", "3600"))
    
    # Storage Configuration
    STORE_FILE: str = os.getenv("STORE_FILE", "./data/decisions.json")
    
    # Demo Mode
    MOCK_MODE: bool = os.getenv("MOCK_MODE", "false").lower() in ("true", "1", "yes")
    
    # Derived Configuration
    @property
    def GENAI_ENABLED(self) -> bool:
        """Whether GenAI is enabled (has API key and not in mock mode)"""
        return bool(self.OPENAI_API_KEY) and not self.MOCK_MODE
    
    @property
    def GENAI_TIMEOUT_SEC(self) -> float:
        """GenAI timeout in seconds for httpx"""
        return self.GENAI_TIMEOUT_MS / 1000.0


# Global config instance
config = Config()
