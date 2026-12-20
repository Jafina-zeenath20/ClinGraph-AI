// ==============================================================================
// ClinGraph AI — Complete Master Neo4j Knowledge Graph Seeding Script
// Run this directly in Neo4j Browser (http://localhost:7474) or cypher-shell
// ==============================================================================

// 1. UNIQUE CONSTRAINTS
CREATE CONSTRAINT patient_id_unique IF NOT EXISTS FOR (p:Patient) REQUIRE p.patient_id IS UNIQUE;
CREATE CONSTRAINT condition_id_unique IF NOT EXISTS FOR (c:Condition) REQUIRE c.condition_id IS UNIQUE;
CREATE CONSTRAINT medication_id_unique IF NOT EXISTS FOR (m:Medication) REQUIRE m.medication_id IS UNIQUE;
CREATE CONSTRAINT allergy_id_unique IF NOT EXISTS FOR (a:Allergy) REQUIRE a.allergy_id IS UNIQUE;
CREATE CONSTRAINT observation_id_unique IF NOT EXISTS FOR (o:Observation) REQUIRE o.observation_id IS UNIQUE;
CREATE CONSTRAINT document_id_unique IF NOT EXISTS FOR (d:Document) REQUIRE d.document_id IS UNIQUE;
CREATE CONSTRAINT chunk_id_unique IF NOT EXISTS FOR (dc:DocumentChunk) REQUIRE dc.chunk_id IS UNIQUE;

// 2. PROPERTY INDEXES
CREATE INDEX patient_name_idx IF NOT EXISTS FOR (p:Patient) ON (p.name);
CREATE INDEX condition_name_idx IF NOT EXISTS FOR (c:Condition) ON (c.name);
CREATE INDEX condition_code_idx IF NOT EXISTS FOR (c:Condition) ON (c.icd10_code);
CREATE INDEX medication_name_idx IF NOT EXISTS FOR (m:Medication) ON (m.name);
CREATE INDEX chunk_patient_id_idx IF NOT EXISTS FOR (dc:DocumentChunk) ON (dc.patient_id);
CREATE INDEX document_patient_id_idx IF NOT EXISTS FOR (d:Document) ON (d.patient_id);

// 3. CREATE PATIENTS
MERGE (p1:Patient {patient_id: 'PT-1001'})
ON CREATE SET 
  p1.name = 'Sarah Jenkins', 
  p1.age = 58, 
  p1.gender = 'Female', 
  p1.record_status = 'ACTIVE', 
  p1.source_record_id = 'SYNTH-EHR-001',
  p1.created_at = '2021-04-12T09:00:00Z';

MERGE (p2:Patient {patient_id: 'PT-1002'})
ON CREATE SET 
  p2.name = 'Robert Chen', 
  p2.age = 64, 
  p2.gender = 'Male', 
  p2.record_status = 'ACTIVE', 
  p2.source_record_id = 'SYNTH-EHR-002',
  p2.created_at = '2020-08-11T14:30:00Z';

MERGE (p3:Patient {patient_id: 'PT-1003'})
ON CREATE SET 
  p3.name = 'Elena Rostova', 
  p3.age = 42, 
  p3.gender = 'Female', 
  p3.record_status = 'ACTIVE', 
  p3.source_record_id = 'SYNTH-EHR-003',
  p3.created_at = '2015-11-04T11:15:00Z';

// 4. CREATE CONDITIONS & LINK TO PATIENTS
MERGE (c1:Condition {condition_id: 'COND-1001-T2D'})
ON CREATE SET 
  c1.patient_id = 'PT-1001',
  c1.name = 'Type 2 Diabetes Mellitus', 
  c1.icd10_code = 'E11.9', 
  c1.clinical_status = 'ACTIVE', 
  c1.verification_status = 'CONFIRMED', 
  c1.onset_date = '2021-04-12';

MERGE (c2:Condition {condition_id: 'COND-1001-HTN'})
ON CREATE SET 
  c2.patient_id = 'PT-1001',
  c2.name = 'Essential Hypertension', 
  c2.icd10_code = 'I10', 
  c2.clinical_status = 'ACTIVE', 
  c2.verification_status = 'CONFIRMED', 
  c2.onset_date = '2019-09-03';

MERGE (c3:Condition {condition_id: 'COND-1002-AFIB'})
ON CREATE SET 
  c3.patient_id = 'PT-1002',
  c3.name = 'Atrial Fibrillation', 
  c3.icd10_code = 'I48.91', 
  c3.clinical_status = 'ACTIVE', 
  c3.verification_status = 'CONFIRMED', 
  c3.onset_date = '2022-01-20';

MERGE (c4:Condition {condition_id: 'COND-1002-CAD'})
ON CREATE SET 
  c4.patient_id = 'PT-1002',
  c4.name = 'Coronary Artery Disease', 
  c4.icd10_code = 'I25.10', 
  c4.clinical_status = 'ACTIVE', 
  c4.verification_status = 'CONFIRMED', 
  c4.onset_date = '2020-08-11';

MERGE (c5:Condition {condition_id: 'COND-1003-ASTH'})
ON CREATE SET 
  c5.patient_id = 'PT-1003',
  c5.name = 'Moderate Persistent Asthma', 
  c5.icd10_code = 'J45.40', 
  c5.clinical_status = 'ACTIVE', 
  c5.verification_status = 'CONFIRMED', 
  c5.onset_date = '2015-11-04';

// Relationships: HAS_CONDITION
MATCH (p:Patient {patient_id: 'PT-1001'}), (c1:Condition {condition_id: 'COND-1001-T2D'}) MERGE (p)-[:HAS_CONDITION]->(c1);
MATCH (p:Patient {patient_id: 'PT-1001'}), (c2:Condition {condition_id: 'COND-1001-HTN'}) MERGE (p)-[:HAS_CONDITION]->(c2);
MATCH (p:Patient {patient_id: 'PT-1002'}), (c3:Condition {condition_id: 'COND-1002-AFIB'}) MERGE (p)-[:HAS_CONDITION]->(c3);
MATCH (p:Patient {patient_id: 'PT-1002'}), (c4:Condition {condition_id: 'COND-1002-CAD'}) MERGE (p)-[:HAS_CONDITION]->(c4);
MATCH (p:Patient {patient_id: 'PT-1003'}), (c5:Condition {condition_id: 'COND-1003-ASTH'}) MERGE (p)-[:HAS_CONDITION]->(c5);

// 5. CREATE MEDICATIONS & LINK TO PATIENTS
MERGE (m1:Medication {medication_id: 'MED-1001-MET'})
ON CREATE SET 
  m1.patient_id = 'PT-1001',
  m1.name = 'Metformin', 
  m1.dosage = '500 mg', 
  m1.frequency = 'Twice daily with meals', 
  m1.route = 'oral', 
  m1.medication_status = 'ACTIVE', 
  m1.prescribed_date = '2021-04-15',
  m1.prescriber = 'Dr. Aris Thorne';

MERGE (m2:Medication {medication_id: 'MED-1001-LIS'})
ON CREATE SET 
  m2.patient_id = 'PT-1001',
  m2.name = 'Lisinopril', 
  m2.dosage = '10 mg', 
  m2.frequency = 'Once daily in morning', 
  m2.route = 'oral', 
  m2.medication_status = 'ACTIVE', 
  m2.prescribed_date = '2019-09-10',
  m2.prescriber = 'Dr. Aris Thorne';

MERGE (m3:Medication {medication_id: 'MED-1002-API'})
ON CREATE SET 
  m3.patient_id = 'PT-1002',
  m3.name = 'Apixaban (Eliquis)', 
  m3.dosage = '5 mg', 
  m3.frequency = 'Twice daily', 
  m3.route = 'oral', 
  m3.medication_status = 'ACTIVE', 
  m3.prescribed_date = '2022-01-25',
  m3.prescriber = 'Dr. Maya Patel';

MERGE (m4:Medication {medication_id: 'MED-1002-ATO'})
ON CREATE SET 
  m4.patient_id = 'PT-1002',
  m4.name = 'Atorvastatin', 
  m4.dosage = '40 mg', 
  m4.frequency = 'Once daily at bedtime', 
  m4.route = 'oral', 
  m4.medication_status = 'ACTIVE', 
  m4.prescribed_date = '2020-08-15',
  m4.prescriber = 'Dr. Maya Patel';

MERGE (m5:Medication {medication_id: 'MED-1003-ADV'})
ON CREATE SET 
  m5.patient_id = 'PT-1003',
  m5.name = 'Fluticasone/Salmeterol', 
  m5.dosage = '250/50 mcg', 
  m5.frequency = '1 inhalation twice daily', 
  m5.route = 'inhalation', 
  m5.medication_status = 'ACTIVE', 
  m5.prescribed_date = '2023-03-01',
  m5.prescriber = 'Dr. Lucas Vance';

MERGE (m6:Medication {medication_id: 'MED-1003-ALB'})
ON CREATE SET 
  m6.patient_id = 'PT-1003',
  m6.name = 'Albuterol HFA', 
  m6.dosage = '90 mcg', 
  m6.frequency = '1-2 puffs every 4-6 hours PRN wheezing', 
  m6.route = 'inhalation', 
  m6.medication_status = 'ACTIVE', 
  m6.prescribed_date = '2015-11-04',
  m6.prescriber = 'Dr. Lucas Vance';

// Relationships: HAS_MEDICATION_RECORD
MATCH (p:Patient {patient_id: 'PT-1001'}), (m1:Medication {medication_id: 'MED-1001-MET'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m1);
MATCH (p:Patient {patient_id: 'PT-1001'}), (m2:Medication {medication_id: 'MED-1001-LIS'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m2);
MATCH (p:Patient {patient_id: 'PT-1002'}), (m3:Medication {medication_id: 'MED-1002-API'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m3);
MATCH (p:Patient {patient_id: 'PT-1002'}), (m4:Medication {medication_id: 'MED-1002-ATO'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m4);
MATCH (p:Patient {patient_id: 'PT-1003'}), (m5:Medication {medication_id: 'MED-1003-ADV'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m5);
MATCH (p:Patient {patient_id: 'PT-1003'}), (m6:Medication {medication_id: 'MED-1003-ALB'}) MERGE (p)-[:HAS_MEDICATION_RECORD]->(m6);

// 6. CREATE ALLERGIES & LINK TO PATIENTS
MERGE (a1:Allergy {allergy_id: 'ALG-1001-PEN'})
ON CREATE SET 
  a1.patient_id = 'PT-1001',
  a1.allergen = 'Penicillin G', 
  a1.category = 'MEDICATION', 
  a1.severity = 'SEVERE', 
  a1.reaction = 'Anaphylaxis and generalized urticaria with facial edema',
  a1.record_status = 'ACTIVE';

MERGE (a2:Allergy {allergy_id: 'ALG-1002-SUL'})
ON CREATE SET 
  a2.patient_id = 'PT-1002',
  a2.allergen = 'Sulfa drugs (Sulfamethoxazole)', 
  a2.category = 'MEDICATION', 
  a2.severity = 'MODERATE', 
  a2.reaction = 'Maculopapular cutaneous rash',
  a2.record_status = 'ACTIVE';

MERGE (a3:Allergy {allergy_id: 'ALG-1003-ASA'})
ON CREATE SET 
  a3.patient_id = 'PT-1003',
  a3.allergen = 'Aspirin & NSAIDs', 
  a3.category = 'MEDICATION', 
  a3.severity = 'SEVERE', 
  a3.reaction = 'Severe acute bronchospasm (Samter Triad variant)',
  a3.record_status = 'ACTIVE';

// Relationships: HAS_ALLERGY
MATCH (p:Patient {patient_id: 'PT-1001'}), (a1:Allergy {allergy_id: 'ALG-1001-PEN'}) MERGE (p)-[:HAS_ALLERGY]->(a1);
MATCH (p:Patient {patient_id: 'PT-1002'}), (a2:Allergy {allergy_id: 'ALG-1002-SUL'}) MERGE (p)-[:HAS_ALLERGY]->(a2);
MATCH (p:Patient {patient_id: 'PT-1003'}), (a3:Allergy {allergy_id: 'ALG-1003-ASA'}) MERGE (p)-[:HAS_ALLERGY]->(a3);

// 7. CREATE OBSERVATIONS (LABS) & LINK TO PATIENTS
MERGE (o1:Observation {observation_id: 'OBS-1001-HBA1C'})
ON CREATE SET 
  o1.patient_id = 'PT-1001',
  o1.code = '4548-4', 
  o1.analyte_name = 'Hemoglobin A1c', 
  o1.value = 7.8, 
  o1.unit = '%', 
  o1.reference_range = '< 5.7 %', 
  o1.interpretation = 'HIGH',
  o1.observation_date = '2024-10-18T08:30:00Z';

MERGE (o2:Observation {observation_id: 'OBS-1001-CREAT'})
ON CREATE SET 
  o2.patient_id = 'PT-1001',
  o2.code = '2160-0', 
  o2.analyte_name = 'Serum Creatinine', 
  o2.value = 1.1, 
  o2.unit = 'mg/dL', 
  o2.reference_range = '0.59 - 1.04 mg/dL', 
  o2.interpretation = 'SLIGHTLY_ELEVATED',
  o2.observation_date = '2024-10-18T08:30:00Z';

MERGE (o3:Observation {observation_id: 'OBS-1002-BNP'})
ON CREATE SET 
  o3.patient_id = 'PT-1002',
  o3.code = '33762-6', 
  o3.analyte_name = 'NT-proBNP', 
  o3.value = 420.0, 
  o3.unit = 'pg/mL', 
  o3.reference_range = '< 125 pg/mL', 
  o3.interpretation = 'HIGH',
  o3.observation_date = '2024-09-05T10:00:00Z';

MERGE (o4:Observation {observation_id: 'OBS-1003-SPIRO'})
ON CREATE SET 
  o4.patient_id = 'PT-1003',
  o4.code = '19926-5', 
  o4.analyte_name = 'FEV1 / FVC Ratio', 
  o4.value = 68.0, 
  o4.unit = '%', 
  o4.reference_range = '>= 75 %', 
  o4.interpretation = 'LOW',
  o4.observation_date = '2024-08-12T14:15:00Z';

// Relationships: HAS_OBSERVATION
MATCH (p:Patient {patient_id: 'PT-1001'}), (o1:Observation {observation_id: 'OBS-1001-HBA1C'}) MERGE (p)-[:HAS_OBSERVATION]->(o1);
MATCH (p:Patient {patient_id: 'PT-1001'}), (o2:Observation {observation_id: 'OBS-1001-CREAT'}) MERGE (p)-[:HAS_OBSERVATION]->(o2);
MATCH (p:Patient {patient_id: 'PT-1002'}), (o3:Observation {observation_id: 'OBS-1002-BNP'}) MERGE (p)-[:HAS_OBSERVATION]->(o3);
MATCH (p:Patient {patient_id: 'PT-1003'}), (o4:Observation {observation_id: 'OBS-1003-SPIRO'}) MERGE (p)-[:HAS_OBSERVATION]->(o4);

// 8. CREATE DOCUMENTS & CHUNKS WITH RELATIONSHIPS
MERGE (d1:Document {document_id: 'DOC-PT-1001-DS'})
ON CREATE SET 
  d1.patient_id = 'PT-1001',
  d1.title = 'Hospital Clinical Discharge Summary',
  d1.document_type = 'CLINICAL_DISCHARGE_SUMMARY',
  d1.file_name = 'Discharge_Summary_PT1001.pdf',
  d1.total_pages = 2,
  d1.uploaded_at = '2024-10-18T14:30:00Z';

MATCH (p:Patient {patient_id: 'PT-1001'}), (d1:Document {document_id: 'DOC-PT-1001-DS'})
MERGE (p)-[:HAS_DOCUMENT]->(d1);

MERGE (dc1:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C1'})
ON CREATE SET
  dc1.document_id = 'DOC-PT-1001-DS',
  dc1.patient_id = 'PT-1001',
  dc1.page_number = 1,
  dc1.chunk_index = 1,
  dc1.source_document = 'Discharge_Summary_PT1001.pdf',
  dc1.text = 'ADMISSION DIAGNOSIS: Sarah Jenkins (PT-1001), 58F, presented for management of suboptimally controlled Type 2 Diabetes Mellitus with postprandial glucose excursions to 195 mg/dL. Co-morbid Essential Hypertension well-compensated on Lisinopril 10mg daily. Severe allergy to Penicillin G documented.',
  dc1.extraction_status = 'VALIDATED';

MERGE (dc2:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C2'})
ON CREATE SET
  dc2.document_id = 'DOC-PT-1001-DS',
  dc2.patient_id = 'PT-1001',
  dc2.page_number = 1,
  dc2.chunk_index = 2,
  dc2.source_document = 'Discharge_Summary_PT1001.pdf',
  dc2.text = 'HOSPITAL COURSE & RENAL WATCH: Serum Creatinine 1.1 mg/dL, borderline eGFR 58 mL/min/1.73m2. Metformin 500 mg BID maintained with patient counseling regarding adequate hydration and lactic acidosis prevention.',
  dc2.extraction_status = 'VALIDATED';

MERGE (dc3:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C3'})
ON CREATE SET
  dc3.document_id = 'DOC-PT-1001-DS',
  dc3.patient_id = 'PT-1001',
  dc3.page_number = 2,
  dc3.chunk_index = 3,
  dc3.source_document = 'Discharge_Summary_PT1001.pdf',
  dc3.text = 'DISCHARGE ORDERS: Continue Metformin 500 mg PO BID with meals. Continue Lisinopril 10 mg PO QD. Add Atorvastatin 20 mg PO QD. Strictly avoid cephalosporins and penicillins. Follow-up HbA1c and creatinine in 12 weeks.',
  dc3.extraction_status = 'VALIDATED';

MATCH (d1:Document {document_id: 'DOC-PT-1001-DS'}), (dc1:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C1'}) MERGE (d1)-[:HAS_CHUNK]->(dc1);
MATCH (d1:Document {document_id: 'DOC-PT-1001-DS'}), (dc2:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C2'}) MERGE (d1)-[:HAS_CHUNK]->(dc2);
MATCH (d1:Document {document_id: 'DOC-PT-1001-DS'}), (dc3:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C3'}) MERGE (d1)-[:HAS_CHUNK]->(dc3);

// 9. DOCUMENTS & CHUNKS FOR PT-1002 (Robert Chen)
MERGE (d2:Document {document_id: 'DOC-PT-1002-CAR'})
ON CREATE SET 
  d2.patient_id = 'PT-1002',
  d2.title = 'Cardiology Consultation Note',
  d2.document_type = 'CONSULT_NOTE',
  d2.file_name = 'Cardiology_Consult_PT1002.pdf',
  d2.total_pages = 1,
  d2.uploaded_at = '2024-09-05T12:00:00Z';

MATCH (p2:Patient {patient_id: 'PT-1002'}), (d2:Document {document_id: 'DOC-PT-1002-CAR'})
MERGE (p2)-[:HAS_DOCUMENT]->(d2);

MERGE (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'})
ON CREATE SET
  dc4.document_id = 'DOC-PT-1002-CAR',
  dc4.patient_id = 'PT-1002',
  dc4.page_number = 1,
  dc4.chunk_index = 1,
  dc4.source_document = 'Cardiology_Consult_PT1002.pdf',
  dc4.text = 'CARDIOLOGY EVALUATION: Robert Chen (PT-1002), 64M, with paroxysmal Atrial Fibrillation and stable Coronary Artery Disease. Currently maintained on Apixaban 5mg BID for thromboembolic stroke prophylaxis (CHA2DS2-VASc score = 3). Lipids treated with Atorvastatin 40mg nightly.',
  dc4.extraction_status = 'VALIDATED';

MERGE (dc5:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C2'})
ON CREATE SET
  dc5.document_id = 'DOC-PT-1002-CAR',
  dc5.patient_id = 'PT-1002',
  dc5.page_number = 1,
  dc5.chunk_index = 2,
  dc5.source_document = 'Cardiology_Consult_PT1002.pdf',
  dc5.text = 'LABORATORY & ALLERGY REVIEW: NT-proBNP evaluated at 420 pg/mL indicating mild neurohormonal ventricular stress without frank congestive heart failure. Sulfa allergy re-confirmed (cutaneous maculopapular rash). Patient instructed to avoid NSAIDs due to bleeding hazard with anticoagulant.',
  dc5.extraction_status = 'VALIDATED';

MATCH (d2:Document {document_id: 'DOC-PT-1002-CAR'}), (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'}) MERGE (d2)-[:HAS_CHUNK]->(dc4);
MATCH (d2:Document {document_id: 'DOC-PT-1002-CAR'}), (dc5:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C2'}) MERGE (d2)-[:HAS_CHUNK]->(dc5);

// 10. DOCUMENTS & CHUNKS FOR PT-1003 (Elena Rostova)
MERGE (d3:Document {document_id: 'DOC-PT-1003-PUL'})
ON CREATE SET 
  d3.patient_id = 'PT-1003',
  d3.title = 'Pulmonology Spirometry Evaluation',
  d3.document_type = 'LAB_REPORT',
  d3.file_name = 'Pulmonology_Spiro_PT1003.pdf',
  d3.total_pages = 1,
  d3.uploaded_at = '2024-08-12T16:00:00Z';

MATCH (p3:Patient {patient_id: 'PT-1003'}), (d3:Document {document_id: 'DOC-PT-1003-PUL'})
MERGE (p3)-[:HAS_DOCUMENT]->(d3);

MERGE (dc6:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C1'})
ON CREATE SET
  dc6.document_id = 'DOC-PT-1003-PUL',
  dc6.patient_id = 'PT-1003',
  dc6.page_number = 1,
  dc6.chunk_index = 1,
  dc6.source_document = 'Pulmonology_Spiro_PT1003.pdf',
  dc6.text = 'PULMONOLOGY ASSESSMENT: Elena Rostova (PT-1003), 42F, clinical diagnosis of Moderate Persistent Asthma. Spirometry testing demonstrates post-bronchodilator FEV1/FVC ratio of 68%, indicating mild-to-moderate airflow obstruction with significant reversibility (+14% FEV1 post-albuterol).',
  dc6.extraction_status = 'VALIDATED';

MERGE (dc7:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C2'})
ON CREATE SET
  dc7.document_id = 'DOC-PT-1003-PUL',
  dc7.patient_id = 'PT-1003',
  dc7.page_number = 1,
  dc7.chunk_index = 2,
  dc7.source_document = 'Pulmonology_Spiro_PT1003.pdf',
  dc7.text = 'ALLERGY & MEDICATION REGIMEN: Maintained on Fluticasone/Salmeterol 250/50 mcg 1 puff BID with Albuterol rescue inhaler. CRITICAL ALERT: Severe aspirin-exacerbated respiratory disease (Aspirin/NSAID allergy). Exposure causes acute bronchospasm.',
  dc7.extraction_status = 'VALIDATED';

MATCH (d3:Document {document_id: 'DOC-PT-1003-PUL'}), (dc6:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C1'}) MERGE (d3)-[:HAS_CHUNK]->(dc6);
MATCH (d3:Document {document_id: 'DOC-PT-1003-PUL'}), (dc7:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C2'}) MERGE (d3)-[:HAS_CHUNK]->(dc7);

// 11. LINK CHUNKS TO ENTITIES (MENTIONS & REFERENCES)
MATCH (dc1:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C1'}), (c1:Condition {condition_id: 'COND-1001-T2D'}) MERGE (dc1)-[:MENTIONS]->(c1);
MATCH (dc1:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C1'}), (c2:Condition {condition_id: 'COND-1001-HTN'}) MERGE (dc1)-[:MENTIONS]->(c2);
MATCH (dc1:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C1'}), (m2:Medication {medication_id: 'MED-1001-LIS'}) MERGE (dc1)-[:REFERENCES]->(m2);
MATCH (dc2:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C2'}), (m1:Medication {medication_id: 'MED-1001-MET'}) MERGE (dc2)-[:REFERENCES]->(m1);
MATCH (dc3:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C3'}), (m1:Medication {medication_id: 'MED-1001-MET'}) MERGE (dc3)-[:REFERENCES]->(m1);
MATCH (dc3:DocumentChunk {chunk_id: 'CHUNK-PT-1001-C3'}), (m2:Medication {medication_id: 'MED-1001-LIS'}) MERGE (dc3)-[:REFERENCES]->(m2);

MATCH (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'}), (c3:Condition {condition_id: 'COND-1002-AFIB'}) MERGE (dc4)-[:MENTIONS]->(c3);
MATCH (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'}), (c4:Condition {condition_id: 'COND-1002-CAD'}) MERGE (dc4)-[:MENTIONS]->(c4);
MATCH (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'}), (m3:Medication {medication_id: 'MED-1002-API'}) MERGE (dc4)-[:REFERENCES]->(m3);
MATCH (dc4:DocumentChunk {chunk_id: 'CHUNK-PT-1002-C1'}), (m4:Medication {medication_id: 'MED-1002-ATO'}) MERGE (dc4)-[:REFERENCES]->(m4);

MATCH (dc6:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C1'}), (c5:Condition {condition_id: 'COND-1003-ASTH'}) MERGE (dc6)-[:MENTIONS]->(c5);
MATCH (dc6:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C1'}), (m6:Medication {medication_id: 'MED-1003-ALB'}) MERGE (dc6)-[:REFERENCES]->(m6);
MATCH (dc7:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C2'}), (m5:Medication {medication_id: 'MED-1003-ADV'}) MERGE (dc7)-[:REFERENCES]->(m5);
MATCH (dc7:DocumentChunk {chunk_id: 'CHUNK-PT-1003-C2'}), (m6:Medication {medication_id: 'MED-1003-ALB'}) MERGE (dc7)-[:REFERENCES]->(m6);

// Verification query
MATCH (p:Patient)
OPTIONAL MATCH (p)-[r]->(n)
RETURN p.name, count(r) AS relationships_count;
