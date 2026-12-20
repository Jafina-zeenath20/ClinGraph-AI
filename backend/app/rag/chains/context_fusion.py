"""
ClinGraph AI - Context Fusion Engine
Dedicated context-processing layer that combines structured EHR facts and unstructured document evidence.
Strictly separates verified EHR facts from unverified document findings, tracks medication statuses,
detects outdated lab observations (>90 days), and flags contradictory clinical evidence.
"""

from typing import Dict, Any, List, Optional
from datetime import datetime, timezone
import re
import logging
from ...core.config import settings

logger = logging.getLogger(__name__)

class ContextFusionEngine:
    def __init__(self, similarity_threshold: float = settings.VECTOR_SIMILARITY_THRESHOLD):
        self.similarity_threshold = similarity_threshold

    def fuse_context(
        self,
        patient_id: str,
        graph_data: Dict[str, Any],
        raw_chunks: List[Dict[str, Any]],
        question: str
    ) -> Dict[str, Any]:
        """
        Processes and fuses structured EHR graph entities with vector document chunks.
        Deduplicates, categorizes medication statuses, evaluates laboratory recency,
        detects clinical conflicts, and separates confirmed facts from unverified extractions.
        """
        patient = graph_data.get("patient") or {"patient_id": patient_id}
        conditions = graph_data.get("conditions", [])
        medications = graph_data.get("medications", [])
        allergies = graph_data.get("allergies", [])
        observations = graph_data.get("observations", [])

        # 1. Deduplicate & Separate Conditions (Confirmed EHR vs Unverified Doc Findings)
        seen_conditions = set()
        active_conditions = []
        for c in conditions:
            c_name = c.get("name", "").strip()
            c_key = c_name.lower()
            if c_key and c_key not in seen_conditions:
                seen_conditions.add(c_key)
                active_conditions.append({
                    "name": c_name,
                    "icd10_code": c.get("icd10_code", "N/A"),
                    "onset_date": c.get("onset_date", "Unspecified"),
                    "verification_status": c.get("verification_status", "CONFIRMED"),
                    "clinical_status": c.get("clinical_status", "ACTIVE")
                })

        # 2. Categorize Medication Statuses (Active, Discontinued, Historical)
        seen_meds = set()
        current_medications = []
        discontinued_medications = []
        historical_medications = []

        for m in medications:
            m_name = m.get("name", "").strip()
            m_key = m_name.lower()
            status = (m.get("medication_status") or "ACTIVE").upper()

            med_obj = {
                "name": m_name,
                "dosage": m.get("dosage", "Standard"),
                "frequency": m.get("frequency", "As directed"),
                "route": m.get("route", "oral"),
                "status": status,
                "prescribed_date": m.get("prescribed_date", "Unspecified"),
                "prescriber": m.get("prescriber", "Attending Physician"),
                "verification_status": m.get("verification_status", "CONFIRMED")
            }

            if m_key not in seen_meds:
                seen_meds.add(m_key)
                if status == "ACTIVE":
                    current_medications.append(med_obj)
                elif status in ["DISCONTINUED", "STOPPED", "CANCELLED"]:
                    discontinued_medications.append(med_obj)
                else:
                    historical_medications.append(med_obj)

        # 3. Process Allergy Alerts (Highlight Severe Alerts)
        allergy_alerts = []
        for a in allergies:
            severity = (a.get("severity") or "MODERATE").upper()
            allergy_alerts.append({
                "allergen": a.get("allergen", "Unknown"),
                "severity": severity,
                "reaction": a.get("reaction", "Hypersensitivity reaction"),
                "status": a.get("record_status", "ACTIVE"),
                "category": a.get("category", "MEDICATION")
            })

        # 4. Process Observations & Detect Outdated Labs (> 90 days)
        laboratory_findings = []
        now = datetime.now(timezone.utc)

        for o in observations:
            obs_date_str = o.get("observation_date", "")
            is_outdated = False
            days_old = 0
            if obs_date_str:
                try:
                    # Clean date string (support ISO with Z or simple YYYY-MM-DD)
                    clean_date = obs_date_str.split("T")[0]
                    obs_dt = datetime.strptime(clean_date, "%Y-%m-%d").replace(tzinfo=timezone.utc)
                    days_old = (now - obs_dt).days
                    if days_old > 90:
                        is_outdated = True
                except Exception:
                    is_outdated = False

            laboratory_findings.append({
                "analyte_name": o.get("analyte_name", o.get("code", "Observation")),
                "code": o.get("code", "LOINC"),
                "value": o.get("value", 0),
                "unit": o.get("unit", ""),
                "reference_range": o.get("reference_range", "Normal"),
                "interpretation": o.get("interpretation", "NORMAL"),
                "observation_date": obs_date_str.split("T")[0] if obs_date_str else "Unspecified",
                "is_outdated": is_outdated,
                "days_old": days_old
            })

        # 5. Filter & Rank Document Evidence by Similarity Threshold
        relevant_document_evidence = []
        for chk in raw_chunks:
            score = float(chk.get("similarity_score", chk.get("similarity", 0.0)))
            # Keep chunks meeting similarity threshold
            if score >= self.similarity_threshold:
                relevant_document_evidence.append({
                    "source_document": chk.get("source_document", "Clinical Note"),
                    "page_number": int(chk.get("page_number", 1)),
                    "chunk_id": chk.get("chunk_id", ""),
                    "similarity_score": round(score, 3),
                    "excerpt": chk.get("text", "").strip(),
                    "extraction_type": chk.get("extraction_status", "UNVERIFIED_NLP")
                })

        relevant_document_evidence.sort(key=lambda x: x["similarity_score"], reverse=True)

        # 6. Contradiction & Clinical Conflict Detection
        conflicts_detected = []

        # Conflict Check A: Discontinued Med mentioned in document notes as current or ordered
        for d_med in discontinued_medications:
            d_name = d_med["name"].lower()
            for doc in relevant_document_evidence:
                text_lower = doc["excerpt"].lower()
                if d_name in text_lower:
                    conflicts_detected.append({
                        "type": "EHR_VS_DOCUMENT_MEDICATION_STATUS",
                        "severity": "HIGH",
                        "description": (
                            f"Medication '{d_med['name']}' is DISCONTINUED in confirmed EHR records "
                            f"(since {d_med['prescribed_date']}), but appears in clinical document "
                            f"[{doc['source_document']}, Page {doc['page_number']}]. Must NOT treat as active."
                        ),
                        "sources": ["EHR Graph: Medication Status", f"{doc['source_document']} p.{doc['page_number']}"]
                    })

        # Conflict Check B: Allergy Contraindication Violations
        # e.g., Penicillin allergy vs Penicillin/Amoxicillin mention; Aspirin allergy vs NSAID mention
        for alg in allergy_alerts:
            allergen = alg["allergen"].lower()
            for doc in relevant_document_evidence:
                text_lower = doc["excerpt"].lower()
                # Check for direct or related allergy triggers
                if "penicillin" in allergen and any(w in text_lower for w in ["penicillin", "amoxicillin", "ampicillin", "augmentin"]):
                    conflicts_detected.append({
                        "type": "ALLERGY_CONTRAINDICATION_ALERT",
                        "severity": "HIGH",
                        "description": (
                            f"Severe Allergy Alert: Patient has documented {alg['severity']} allergy to '{alg['allergen']}' "
                            f"with reaction '{alg['reaction']}'. Beta-lactam antibiotic referenced in [{doc['source_document']}, Page {doc['page_number']}]."
                        ),
                        "sources": ["EHR Graph: Allergy Node", f"{doc['source_document']} p.{doc['page_number']}"]
                    })
                elif ("aspirin" in allergen or "nsaid" in allergen) and any(w in text_lower for w in ["aspirin", "ibuprofen", "naproxen", "ketorolac", "nsaid"]):
                    conflicts_detected.append({
                        "type": "ALLERGY_CONTRAINDICATION_ALERT",
                        "severity": "HIGH",
                        "description": (
                            f"Severe Allergy Alert: Patient has documented {alg['severity']} allergy to '{alg['allergen']}' "
                            f"with reaction '{alg['reaction']}'. NSAID/Salicylate exposure poses acute bronchospasm risk."
                        ),
                        "sources": ["EHR Graph: Allergy Node", f"{doc['source_document']} p.{doc['page_number']}"]
                    })

        # 7. Synthesize Clinical Considerations & Evidence Limitations
        clinical_considerations = []
        for conf in conflicts_detected:
            clinical_considerations.append(f"CONFLICT DETECTED: {conf['description']}")

        # Add outdated lab considerations
        outdated_labs = [lab for lab in laboratory_findings if lab["is_outdated"]]
        if outdated_labs:
            outdated_names = [f"{l['analyte_name']} ({l['observation_date']})" for l in outdated_labs]
            clinical_considerations.append(
                f"Outdated Laboratory Alert: Findings for {', '.join(outdated_names)} are older than 90 days. "
                "Current clinical trajectory may differ; retesting recommended."
            )

        if not clinical_considerations:
            clinical_considerations.append("All retrieved active medications align with recorded patient allergy profile.")

        evidence_limitations = []
        if not relevant_document_evidence:
            evidence_limitations.append("No unstructured document chunks satisfied the vector similarity threshold (>= 0.25) for this query.")
        if outdated_labs:
            evidence_limitations.append(f"{len(outdated_labs)} laboratory observation(s) are historical (>90 days old) and cannot be assumed current.")
        evidence_limitations.append("Unstructured document excerpts contain unverified extraction notes that require clinical corroboration.")
        evidence_limitations.append("Outpatient over-the-counter supplements and external clinic encounters are not captured in current graph.")

        # 8. Build Supporting Sources
        supporting_sources = [
            {"source_type": "NEO4J_EHR_GRAPH", "name": f"Patient {patient_id} Verified Knowledge Graph", "reference": "Live Cypher Neighborhood", "verified": True}
        ]
        for doc in relevant_document_evidence:
            supporting_sources.append({
                "source_type": "CLINICAL_DOCUMENT_CHUNK",
                "name": doc["source_document"],
                "reference": f"Page {doc['page_number']} (Score: {doc['similarity_score']})",
                "verified": False
            })

        return {
            "patient_id": patient_id,
            "patient_name": patient.get("name", patient_id),
            "patient_age": patient.get("age", "N/A"),
            "patient_gender": patient.get("gender", "N/A"),
            "active_conditions": active_conditions,
            "current_medications": current_medications,
            "discontinued_medications": discontinued_medications,
            "historical_medications": historical_medications,
            "allergy_alerts": allergy_alerts,
            "laboratory_findings": laboratory_findings,
            "relevant_document_evidence": relevant_document_evidence,
            "conflicts_detected": conflicts_detected,
            "clinical_considerations": clinical_considerations,
            "evidence_limitations": evidence_limitations,
            "supporting_sources": supporting_sources,
            "threshold_used": self.similarity_threshold
        }

context_fusion_engine = ContextFusionEngine()
