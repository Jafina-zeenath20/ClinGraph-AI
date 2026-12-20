// ==========================================
// ClinGraph AI - Neo4j Indexes & Vector Index
// Free & Open-Source Healthcare Graph RAG
// ==========================================

// Standard property indexes for fast Cypher lookup
CREATE INDEX patient_name_idx IF NOT EXISTS
FOR (p:Patient) ON (p.name);

CREATE INDEX condition_name_idx IF NOT EXISTS
FOR (c:Condition) ON (c.name);

CREATE INDEX condition_code_idx IF NOT EXISTS
FOR (c:Condition) ON (c.icd10_code);

CREATE INDEX medication_name_idx IF NOT EXISTS
FOR (m:Medication) ON (m.name);

CREATE INDEX chunk_patient_id_idx IF NOT EXISTS
FOR (dc:DocumentChunk) ON (dc.patient_id);

CREATE INDEX document_patient_id_idx IF NOT EXISTS
FOR (d:Document) ON (d.patient_id);

// Neo4j Vector Index for 384-dimensional sentence-transformers/all-MiniLM-L6-v2
CREATE VECTOR INDEX document_chunk_embeddings IF NOT EXISTS
FOR (dc:DocumentChunk) ON (dc.embedding)
OPTIONS {
  indexConfig: {
    `vector.dimensions`: 384,
    `vector.similarity_function`: 'cosine'
  }
};
