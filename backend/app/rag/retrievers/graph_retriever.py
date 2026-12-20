"""
ClinGraph AI - Graph Retriever
Retrieves structured patient clinical facts via parameterized Cypher queries.
Never relies on unrestricted LLM-generated Cypher.
"""

from typing import Dict, Any, List
import logging
from ...database.neo4j_client import neo4j_client
from ...graph.queries.clinical_queries import GET_PATIENT_FULL_PROFILE_CYPHER

logger = logging.getLogger(__name__)

class GraphRetriever:
    def __init__(self):
        self.client = neo4j_client

    def retrieve_patient_graph(self, patient_id: str) -> Dict[str, Any]:
        """
        Executes parameterized Cypher query to pull confirmed clinical relationships for patient_id.
        """
        records = self.client.execute_read(
            GET_PATIENT_FULL_PROFILE_CYPHER,
            {"patient_id": patient_id}
        )

        if not records:
            return {
                "patient": None,
                "conditions": [],
                "medications": [],
                "allergies": [],
                "observations": [],
                "documents": []
            }

        rec = records[0]
        return {
            "patient": rec.get("p") or rec.get("patient"),
            "conditions": [c for c in rec.get("conditions", []) if c],
            "medications": [m for m in rec.get("medications", []) if m],
            "allergies": [a for a in rec.get("allergies", []) if a],
            "observations": [o for o in rec.get("observations", []) if o],
            "documents": [d for d in rec.get("documents", []) if d]
        }

    def format_graph_context_for_prompt(self, graph_data: Dict[str, Any]) -> str:
        """
        Serializes structured graph entities into bounded, explicit clinical context.
        Distinguishes confirmed EHR records with source IDs and dates.
        """
        patient = graph_data.get("patient") or {}
        lines = []
        lines.append(f"=== RECORDED PATIENT PROFILE (STRUCTURED GRAPH KNOWLEDGE) ===")
        lines.append(f"Patient ID: {patient.get('patient_id', 'UNKNOWN')} | Name: {patient.get('name', 'UNKNOWN')} | Age: {patient.get('age', 'N/A')} | Gender: {patient.get('gender', 'N/A')}")
        lines.append("")

        lines.append("--- RECORDED CONDITIONS (CONFIRMED EHR) ---")
        conditions = graph_data.get("conditions", [])
        if conditions:
            for c in conditions:
                lines.append(f"• Condition: {c.get('name')} | ICD-10: {c.get('icd10_code', 'N/A')} | Status: {c.get('clinical_status', 'ACTIVE')} | Onset: {c.get('onset_date', 'N/A')} (Verification: {c.get('verification_status', 'CONFIRMED')})")
        else:
            lines.append("• None documented in graph.")
        lines.append("")

        lines.append("--- RECORDED MEDICATIONS (CONFIRMED EHR) ---")
        medications = graph_data.get("medications", [])
        if medications:
            for m in medications:
                lines.append(f"• Medication: {m.get('name')} | Dosage: {m.get('dosage')} | Frequency: {m.get('frequency')} | Route: {m.get('route', 'oral')} | Status: {m.get('medication_status', 'ACTIVE')} | Prescribed: {m.get('prescribed_date', 'N/A')}")
        else:
            lines.append("• None documented in graph.")
        lines.append("")

        lines.append("--- DOCUMENTED ALLERGIES (CONFIRMED EHR) ---")
        allergies = graph_data.get("allergies", [])
        if allergies:
            for a in allergies:
                lines.append(f"• Allergen: {a.get('allergen')} | Severity: {a.get('severity')} | Reaction: {a.get('reaction')} | Status: {a.get('record_status', 'ACTIVE')}")
        else:
            lines.append("• No known drug/environmental allergies documented in graph.")
        lines.append("")

        lines.append("--- LABORATORY OBSERVATIONS & VITALS (CONFIRMED EHR) ---")
        observations = graph_data.get("observations", [])
        if observations:
            for o in observations:
                lines.append(f"• Lab Analyte: {o.get('analyte_name', o.get('code'))} | Value: {o.get('value')} {o.get('unit')} | Reference Range: {o.get('reference_range')} | Interpretation: {o.get('interpretation')} | Date: {o.get('observation_date', 'N/A')}")
        else:
            lines.append("• No laboratory observations on record.")

        return "\n".join(lines)

graph_retriever = GraphRetriever()
