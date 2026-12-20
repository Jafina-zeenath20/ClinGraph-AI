/**
 * ClinGraph AI - Document Management & Vector Chunk Explorer
 * Simulates PyMuPDF text extraction, chunking with overlap, 384-dim local embeddings, and entity validation.
 */

import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Upload, 
  Layers, 
  Binary, 
  Tag, 
  CheckCircle, 
  AlertCircle,
  FileCheck,
  Search,
  ExternalLink
} from 'lucide-react';
import { MedicalDocument, Patient, DocumentChunk } from '../types/clinical';

interface DocumentManagementViewProps {
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const DocumentManagementView: React.FC<DocumentManagementViewProps> = ({
  selectedPatientId,
  onSelectPatient,
  onNavigateTab
}) => {
  const [documents, setDocuments] = useState<MedicalDocument[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [selectedChunk, setSelectedChunk] = useState<DocumentChunk | null>(null);
  
  // Upload State
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadPatientId, setUploadPatientId] = useState(selectedPatientId || 'PT-1001');
  const [uploadType, setUploadType] = useState('CONSULT_NOTE');
  const [uploadText, setUploadText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showUploadForm, setShowUploadForm] = useState(false);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('/api/documents');
      if (res.ok) {
        const data: MedicalDocument[] = await res.json();
        setDocuments(data);
        if (data.length > 0 && !selectedDocId) {
          setSelectedDocId(data[0].document_id);
          if (data[0].chunks.length > 0) {
            setSelectedChunk(data[0].chunks[0]);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load documents', err);
    }
  };

  const fetchPatients = async () => {
    try {
      const res = await fetch('/api/patients');
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
      }
    } catch (err) {
      console.error('Failed to load patients', err);
    }
  };

  useEffect(() => {
    fetchDocuments();
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      setUploadPatientId(selectedPatientId);
    }
  }, [selectedPatientId]);

  const activeDoc = documents.find(d => d.document_id === selectedDocId) || documents[0];

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadText.trim() || !uploadPatientId) return;

    setIsUploading(true);
    try {
      const res = await fetch('/api/documents/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: uploadPatientId,
          title: uploadTitle || "Clinical Consultation Note",
          document_type: uploadType,
          text_content: uploadText,
          file_name: `${(uploadTitle || 'Clinical_Note').replace(/\s+/g, '_')}.pdf`
        })
      });

      if (res.ok) {
        const newDoc = await res.json();
        setShowUploadForm(false);
        setUploadText('');
        setUploadTitle('');
        await fetchDocuments();
        setSelectedDocId(newDoc.document_id);
        if (newDoc.chunks?.length > 0) {
          setSelectedChunk(newDoc.chunks[0]);
        }
      }
    } catch (err) {
      console.error('Failed to upload document', err);
    } finally {
      setIsUploading(false);
    }
  };

  const loadSampleDocumentTemplate = () => {
    setUploadTitle("Endocrinology Progress Note");
    setUploadType("CONSULT_NOTE");
    setUploadText(`ENDOCRINOLOGY CLINICAL NOTE
PATIENT: Sarah Jenkins (PT-1001)
AGE: 58 | GENDER: Female
DATE: 2024-11-01

SUBJECTIVE:
Patient follows up for routine evaluation of Type 2 Diabetes Mellitus and Essential Hypertension. Tolerating Metformin 500 mg BID with breakfast and dinner. Denies hypoglycemic episodes. Reports mild fatigue. Blood pressure monitored at home averages 126/80 mmHg on Lisinopril 10 mg daily.

OBJECTIVE & PHYSICAL EXAMINATION:
BP 124/78 mmHg, HR 72 bpm, SpO2 99% on room air.
Cardiovascular: Regular rate and rhythm.
Pulmonary: Lungs clear to auscultation bilaterally.
Lower extremities: No pretibial edema. Sensation intact to 10g monofilament.

ASSESSMENT & PLAN:
1. Type 2 Diabetes Mellitus: Glycemic control stable. Continue Metformin 500 mg BID. Reinforce diet and exercise regimen.
2. Essential Hypertension: Well-controlled on Lisinopril 10 mg daily. Continue.
3. Penicillin Allergy: Severe allergy alert confirmed. Avoid all beta-lactams.`);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Medical Document Ingestion</h1>
          <p className="text-xs text-slate-500">
            PyMuPDF text extraction, chunking with overlap, 384-dimensional sentence-transformers embeddings, and entity validation.
          </p>
        </div>

        <button
          onClick={() => setShowUploadForm(!showUploadForm)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{showUploadForm ? 'Close Ingest Panel' : 'Ingest Clinical Document'}</span>
        </button>
      </div>

      {/* Upload & Split Panel */}
      {showUploadForm && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Upload & Process Clinical PDF / Text</h2>
              <p className="text-xs text-slate-500">Document will be split into overlapping chunks, vectorized locally with all-MiniLM-L6-v2, and linked in Neo4j.</p>
            </div>
            <button
              type="button"
              onClick={loadSampleDocumentTemplate}
              className="text-xs text-slate-600 hover:text-slate-900 font-medium underline"
            >
              Insert Clinical Sample Note
            </button>
          </div>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Target Patient
                </label>
                <select
                  value={uploadPatientId}
                  onChange={(e) => setUploadPatientId(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900 bg-white"
                >
                  {patients.map(p => (
                    <option key={p.patient_id} value={p.patient_id}>
                      {p.name} ({p.patient_id})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Document Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Discharge Summary or Clinical Note"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Document Type
                </label>
                <select
                  value={uploadType}
                  onChange={(e) => setUploadType(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900 bg-white"
                >
                  <option value="CLINICAL_DISCHARGE_SUMMARY">Discharge Summary</option>
                  <option value="CONSULT_NOTE">Consultation Note</option>
                  <option value="LAB_REPORT">Laboratory / Diagnostic Report</option>
                  <option value="PROGRESS_NOTE">Outpatient Progress Note</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Document Text Content (Simulated PDF Text Extraction)
              </label>
              <textarea
                rows={7}
                required
                placeholder="Paste clinical text extracted via PyMuPDF..."
                value={uploadText}
                onChange={(e) => setUploadText(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md font-mono focus:outline-hidden focus:ring-1 focus:ring-slate-900"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-slate-400">
                Vector Dimension: <strong>384</strong> · Model: <strong>sentence-transformers/all-MiniLM-L6-v2</strong>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowUploadForm(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUploading}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-xs disabled:opacity-50"
                >
                  {isUploading ? 'Chunking & Vectorizing...' : 'Process & Store in Neo4j'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Main Document Explorer Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Document List (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Indexed Clinical Documents</span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">{documents.length} Files</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {documents.map(doc => {
              const isSelected = doc.document_id === selectedDocId;
              const docPatient = patients.find(p => p.patient_id === doc.patient_id);

              return (
                <button
                  key={doc.document_id}
                  onClick={() => {
                    setSelectedDocId(doc.document_id);
                    if (doc.chunks.length > 0) {
                      setSelectedChunk(doc.chunks[0]);
                    }
                  }}
                  className={`w-full text-left p-4 transition-colors flex flex-col gap-1.5 ${
                    isSelected ? 'bg-slate-100 border-l-2 border-slate-900' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-medium text-slate-900 px-1.5 py-0.5 rounded bg-slate-200/60">
                      {doc.patient_id}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {doc.chunks.length} chunks
                    </span>
                  </div>

                  <p className="text-sm font-bold text-slate-900 truncate">{doc.title}</p>
                  <p className="text-xs text-slate-500 font-mono truncate">{doc.file_name}</p>

                  <div className="text-xs text-slate-400 flex items-center gap-2 mt-1">
                    <span>{docPatient?.name || 'Synthetic Patient'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.total_pages} {doc.total_pages === 1 ? 'Page' : 'Pages'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Document Chunks & Vector Embedding Inspector (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {activeDoc ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              
              {/* Document Banner */}
              <div className="p-6 border-b border-slate-100 bg-slate-50">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-slate-900">{activeDoc.title}</h2>
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        {activeDoc.document_type}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 font-mono">
                      <span>Doc ID: {activeDoc.document_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>File: {activeDoc.file_name}</span>
                      <span aria-hidden="true">·</span>
                      <span>Total Chunks: {activeDoc.chunks.length}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onSelectPatient(activeDoc.patient_id);
                      onNavigateTab('rag');
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Query this Note</span>
                  </button>
                </div>
              </div>

              {/* Chunks List */}
              <div className="p-6 space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                    Extracted & Vectorized Chunks ({activeDoc.chunks.length})
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeDoc.chunks.map((chk) => {
                      const isChunkSelected = selectedChunk?.chunk_id === chk.chunk_id;
                      return (
                        <div
                          key={chk.chunk_id}
                          onClick={() => setSelectedChunk(chk)}
                          className={`p-4 rounded-lg border cursor-pointer transition-all ${
                            isChunkSelected
                              ? 'border-slate-900 bg-slate-50 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-mono font-bold text-slate-900">
                              Chunk #{chk.chunk_index} (Page {chk.page_number})
                            </span>
                            <span className="text-xs px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold font-mono">
                              {chk.extraction_status}
                            </span>
                          </div>

                          <p className="text-xs text-slate-700 line-clamp-3 leading-relaxed mb-3">
                            {chk.text}
                          </p>

                          {/* Extracted Entity Tags */}
                          {(chk.extracted_conditions.length > 0 || chk.extracted_medications.length > 0) && (
                            <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                              {chk.extracted_conditions.map((c, i) => (
                                <span key={i} className="text-xs font-mono px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">
                                  {c}
                                </span>
                              ))}
                              {chk.extracted_medications.map((m, i) => (
                                <span key={i} className="text-xs font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                                  {m}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Selected Chunk Deep Dive */}
                {selectedChunk && (
                  <div className="mt-6 p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200/60 pb-3">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                          Chunk Vector & Entity Inspection
                        </h4>
                        <span className="text-xs font-mono text-slate-500">
                          {selectedChunk.chunk_id} · Page {selectedChunk.page_number}
                        </span>
                      </div>
                      <span className="text-xs font-mono text-slate-600">
                        384 Dimensions (Cosine)
                      </span>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-slate-700 mb-1">Full Chunk Text Passage:</p>
                      <div className="p-3.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 leading-relaxed font-sans">
                        {selectedChunk.text}
                      </div>
                    </div>

                    {/* Embedding Vector Sample */}
                    <div>
                      <p className="text-xs font-medium text-slate-700 mb-1">
                        Local Embedding Tensor Sample (first 16 dimensions of 384):
                      </p>
                      <div className="p-2.5 bg-slate-900 text-cyan-400 font-mono text-xs rounded-lg overflow-x-auto">
                        [{selectedChunk.embedding.slice(0, 16).map(v => v.toFixed(5)).join(', ')}, ...]
                      </div>
                    </div>

                    {/* Graph Relationships linked */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
                      <div className="p-3 bg-white border border-slate-200 rounded-lg">
                        <span className="font-semibold text-rose-700">[:MENTIONS] Condition:</span>
                        <p className="text-slate-600 mt-0.5">
                          {selectedChunk.extracted_conditions.join(', ') || 'No conditions identified in this chunk.'}
                        </p>
                      </div>

                      <div className="p-3 bg-white border border-slate-200 rounded-lg">
                        <span className="font-semibold text-emerald-700">[:REFERENCES] Medication:</span>
                        <p className="text-slate-600 mt-0.5">
                          {selectedChunk.extracted_medications.join(', ') || 'No medications identified in this chunk.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">No medical documents loaded.</p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
};
