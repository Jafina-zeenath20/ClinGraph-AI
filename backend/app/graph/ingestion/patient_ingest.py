"""
ClinGraph AI - Graph Ingestion Engine
Handles ingestion of Patient, Condition, Medication, Allergy, Observation, and Document entities into Neo4j.
Enforces unique entity IDs, avoids duplicate nodes, and preserves source metadata.
"""

import logging
from typing import Dict, Any, List
from ..database.neo4j_client import neo4j_client
from ..graph.schema.models import (
    PatientModel, ConditionModel, MedicationModel, AllergyModel,
    ObservationModel, DocumentModel, DocumentChunkModel
)
from ..graph.queries.clinical_queries import (
    MERGE_PATIENT_CYPHER, MERGE_CONDITION_CYPHER, MERGE_MEDICATION_CYPHER,
    MERGE_ALLERGY_CYPHER, MERGE_OBSERVATION_CYPHER, MERGE_DOCUMENT_CHUNK_CYPHER,
    LINK_CHUNK_ENTITIES_CYPHER
)

logger = logging.getLogger(__name__)

class GraphIngestionService:
    def __init__(self):
        self.client = neo4j_client

    def ingest_patient_record(self, record: Dict[str, Any]) -> Dict[str, Any]:
        """
        Ingests a complete patient record with conditions, medications, allergies, and observations.
        Idempotent via stable patient_id and explicit entity_ids.
        """
        patient_data = record.get("patient", {})
        patient_id = patient_data.get("patient_id")
        if not patient_id:
            raise ValueError("patient_id is required for ingestion")

        # 1. Merge Patient Node
        self.client.execute_write(MERGE_PATIENT_CYPHER, {
            "patient_id": patient_id,
            "name": patient_data.get("name"),
            "age": patient_data.get("age"),
            "gender": patient_data.get("gender"),
            "record_status": patient_data.get("record_status", "ACTIVE"),
            "source_record_id": patient_data.get("source_record_id", f"SRC-{patient_id}"),
            "created_at": patient_data.get("created_at")
        })

        # 2. Merge Conditions
        for cond in record.get("conditions", []):
            cond_id = cond.get("condition_id") or f"COND-{patient_id}-{cond.get('name', '').replace(' ', '_')}"
            self.client.execute_write(MERGE_CONDITION_CYPHER, {
                "patient_id": patient_id,
                "condition_id": cond_id,
                "name": cond.get("name"),
                "icd10_code": cond.get("icd10_code"),
                "clinical_status": cond.get("clinical_status", "ACTIVE"),
                "verification_status": cond.get("verification_status", "CONFIRMED"),
                "onset_date": cond.get("onset_date"),
                "source_record_id": cond.get("source_record_id", f"REC-{cond_id}"),
                "timestamp": cond.get("timestamp")
            })

        # 3. Merge Medications
        for med in record.get("medications", []):
            med_id = med.get("medication_id") or f"MED-{patient_id}-{med.get('name', '').replace(' ', '_')}"
            self.client.execute_write(MERGE_MEDICATION_CYPHER, {
                "patient_id": patient_id,
                "medication_id": med_id,
                "name": med.get("name"),
                "dosage": med.get("dosage", "Unspecified"),
                "frequency": med.get("frequency", "Daily"),
                "route": med.get("route", "oral"),
                "medication_status": med.get("medication_status", "ACTIVE"),
                "verification_status": med.get("verification_status", "CONFIRMED"),
                "prescribed_date": med.get("prescribed_date"),
                "prescriber": med.get("prescriber", "Attending Physician"),
                "source_record_id": med.get("source_record_id", f"REC-{med_id}"),
                "timestamp": med.get("timestamp")
            })

        # 4. Merge Allergies
        for alg in record.get("allergies", []):
            alg_id = alg.get("allergy_id") or f"ALG-{patient_id}-{alg.get('allergen', '').replace(' ', '_')}"
            self.client.execute_write(MERGE_ALLERGY_CYPHER, {
                "patient_id": patient_id,
                "allergy_id": alg_id,
                "allergen": alg.get("allergen"),
                "category": alg.get("category", "MEDICATION"),
                "severity": alg.get("severity", "MODERATE"),
                "reaction": alg.get("reaction", "Rash"),
                "record_status": alg.get("record_status", "ACTIVE"),
                "source_record_id": alg.get("source_record_id", f"REC-{alg_id}"),
                "timestamp": alg.get("timestamp")
            })

        # 5. Merge Observations
        for obs in record.get("observations", []):
            obs_id = obs.get("observation_id") or f"OBS-{patient_id}-{obs.get('code', '').replace(' ', '_')}"
            self.client.execute_write(MERGE_OBSERVATION_CYPHER, {
                "patient_id": patient_id,
                "observation_id": obs_id,
                "code": obs.get("code"),
                "analyte_name": obs.get("analyte_name", obs.get("code")),
                "value": float(obs.get("value", 0.0)),
                "unit": obs.get("unit", ""),
                "reference_range": obs.get("reference_range", "Normal"),
                "interpretation": obs.get("interpretation", "NORMAL"),
                "observation_date": obs.get("observation_date"),
                "source_record_id": obs.get("source_record_id", f"REC-{obs_id}"),
                "timestamp": obs.get("timestamp")
            })

        logger.info(f"Ingested clinical records for patient {patient_id}")
        return {"status": "success", "patient_id": patient_id}

    def ingest_document_chunks(self, document_id: str, patient_id: str, doc_meta: Dict[str, Any], chunks: List[Dict[str, Any]]):
        """Stores document chunks with embeddings and links mentioned conditions & medications."""
        for chunk in chunks:
            self.client.execute_write(MERGE_DOCUMENT_CHUNK_CYPHER, {
                "patient_id": patient_id,
                "document_id": document_id,
                "doc_title": doc_meta.get("title", "Clinical Document"),
                "doc_type": doc_meta.get("document_type", "CLINICAL_DISCHARGE_SUMMARY"),
                "file_name": doc_meta.get("file_name", "document.pdf"),
                "uploaded_at": doc_meta.get("uploaded_at"),
                "chunk_id": chunk["chunk_id"],
                "page_number": chunk.get("page_number", 1),
                "chunk_index": chunk.get("chunk_index", 0),
                "text": chunk.get("text", ""),
                "embedding": chunk.get("embedding", []),
                "timestamp": chunk.get("timestamp"),
                "extraction_status": chunk.get("extraction_status", "VALIDATED")
            })

            # Link mentions and references if validated
            if chunk.get("extracted_conditions") or chunk.get("extracted_medications"):
                self.client.execute_write(LINK_CHUNK_ENTITIES_CYPHER, {
                    "chunk_id": chunk["chunk_id"],
                    "condition_names": chunk.get("extracted_conditions", []),
                    "medication_names": chunk.get("extracted_medications", [])
                })

graph_ingest_service = GraphIngestionService()
