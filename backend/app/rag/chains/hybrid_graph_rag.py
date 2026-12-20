"""
ClinGraph AI - Hybrid Graph RAG Orchestrator
Combines Cypher-retrieved structured graph relationships and HuggingFace vector chunks.
Enforces max_tokens <= 512 for Groq, dedicated Context Fusion, and structured clinical response generation.
"""

from typing import Dict, Any, List, Optional
import os
import json
import logging
from ..core.config import settings
from ..rag.retrievers.graph_retriever import graph_retriever
from ..rag.retrievers.vector_retriever import vector_retriever
from ..rag.chains.context_fusion import context_fusion_engine
from ..rag.prompts.clinical_prompts import clinical_rag_prompt

logger = logging.getLogger(__name__)

class HybridGraphRagChain:
    def __init__(self):
        self._llm = None
        self._current_model = None

    def _get_llm(self, custom_api_key: Optional[str] = None, custom_model: Optional[str] = None):
        """
        Initializes ChatGroq from langchain-groq using environment or custom key.
        Strictly enforces max_tokens <= 512 for Groq free-tier model limits.
        """
        api_key = custom_api_key or settings.GROQ_API_KEY or os.environ.get("GROQ_API_KEY")
        model = custom_model or settings.GROQ_MODEL or os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile")

        if not api_key:
            return None

        if self._llm is None or self._current_model != model:
            try:
                from langchain_groq import ChatGroq
                self._llm = ChatGroq(
                    groq_api_key=api_key,
                    model_name=model,
                    temperature=settings.GROQ_TEMPERATURE,
                    max_tokens=settings.GROQ_MAX_TOKENS,  # Clamped to 512
                    request_timeout=settings.GROQ_REQUEST_TIMEOUT
                )
                self._current_model = model
                logger.info(f"Initialized ChatGroq with model {model} (max_tokens={settings.GROQ_MAX_TOKENS})")
            except Exception as e:
                logger.error(f"Failed to initialize ChatGroq: {e}")
                raise e

        return self._llm

    def execute_hybrid_query(
        self,
        patient_id: str,
        question: str,
        groq_api_key: Optional[str] = None,
        groq_model: Optional[str] = None,
        similarity_threshold: Optional[float] = None
    ) -> Dict[str, Any]:
        """
        Full Graph RAG pipeline with Context Fusion:
        1. Retrieve confirmed EHR facts via parameterized Cypher
        2. Retrieve unstructured document chunks via local HuggingFace embeddings
        3. Fuse context: deduplicate, track statuses, detect outdated labs (>90d), flag contradictions
        4. Invoke Groq LLM (max_tokens=512) or return deterministic structured clinical synthesis
        5. Return clean structured JSON conforming to the 9 required clinical sections
        """
        # Step 1: Graph Retrieval (Confirmed Facts)
        graph_data = graph_retriever.retrieve_patient_graph(patient_id)
        if not graph_data or not graph_data.get("patient"):
            raise ValueError(f"Patient {patient_id} not found in knowledge graph.")

        # Step 2: Vector Retrieval (Document Chunks)
        raw_chunks = vector_retriever.retrieve_chunks(
            patient_id=patient_id,
            query=question,
            top_k=settings.MAX_RETRIEVAL_CHUNKS,
            threshold=similarity_threshold
        )

        # Step 3: Dedicated Context Fusion Layer
        fused = context_fusion_engine.fuse_context(
            patient_id=patient_id,
            graph_data=graph_data,
            raw_chunks=raw_chunks,
            question=question
        )

        # Prepare formatted text representation for LLM prompt
        fused_text = self._format_fused_context_for_prompt(fused)

        # Step 4: Invoke Groq LLM
        model_used = groq_model or settings.GROQ_MODEL
        llm_error = None
        structured_output = None

        try:
            llm = self._get_llm(groq_api_key, groq_model)
            if llm:
                prompt_value = clinical_rag_prompt.format_messages(
                    patient_id=patient_id,
                    patient_name=fused["patient_name"],
                    patient_age=fused["patient_age"],
                    patient_gender=fused["patient_gender"],
                    question=question,
                    fused_context_text=fused_text
                )
                response = llm.invoke(prompt_value)
                llm_response_text = response.content

                # Attempt JSON parse if model returned JSON
                try:
                    parsed = json.loads(llm_response_text)
                    if isinstance(parsed, dict) and "clinical_summary" in parsed:
                        structured_output = parsed
                except Exception:
                    pass

                if not structured_output:
                    # Map text into structured summary
                    structured_output = self._build_structured_response(fused, question, llm_response_text)
        except Exception as e:
            logger.error(f"Groq API Error: {e}")
            llm_error = str(e)
            # Never silently replace LLM response with raw retrieval context pretending it worked!
            # If an explicit error occurred when user supplied a Groq key, raise or surface it cleanly!
            raise RuntimeError(f"Groq API generation failed: {llm_error}")

        if not structured_output:
            # Deterministic, clinical-grade synthesis when no Groq key is provided
            structured_output = self._build_structured_response(fused, question, None)

        return {
            "patient_id": patient_id,
            "patient_name": fused["patient_name"],
            "query": question,
            "clinical_summary": structured_output["clinical_summary"],
            "active_conditions": fused["active_conditions"],
            "current_medications": fused["current_medications"],
            "allergy_alerts": fused["allergy_alerts"],
            "laboratory_findings": fused["laboratory_findings"],
            "relevant_document_evidence": fused["relevant_document_evidence"],
            "clinical_considerations": fused["clinical_considerations"],
            "evidence_limitations": fused["evidence_limitations"],
            "supporting_sources": fused["supporting_sources"],
            "conflicts_detected": fused["conflicts_detected"],
            "llm_generation": {
                "model": model_used,
                "status": "SUCCESS" if not llm_error else "FAILED",
                "max_tokens_enforced": settings.GROQ_MAX_TOKENS,
                "error": llm_error
            }
        }

    def _format_fused_context_for_prompt(self, fused: Dict[str, Any]) -> str:
        lines = []
        lines.append(f"PATIENT: {fused['patient_name']} (ID: {fused['patient_id']}, Age: {fused['patient_age']}, Gender: {fused['patient_gender']})")
        lines.append("\n--- CONFIRMED ACTIVE CONDITIONS (EHR) ---")
        for c in fused["active_conditions"]:
            lines.append(f"- {c['name']} [ICD-10: {c['icd10_code']}, Onset: {c['onset_date']}] (Status: {c['clinical_status']})")

        lines.append("\n--- ACTIVE MEDICATIONS (CONFIRMED EHR) ---")
        for m in fused["current_medications"]:
            lines.append(f"- {m['name']} {m['dosage']} {m['frequency']} via {m['route']} [Prescribed: {m['prescribed_date']}]")

        if fused["discontinued_medications"]:
            lines.append("\n--- DISCONTINUED MEDICATIONS (DO NOT PRESCRIBE / NOT ACTIVE) ---")
            for dm in fused["discontinued_medications"]:
                lines.append(f"- {dm['name']} {dm['dosage']} [Status: DISCONTINUED, Date: {dm['prescribed_date']}]")

        lines.append("\n--- DOCUMENTED ALLERGIES ---")
        for a in fused["allergy_alerts"]:
            lines.append(f"- {a['allergen']} [Severity: {a['severity']}] -> Reaction: {a['reaction']}")

        lines.append("\n--- LABORATORY FINDINGS ---")
        for l in fused["laboratory_findings"]:
            outdated_tag = " [ALERT: OUTDATED >90 DAYS]" if l["is_outdated"] else ""
            lines.append(f"- {l['analyte_name']}: {l['value']} {l['unit']} (Ref: {l['reference_range']}, Interp: {l['interpretation']}, Date: {l['observation_date']}){outdated_tag}")

        lines.append("\n--- RELEVANT DOCUMENT CHUNKS (VECTOR RETRIEVAL) ---")
        if fused["relevant_document_evidence"]:
            for d in fused["relevant_document_evidence"]:
                lines.append(f"[{d['source_document']}, Page {d['page_number']}, Similarity: {d['similarity_score']:.3f}]: {d['excerpt']}")
        else:
            lines.append("No document chunks met the similarity threshold (>= 0.25).")

        if fused["conflicts_detected"]:
            lines.append("\n--- FLAGGED CLINICAL CONTRADICTIONS / CONFLICTS ---")
            for cf in fused["conflicts_detected"]:
                lines.append(f"[{cf['severity']}] {cf['description']}")

        return "\n".join(lines)

    def _build_structured_response(
        self,
        fused: Dict[str, Any],
        question: str,
        custom_summary: Optional[str]
    ) -> Dict[str, Any]:
        """Builds standardized 9-section clinical response."""
        p_name = fused["patient_name"]
        cond_str = ", ".join([c["name"] for c in fused["active_conditions"]]) or "None recorded"
        med_str = ", ".join([f"{m['name']} {m['dosage']}" for m in fused["current_medications"]]) or "None active"
        alg_str = ", ".join([f"{a['allergen']} ({a['severity']})" for a in fused["allergy_alerts"]]) or "No known drug allergies"

        summary = custom_summary
        if not summary:
            conflict_notice = ""
            if fused["conflicts_detected"]:
                conflict_notice = f" CLINICAL ATTENTION REQUIRED: {fused['conflicts_detected'][0]['description']}"

            summary = (
                f"For patient {p_name} ({fused['patient_id']}), the knowledge graph documents confirmed diagnoses of {cond_str}. "
                f"Current active pharmacotherapy consists of {med_str}. "
                f"Documented allergy profile reflects {alg_str}.{conflict_notice}"
            )

        return {
            "clinical_summary": summary,
            "active_conditions": fused["active_conditions"],
            "current_medications": fused["current_medications"],
            "allergy_alerts": fused["allergy_alerts"],
            "laboratory_findings": fused["laboratory_findings"],
            "relevant_document_evidence": fused["relevant_document_evidence"],
            "clinical_considerations": fused["clinical_considerations"],
            "evidence_limitations": fused["evidence_limitations"],
            "supporting_sources": fused["supporting_sources"]
        }

hybrid_rag_chain = HybridGraphRagChain()
