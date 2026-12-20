// ==========================================
// ClinGraph AI - Neo4j Constraints
// Free & Open-Source Healthcare Graph RAG
// ==========================================

// 1. Patient unique constraint on patient_id
CREATE CONSTRAINT patient_id_unique IF NOT EXISTS
FOR (p:Patient) REQUIRE p.patient_id IS UNIQUE;

// 2. Medical Condition unique constraint on condition_id
CREATE CONSTRAINT condition_id_unique IF NOT EXISTS
FOR (c:Condition) REQUIRE c.condition_id IS UNIQUE;

// 3. Medication unique constraint on medication_id
CREATE CONSTRAINT medication_id_unique IF NOT EXISTS
FOR (m:Medication) REQUIRE m.medication_id IS UNIQUE;

// 4. Allergy unique constraint on allergy_id
CREATE CONSTRAINT allergy_id_unique IF NOT EXISTS
FOR (a:Allergy) REQUIRE a.allergy_id IS UNIQUE;

// 5. Observation unique constraint on observation_id
CREATE CONSTRAINT observation_id_unique IF NOT EXISTS
FOR (o:Observation) REQUIRE o.observation_id IS UNIQUE;

// 6. Document unique constraint on document_id
CREATE CONSTRAINT document_id_unique IF NOT EXISTS
FOR (d:Document) REQUIRE d.document_id IS UNIQUE;

// 7. DocumentChunk unique constraint on chunk_id
CREATE CONSTRAINT chunk_id_unique IF NOT EXISTS
FOR (dc:DocumentChunk) REQUIRE dc.chunk_id IS UNIQUE;
