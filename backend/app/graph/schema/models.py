"""
ClinGraph AI - Graph Schema Models
Enforces schema consistency across synthetic patient ingestion, Cypher records, and RAG contexts.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime

class PatientModel(BaseModel):
    patient_id: str = Field(..., description="Stable unique patient identifier (e.g., PT-1001)")
    name: str = Field(..., description="Synthetic patient full name")
    age: int = Field(..., ge=0, le=125)
    gender: str = Field(...)
    created_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    source_record_id: Optional[str] = None
    record_status: str = Field(default="ACTIVE")

class ConditionModel(BaseModel):
    condition_id: str
    patient_id: str
    name: str = Field(..., description="Clinical condition title (e.g., Type 2 Diabetes Mellitus)")
    icd10_code: Optional[str] = None
    clinical_status: str = Field(default="ACTIVE")  # ACTIVE, RESOLVED, CHRONIC
    verification_status: str = Field(default="CONFIRMED")  # CONFIRMED vs EXTRACTED_UNVERIFIED
    onset_date: Optional[str] = None
    source_record_id: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class MedicationModel(BaseModel):
    medication_id: str
    patient_id: str
    name: str = Field(..., description="Medication name (e.g., Metformin 500mg)")
    dosage: str
    frequency: str
    route: str = "oral"
    medication_status: str = Field(default="ACTIVE")  # ACTIVE, DISCONTINUED, SUSPENDED
    verification_status: str = Field(default="CONFIRMED")
    prescribed_date: Optional[str] = None
    prescriber: Optional[str] = None
    source_record_id: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class AllergyModel(BaseModel):
    allergy_id: str
    patient_id: str
    allergen: str = Field(..., description="Substance or drug allergen (e.g., Penicillin G)")
    category: str = "MEDICATION"  # MEDICATION, FOOD, ENVIRONMENT
    severity: str = "MODERATE"  # MILD, MODERATE, SEVERE / ANAPHYLACTIC
    reaction: str = "Rash and urticaria"
    record_status: str = "ACTIVE"
    source_record_id: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class ObservationModel(BaseModel):
    observation_id: str
    patient_id: str
    code: str = Field(..., description="LOINC or clinical test name (e.g., HbA1c, Serum Creatinine)")
    analyte_name: str
    value: float
    unit: str
    reference_range: str
    interpretation: str = "NORMAL"  # LOW, NORMAL, HIGH, CRITICAL
    observation_date: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    source_record_id: Optional[str] = None
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())

class DocumentChunkModel(BaseModel):
    chunk_id: str
    document_id: str
    patient_id: str
    page_number: int
    chunk_index: int
    text: str
    embedding: Optional[List[float]] = None
    source_document: str
    timestamp: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    extracted_conditions: List[str] = []
    extracted_medications: List[str] = []
    extraction_status: str = "VALIDATED"  # PENDING, VALIDATED, REJECTED

class DocumentModel(BaseModel):
    document_id: str
    patient_id: str
    title: str
    document_type: str = "CLINICAL_DISCHARGE_SUMMARY"  # DISCHARGE_SUMMARY, LAB_REPORT, CONSULT_NOTE
    file_name: str
    file_size_bytes: int
    total_pages: int
    total_chunks: int = 0
    uploaded_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())
    source_record_id: Optional[str] = None
