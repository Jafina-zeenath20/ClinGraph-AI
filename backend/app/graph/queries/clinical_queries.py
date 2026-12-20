"""
ClinGraph AI - Parameterized Cypher Queries
All queries use strict parameter binding to eliminate injection and ensure deterministic traversal.
"""

# 1. Retrieve complete patient clinical graph profile
GET_PATIENT_FULL_PROFILE_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
OPTIONAL MATCH (p)-[:HAS_CONDITION]->(c:Condition)
OPTIONAL MATCH (p)-[:HAS_MEDICATION_RECORD]->(m:Medication)
OPTIONAL MATCH (p)-[:HAS_ALLERGY]->(a:Allergy)
OPTIONAL MATCH (p)-[:HAS_OBSERVATION]->(o:Observation)
OPTIONAL MATCH (p)-[:HAS_DOCUMENT]->(d:Document)
RETURN p AS patient,
       collect(DISTINCT c) AS conditions,
       collect(DISTINCT m) AS medications,
       collect(DISTINCT a) AS allergies,
       collect(DISTINCT o) AS observations,
       collect(DISTINCT d) AS documents;
"""

# 2. Retrieve patient graph neighborhood for Cytoscape.js visualization
GET_PATIENT_GRAPH_NEIGHBORHOOD_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
OPTIONAL MATCH (p)-[r1:HAS_CONDITION]->(c:Condition)
OPTIONAL MATCH (p)-[r2:HAS_MEDICATION_RECORD]->(m:Medication)
OPTIONAL MATCH (p)-[r3:HAS_ALLERGY]->(a:Allergy)
OPTIONAL MATCH (p)-[r4:HAS_OBSERVATION]->(o:Observation)
OPTIONAL MATCH (p)-[r5:HAS_DOCUMENT]->(d:Document)
OPTIONAL MATCH (d)-[r6:HAS_CHUNK]->(dc:DocumentChunk)
OPTIONAL MATCH (dc)-[r7:MENTIONS]->(c2:Condition)
OPTIONAL MATCH (dc)-[r8:REFERENCES]->(m2:Medication)
RETURN p, 
       collect(DISTINCT c) AS conditions,
       collect(DISTINCT m) AS medications,
       collect(DISTINCT a) AS allergies,
       collect(DISTINCT o) AS observations,
       collect(DISTINCT d) AS documents,
       collect(DISTINCT dc) AS chunks,
       collect(DISTINCT {from: id(p), to: id(c), type: 'HAS_CONDITION'}) +
       collect(DISTINCT {from: id(p), to: id(m), type: 'HAS_MEDICATION_RECORD'}) +
       collect(DISTINCT {from: id(p), to: id(a), type: 'HAS_ALLERGY'}) +
       collect(DISTINCT {from: id(p), to: id(o), type: 'HAS_OBSERVATION'}) +
       collect(DISTINCT {from: id(p), to: id(d), type: 'HAS_DOCUMENT'}) +
       collect(DISTINCT {from: id(d), to: id(dc), type: 'HAS_CHUNK'}) +
       collect(DISTINCT {from: id(dc), to: id(c2), type: 'MENTIONS'}) +
       collect(DISTINCT {from: id(dc), to: id(m2), type: 'REFERENCES'}) AS edges;
"""

# 3. Parameterized Vector Retrieval via Neo4j Vector Index
VECTOR_SIMILARITY_SEARCH_CYPHER = """
CALL db.index.vector.queryNodes('document_chunk_embeddings', $top_k, $query_embedding)
YIELD node AS chunk, score
WHERE chunk.patient_id = $patient_id
OPTIONAL MATCH (d:Document)-[:HAS_CHUNK]->(chunk)
OPTIONAL MATCH (chunk)-[:MENTIONS]->(c:Condition)
OPTIONAL MATCH (chunk)-[:REFERENCES]->(m:Medication)
RETURN chunk.chunk_id AS chunk_id,
       chunk.text AS text,
       chunk.page_number AS page_number,
       chunk.source_document AS source_document,
       score AS similarity_score,
       collect(DISTINCT c.name) AS mentioned_conditions,
       collect(DISTINCT m.name) AS referenced_medications
ORDER BY score DESC;
"""

# 4. Ingest/Merge Patient Node
MERGE_PATIENT_CYPHER = """
MERGE (p:Patient {patient_id: $patient_id})
ON CREATE SET 
    p.name = $name,
    p.age = $age,
    p.gender = $gender,
    p.record_status = $record_status,
    p.source_record_id = $source_record_id,
    p.created_at = $created_at,
    p.updated_at = $created_at
ON MATCH SET
    p.name = $name,
    p.age = $age,
    p.gender = $gender,
    p.record_status = $record_status,
    p.updated_at = datetime().epochMillis
RETURN p;
"""

# 5. Ingest/Merge Condition and Connect to Patient
MERGE_CONDITION_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
MERGE (c:Condition {condition_id: $condition_id})
ON CREATE SET
    c.patient_id = $patient_id,
    c.name = $name,
    c.icd10_code = $icd10_code,
    c.clinical_status = $clinical_status,
    c.verification_status = $verification_status,
    c.onset_date = $onset_date,
    c.source_record_id = $source_record_id,
    c.timestamp = $timestamp
ON MATCH SET
    c.name = $name,
    c.icd10_code = $icd10_code,
    c.clinical_status = $clinical_status,
    c.timestamp = $timestamp
MERGE (p)-[:HAS_CONDITION]->(c)
RETURN c;
"""

# 6. Ingest/Merge Medication and Connect to Patient
MERGE_MEDICATION_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
MERGE (m:Medication {medication_id: $medication_id})
ON CREATE SET
    m.patient_id = $patient_id,
    m.name = $name,
    m.dosage = $dosage,
    m.frequency = $frequency,
    m.route = $route,
    m.medication_status = $medication_status,
    m.verification_status = $verification_status,
    m.prescribed_date = $prescribed_date,
    m.prescriber = $prescriber,
    m.source_record_id = $source_record_id,
    m.timestamp = $timestamp
ON MATCH SET
    m.dosage = $dosage,
    m.frequency = $frequency,
    m.medication_status = $medication_status,
    m.timestamp = $timestamp
MERGE (p)-[:HAS_MEDICATION_RECORD]->(m)
RETURN m;
"""

# 7. Ingest/Merge Allergy
MERGE_ALLERGY_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
MERGE (a:Allergy {allergy_id: $allergy_id})
ON CREATE SET
    a.patient_id = $patient_id,
    a.allergen = $allergen,
    a.category = $category,
    a.severity = $severity,
    a.reaction = $reaction,
    a.record_status = $record_status,
    a.source_record_id = $source_record_id,
    a.timestamp = $timestamp
MERGE (p)-[:HAS_ALLERGY]->(a)
RETURN a;
"""

# 8. Ingest/Merge Observation
MERGE_OBSERVATION_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
MERGE (o:Observation {observation_id: $observation_id})
ON CREATE SET
    o.patient_id = $patient_id,
    o.code = $code,
    o.analyte_name = $analyte_name,
    o.value = $value,
    o.unit = $unit,
    o.reference_range = $reference_range,
    o.interpretation = $interpretation,
    o.observation_date = $observation_date,
    o.source_record_id = $source_record_id,
    o.timestamp = $timestamp
MERGE (p)-[:HAS_OBSERVATION]->(o)
RETURN o;
"""

# 9. Ingest Document and Chunks with Vector Embeddings
MERGE_DOCUMENT_CHUNK_CYPHER = """
MATCH (p:Patient {patient_id: $patient_id})
MERGE (d:Document {document_id: $document_id})
ON CREATE SET
    d.title = $doc_title,
    d.document_type = $doc_type,
    d.file_name = $file_name,
    d.uploaded_at = $uploaded_at
MERGE (p)-[:HAS_DOCUMENT]->(d)
WITH d
MERGE (dc:DocumentChunk {chunk_id: $chunk_id})
ON CREATE SET
    dc.document_id = $document_id,
    dc.patient_id = $patient_id,
    dc.page_number = $page_number,
    dc.chunk_index = $chunk_index,
    dc.text = $text,
    dc.embedding = $embedding,
    dc.source_document = $file_name,
    dc.timestamp = $timestamp,
    dc.extraction_status = $extraction_status
MERGE (d)-[:HAS_CHUNK]->(dc)
RETURN dc;
"""

# 10. Link Extracted Entities to Document Chunks (MENTIONS / REFERENCES)
LINK_CHUNK_ENTITIES_CYPHER = """
MATCH (dc:DocumentChunk {chunk_id: $chunk_id})
WITH dc
UNWIND $condition_names AS c_name
MATCH (c:Condition {patient_id: dc.patient_id, name: c_name})
MERGE (dc)-[:MENTIONS]->(c)
WITH dc
UNWIND $medication_names AS m_name
MATCH (m:Medication {patient_id: dc.patient_id, name: m_name})
MERGE (dc)-[:REFERENCES]->(m)
RETURN count(dc);
"""
