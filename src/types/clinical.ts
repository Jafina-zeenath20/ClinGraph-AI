/**
 * @file clinical.ts
 * @description Comprehensive TypeScript type definitions for ClinGraph AI.
 * Defines the structured clinical entity models, Neo4j knowledge graph nodes,
 * Cytoscape graph visual elements, HuggingFace 384-dimensional vector chunk schema,
 * Context Fusion structures, and the 9-part clinical RAG response contracts.
 */

// ============================================================================
// 1. PRIMARY HEALTHCARE ENTITY INTERFACES (Neo4j Node Schemas)
// ============================================================================

/**
 * Represents a registered patient record in the healthcare system.
 * Corresponds directly to the (:Patient) node in Neo4j.
 */
export interface Patient {
  /** Unique synthetic identifier for the patient (e.g., 'PT-1001') */
  patient_id: string;
  /** Full clinical legal name of the patient */
  name: string;
  /** Age of the patient in completed years */
  age: number;
  /** Biological gender designation ('Female', 'Male', 'Other') */
  gender: string;
  /** Current clinical record lifecycle status ('ACTIVE', 'INACTIVE', 'ARCHIVED') */
  record_status: string;
  /** Source provenance reference in the synthetic EHR system (e.g., 'SYNTH-EHR-001') */
  source_record_id: string;
  /** ISO-8601 UTC timestamp when the patient record was originally created */
  created_at: string;
}

/**
 * Represents a diagnosed medical condition or clinical problem.
 * Corresponds to the (:Condition) node in Neo4j linked via (:Patient)-[:HAS_CONDITION]->(:Condition).
 */
export interface Condition {
  /** Unique primary key for this condition record (e.g., 'COND-1001-T2D') */
  condition_id: string;
  /** Foreign key linking this condition to its owner patient */
  patient_id: string;
  /** Clinical display name of the disease or syndrome (e.g., 'Type 2 Diabetes Mellitus') */
  name: string;
  /** International Classification of Diseases 10th Revision code (e.g., 'E11.9') */
  icd10_code: string;
  /** Clinical state of the diagnosis ('ACTIVE', 'RESOLVED', 'REMISSION', 'RELAPSE') */
  clinical_status: string;
  /** Diagnostic certainty status ('CONFIRMED', 'PROVISIONAL', 'REFUTED') */
  verification_status: string;
  /** Calendar date of clinical symptom onset or formal physician diagnosis (YYYY-MM-DD) */
  onset_date: string;
  /** Audit timestamp when this record was recorded in the system */
  timestamp: string;
}

/**
 * Represents a prescribed pharmaceutical medication record.
 * Corresponds to the (:Medication) node in Neo4j linked via (:Patient)-[:HAS_MEDICATION_RECORD]->(:Medication).
 */
export interface Medication {
  /** Unique primary key for this prescription order (e.g., 'MED-1001-MET') */
  medication_id: string;
  /** Foreign key linking this prescription to the patient */
  patient_id: string;
  /** Generic or brand drug name with formulation (e.g., 'Metformin', 'Lisinopril') */
  name: string;
  /** Clinical dose quantity per administration (e.g., '500 mg', '10 mg') */
  dosage: string;
  /** Dosing schedule and regimen instructions (e.g., 'Twice daily with meals', 'Once daily in morning') */
  frequency: string;
  /** Route of physiological administration ('oral', 'inhalation', 'intravenous', 'subcutaneous') */
  route: string;
  /** Explicit therapy status ('ACTIVE', 'DISCONTINUED', 'HISTORICAL', 'SUSPENDED') */
  medication_status: string;
  /** Verification audit status of the prescription ('CONFIRMED', 'ENTERED_IN_ERROR') */
  verification_status: string;
  /** Date the medication order was authored by the prescriber (YYYY-MM-DD) */
  prescribed_date: string;
  /** Name or clinical credential of the prescribing physician (e.g., 'Dr. Aris Thorne') */
  prescriber: string;
  /** Audit timestamp when this record was ingested into the knowledge graph */
  timestamp: string;
}

/**
 * Represents a recorded drug, food, or environmental hypersensitivity/allergy.
 * Corresponds to the (:Allergy) node in Neo4j linked via (:Patient)-[:HAS_ALLERGY]->(:Allergy).
 */
export interface Allergy {
  /** Unique primary key for this allergy entry (e.g., 'ALG-1001-PEN') */
  allergy_id: string;
  /** Foreign key linking this allergy to the patient */
  patient_id: string;
  /** Offending agent or compound name (e.g., 'Penicillin G', 'Aspirin & NSAIDs') */
  allergen: string;
  /** Hypersensitivity classification category ('MEDICATION', 'FOOD', 'ENVIRONMENTAL') */
  category: string;
  /** Clinical risk severity level ('SEVERE', 'MODERATE', 'MILD') */
  severity: string;
  /** Documented physiological manifestations upon exposure (e.g., 'Anaphylaxis', 'Bronchospasm') */
  reaction: string;
  /** Clinical lifecycle state of the allergy record ('ACTIVE', 'INACTIVE', 'RESOLVED') */
  record_status: string;
  /** Audit timestamp when this allergy record was established */
  timestamp: string;
}

/**
 * Represents an objective laboratory observation, diagnostic test, or clinical measurement.
 * Corresponds to the (:Observation) node in Neo4j linked via (:Patient)-[:HAS_OBSERVATION]->(:Observation).
 */
export interface Observation {
  /** Unique primary key for this observation finding (e.g., 'OBS-1001-HBA1C') */
  observation_id: string;
  /** Foreign key linking this test result to the patient */
  patient_id: string;
  /** Standard LOINC (Logical Observation Identifiers Names and Codes) code (e.g., '4548-4') */
  code: string;
  /** Human-readable analyte or diagnostic test name (e.g., 'Hemoglobin A1c', 'Serum Creatinine') */
  analyte_name: string;
  /** Quantified numerical value measured by the clinical laboratory */
  value: number;
  /** Standard unit of measurement ('%', 'mg/dL', 'pg/mL', 'mEq/L') */
  unit: string;
  /** Normal reference interval for the analyte in healthy populations (e.g., '< 5.7 %') */
  reference_range: string;
  /** Clinical qualitative interpretation flag ('NORMAL', 'HIGH', 'LOW', 'CRITICAL') */
  interpretation: string;
  /** Timestamp when the specimen was collected and analyzed by the laboratory */
  observation_date: string;
  /** Audit timestamp when this result was synchronized into the graph */
  timestamp: string;
}

// ============================================================================
// 2. UNSTRUCTURED CLINICAL DOCUMENTS & VECTOR EMBEDDINGS
// ============================================================================

/**
 * Represents an individual extracted text passage chunk from an unstructured document.
 * Corresponds to the (:DocumentChunk) node in Neo4j linked via (:Document)-[:HAS_CHUNK]->(:DocumentChunk).
 */
export interface DocumentChunk {
  /** Unique identifier for the chunk (e.g., 'CHUNK-DOC-PT-1001-C1') */
  chunk_id: string;
  /** Parent document identifier to which this chunk belongs */
  document_id: string;
  /** Patient foreign key associated with the parent clinical record */
  patient_id: string;
  /** 1-indexed document page number where this text occurs */
  page_number: number;
  /** 1-indexed sequence order of the chunk within the document */
  chunk_index: number;
  /** Exact raw textual content extracted from the medical note or PDF */
  text: string;
  /** 384-dimensional dense vector embedding generated using all-MiniLM-L6-v2 */
  embedding: number[];
  /** File name of the source PDF or clinical note document */
  source_document: string;
  /** Medical conditions extracted via NLP mentions in this chunk */
  extracted_conditions: string[];
  /** Medications identified or referenced within this chunk */
  extracted_medications: string[];
  /** Validation status of NLP extraction ('VALIDATED', 'UNVERIFIED_NLP') */
  extraction_status: string;
}

/**
 * Represents a complete unstructured clinical medical record or PDF document.
 * Corresponds to the (:Document) node in Neo4j linked via (:Patient)-[:HAS_DOCUMENT]->(:Document).
 */
export interface MedicalDocument {
  /** Unique primary identifier for this document record (e.g., 'DOC-PT-1001-DS') */
  document_id: string;
  /** Patient foreign key owning this document */
  patient_id: string;
  /** Human-readable document title (e.g., 'Hospital Clinical Discharge Summary') */
  title: string;
  /** Standard medical document category ('CLINICAL_DISCHARGE_SUMMARY', 'CONSULT_NOTE', 'LAB_REPORT') */
  document_type: string;
  /** File name and extension as stored or uploaded */
  file_name: string;
  /** Total count of pages in the source document */
  total_pages: number;
  /** Total count of split chunks generated from this document */
  total_chunks: number;
  /** ISO-8601 upload and ingestion timestamp */
  uploaded_at: string;
  /** Array of constituent child chunks split from this document */
  chunks: DocumentChunk[];
}

/**
 * Composite patient profile assembling all structured and unstructured data
 * for full clinical view rendering and export.
 */
export interface PatientFullProfile {
  /** Core demographic patient information */
  patient: Patient;
  /** List of all diagnosed conditions for this patient */
  conditions: Condition[];
  /** Complete pharmacotherapy list including active and discontinued meds */
  medications: Medication[];
  /** Documented allergy hypersensitivities and adverse reaction profiles */
  allergies: Allergy[];
  /** Laboratory observations and vital signs history */
  observations: Observation[];
  /** Medical records, consultation notes, and discharge documents */
  documents: MedicalDocument[];
}

// ============================================================================
// 3. TELEMETRY, CITATIONS, AND GRAPH RELATIONSHIPS
// ============================================================================

/**
 * Global system statistics tracking total graph entities and vector chunks.
 */
export interface SystemStats {
  /** Total count of registered patients */
  patients_count: number;
  /** Total count of active and historical conditions */
  conditions_count: number;
  /** Total count of medication prescription records */
  medications_count: number;
  /** Total count of recorded allergies */
  allergies_count: number;
  /** Total count of laboratory observations */
  observations_count: number;
  /** Total count of uploaded medical documents */
  documents_count: number;
  /** Total count of vector-indexed document chunks */
  document_chunks_count: number;
  /** Aggregate count of all graph nodes in the Neo4j knowledge base */
  total_graph_entities: number;
  /** Aggregate count of all directional relationships in the graph */
  total_graph_relationships: number;
  /** Name and dimensional format of the embedding model */
  embedding_model: string;
  /** Active Groq Cloud LLM model used for synthesis */
  groq_model: string;
  /** Operational mode of Neo4j ('Community Edition (Bolt / Vector Index)') */
  neo4j_mode: string;
}

/**
 * Citation reference linking generated claims back to exact source documents.
 */
export interface Citation {
  /** Source document file name */
  document: string;
  /** Exact page number containing the supporting passage */
  page: number;
  /** Unique chunk identifier containing the evidence */
  chunk_id: string;
  /** Normalized cosine similarity score (0.0 to 1.0) */
  similarity: number;
  /** Brief snippet preview of the supporting text */
  preview: string;
}

/**
 * Explicit relationship representation between a patient and a graph entity.
 */
export interface GraphRelationship {
  /** Edge type (e.g., 'HAS_CONDITION', 'HAS_MEDICATION_RECORD', 'HAS_ALLERGY') */
  type: string;
  /** Target entity name or identifier string */
  entity: string;
  /** Clinical or prescription status flag */
  status?: string;
  /** Allergy severity if applicable */
  severity?: string;
  /** Adverse reaction description if applicable */
  reaction?: string;
  /** Laboratory interpretation flag if applicable */
  interpretation?: string;
  /** Whether this fact has been clinically verified in EHR */
  verified: boolean;
  /** Timestamp or onset date */
  date?: string;
}

// ============================================================================
// 4. THE 9-SECTION STRUCTURED CLINICAL RESPONSE (Graph RAG Contract)
// ============================================================================

/**
 * Clean, structured clinical response contract conforming strictly to the 9 required clinical sections.
 * Guarantees zero raw Cypher queries, raw vectors, or ungrounded statements are exposed to the user.
 */
export interface StructuredClinicalResponse {
  /** Identifier of the patient in context */
  patient_id: string;
  /** Full name of the patient in context */
  patient_name: string;
  /** Exact user clinical query submitted */
  query: string;

  /** SECTION 1: Grounded clinical synthesis answering the inquiry */
  clinical_summary: string;

  /** SECTION 2: Confirmed active conditions retrieved from EHR graph */
  active_conditions: {
    name: string;
    icd10_code: string;
    onset_date: string;
    verification_status: string;
    clinical_status: string;
  }[];

  /** SECTION 3A: Current active pharmacotherapy */
  current_medications: {
    name: string;
    dosage: string;
    frequency: string;
    route: string;
    status: string;
    prescribed_date: string;
    prescriber: string;
    verification_status: string;
  }[];

  /** SECTION 3B: Discontinued medications cleanly separated from active therapy */
  discontinued_medications: {
    name: string;
    dosage: string;
    frequency: string;
    route: string;
    status: string;
    prescribed_date: string;
    prescriber: string;
    verification_status: string;
  }[];

  /** SECTION 3C: Historical completed medication courses */
  historical_medications: {
    name: string;
    dosage: string;
    frequency: string;
    route: string;
    status: string;
    prescribed_date: string;
    prescriber: string;
    verification_status: string;
  }[];

  /** SECTION 4: High-priority drug and environmental allergy alerts */
  allergy_alerts: {
    allergen: string;
    severity: string;
    reaction: string;
    status: string;
    category: string;
  }[];

  /** SECTION 5: Objective laboratory findings with temporal recency checks */
  laboratory_findings: {
    analyte_name: string;
    code: string;
    value: number;
    unit: string;
    reference_range: string;
    interpretation: string;
    observation_date: string;
    is_outdated: boolean;
    days_old: number;
  }[];

  /** SECTION 6: Unstructured document passages meeting cosine threshold */
  relevant_document_evidence: {
    source_document: string;
    page_number: number;
    chunk_id: string;
    similarity_score: number;
    excerpt: string;
    extraction_type: string;
  }[];

  /** SECTION 7: Contradictions, safety alerts, and drug-allergy flags */
  clinical_considerations: string[];

  /** SECTION 8: Data completeness limitations, gaps, and cautions */
  evidence_limitations: string[];

  /** SECTION 9: Exact supporting sources and page citations */
  supporting_sources: {
    source_type: string;
    name: string;
    reference: string;
    verified: boolean;
  }[];

  /** Contradictions detected between structured EHR records and unstructured notes */
  conflicts_detected: {
    type: string;
    severity: 'HIGH' | 'MEDIUM' | 'LOW';
    description: string;
    sources: string[];
  }[];

  /** LLM orchestration metadata */
  llm_generation: {
    model: string;
    status: string;
    max_tokens_enforced: number;
    error?: string | null;
  };
}

// ============================================================================
// 5. DIAGNOSTICS & SYSTEM CONFIGURATION
// ============================================================================

/**
 * Dedicated developer diagnostics payload separated from user-facing clinical chat.
 */
export interface RagDebugDiagnostics {
  patient_id: string;
  patient_name: string;
  query: string;
  execution_latency_ms: number;
  parameterized_cypher_query: string;
  graph_entities_retrieved: {
    conditions: number;
    current_medications: number;
    discontinued_medications: number;
    historical_medications: number;
    allergies: number;
    observations: number;
  };
  vector_search_diagnostics: {
    embedding_model: string;
    scoring_method: string;
    similarity_threshold_applied: number;
    total_candidate_chunks: number;
    chunks_passing_threshold: number;
    raw_chunk_scores: {
      chunk_id: string;
      source_document: string;
      page_number: number;
      similarity_score: number;
      passed_threshold: boolean;
    }[];
  };
  context_fusion_metrics: {
    outdated_labs_count: number;
    conflicts_flagged_count: number;
    conflicts: {
      type: string;
      severity: string;
      description: string;
      sources: string[];
    }[];
  };
  groq_configuration: {
    model: string;
    max_tokens_limit: number;
    temperature: number;
    api_key_configured: boolean;
  };
}

/**
 * Extended response type preserving backwards compatibility for legacy endpoints.
 */
export interface RagResponse extends StructuredClinicalResponse {
  answer?: string;
  question?: string;
  model?: string;
  execution_mode?: string;
  citations?: Citation[];
  graph_relationships?: GraphRelationship[];
  retrieved_graph_context?: string;
  retrieved_vector_context?: string;
  safety_disclaimer?: string;
}

/**
 * Audit result returned after synchronizing records with Google Sheets.
 */
export interface SheetSyncResult {
  success: boolean;
  spreadsheet_id: string;
  timestamp: string;
  synced_patients: number;
  changes_detected: {
    patient_id: string;
    field: string;
    status: string;
    details: string;
  }[];
  message: string;
}

/**
 * Global application runtime settings.
 */
export interface AppSettings {
  groqApiKeyConfigured: boolean;
  groqModel: string;
  neo4jUri: string;
  neo4jUsername: string;
  googleSheetsId: string;
  embeddingModel: string;
  availableGroqModels: string[];
}
