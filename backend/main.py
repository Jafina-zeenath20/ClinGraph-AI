"""
ClinGraph AI - FastAPI Application Entrypoint
Free & Open-Source Healthcare Graph RAG MVP
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
from .app.core.config import settings
from .app.database.neo4j_client import neo4j_client
from .app.api.endpoints import router as api_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("clingraph-ai")

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Healthcare Graph RAG MVP using LangChain, Groq Cloud, Neo4j Community, and HuggingFace Local Embeddings."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup_event():
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    neo4j_client.connect()

@app.on_event("shutdown")
def shutdown_event():
    neo4j_client.close()

app.include_router(api_router, prefix="/api")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
