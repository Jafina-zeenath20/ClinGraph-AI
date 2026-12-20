"""
ClinGraph AI - Core Application Configuration
Pure Free-Tier Architecture: Groq Cloud + Community Neo4j + Local HuggingFace Embeddings
"""

import os
from pydantic_settings import BaseSettings
from typing import Optional

class Settings(BaseSettings):
    APP_NAME: str = "ClinGraph AI"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = "development"
    
    # LLM Provider: Groq Cloud (Free Tier)
    GROQ_API_KEY: Optional[str] = None
    # Current active recommended Groq free models: llama-3.3-70b-versatile, llama-3.1-8b-instant, mixtral-8x7b-32768
    GROQ_MODEL: str = "llama-3.3-70b-versatile"
    GROQ_TEMPERATURE: float = 0.1  # Low temperature for clinical factuality
    GROQ_MAX_TOKENS: int = 512     # Enforce <= 512 limit for Groq free-tier models
    GROQ_REQUEST_TIMEOUT: float = 25.0

    # Knowledge Graph: Neo4j Community Edition (Local / Docker)
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USERNAME: str = "neo4j"
    NEO4J_PASSWORD: str = "password"

    # Local Embeddings: HuggingFace (No Paid APIs)
    EMBEDDING_MODEL_NAME: str = "sentence-transformers/all-MiniLM-L6-v2"
    EMBEDDING_DIMENSION: int = 384
    VECTOR_SIMILARITY_THRESHOLD: float = 0.25  # Minimum cosine similarity for document chunks
    MAX_RETRIEVAL_CHUNKS: int = 4
    
    # Google Sheets Integration
    GOOGLE_SHEETS_SPREADSHEET_ID: Optional[str] = None
    GOOGLE_APPLICATION_CREDENTIALS: Optional[str] = None
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
