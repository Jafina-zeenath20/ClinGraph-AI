#!/usr/bin/env python3
"""
ClinGraph AI - Seed Data Script
Initializes Neo4j schema constraints, vector indexes, and seeds synthetic patients.
Runs purely on free and open-source infrastructure.
"""

import os
import json
import logging
from pathlib import Path

# Adjust path for backend modules
import sys
sys.path.append(str(Path(__file__).resolve().parent.parent))

from backend.app.core.config import settings
from backend.app.database.neo4j_client import neo4j_client
from backend.app.graph.ingestion.patient_ingest import graph_ingest_service
from backend.app.rag.retrievers.vector_retriever import embedding_service

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed_data")

def main():
    logger.info("Initializing ClinGraph AI schema in Neo4j...")
    neo4j_client.connect()
    
    # 1. Apply Constraints
    constraints_path = Path(__file__).resolve().parent.parent / "neo4j" / "constraints.cypher"
    if constraints_path.exists():
        with open(constraints_path) as f:
            for statement in f.read().split(";"):
                stmt = statement.strip()
                if stmt and not stmt.startswith("//"):
                    try:
                        neo4j_client.execute_write(stmt)
                        logger.info(f"Executed: {stmt[:50]}...")
                    except Exception as e:
                        logger.warning(f"Constraint error: {e}")

    # 2. Apply Indexes & Vector Index
    indexes_path = Path(__file__).resolve().parent.parent / "neo4j" / "indexes.cypher"
    if indexes_path.exists():
        with open(indexes_path) as f:
            for statement in f.read().split(";"):
                stmt = statement.strip()
                if stmt and not stmt.startswith("//"):
                    try:
                        neo4j_client.execute_write(stmt)
                        logger.info(f"Executed index: {stmt[:50]}...")
                    except Exception as e:
                        logger.warning(f"Index notice: {e}")

    # 3. Load Synthetic Patients
    patients_file = Path(__file__).resolve().parent.parent / "data" / "synthetic" / "patients.json"
    if patients_file.exists():
        with open(patients_file) as f:
            patients = json.load(f)
            for record in patients:
                graph_ingest_service.ingest_patient_record(record)
                logger.info(f"Seeded patient {record['patient']['patient_id']} ({record['patient']['name']})")

    # 4. Ingest Sample Document Chunks for PT-1001
    doc_path = Path(__file__).resolve().parent.parent / "data" / "documents" / "sample_discharge_summary.txt"
    if doc_path.exists():
        with open(doc_path) as f:
            doc_text = f.read()
            chunks_text = [
                doc_text[:600],
                doc_text[600:1200],
                doc_text[1200:]
            ]
            chunks_data = []
            for i, text in enumerate(chunks_text, 1):
                emb = embedding_service.embed_query(text)
                chunks_data.append({
                    "chunk_id": f"CHUNK-PT-1001-C{i}",
                    "page_number": 1 if i <= 2 else 2,
                    "chunk_index": i,
                    "text": text,
                    "embedding": emb,
                    "extracted_conditions": ["Type 2 Diabetes Mellitus", "Essential Hypertension"] if i == 1 else [],
                    "extracted_medications": ["Metformin", "Lisinopril"] if i == 2 else ["Atorvastatin"],
                    "extraction_status": "VALIDATED"
                })
            
            graph_ingest_service.ingest_document_chunks(
                document_id="DOC-PT-1001-DS",
                patient_id="PT-1001",
                doc_meta={
                    "title": "Hospital Clinical Discharge Summary",
                    "file_name": "Discharge_Summary_PT1001.txt",
                    "document_type": "CLINICAL_DISCHARGE_SUMMARY",
                    "uploaded_at": "2024-10-18T14:30:00Z"
                },
                chunks=chunks_data
            )
            logger.info("Seeded document chunks and vector embeddings for PT-1001.")

    logger.info("ClinGraph AI database seeding successfully completed!")
    neo4j_client.close()

if __name__ == "__main__":
    main()
