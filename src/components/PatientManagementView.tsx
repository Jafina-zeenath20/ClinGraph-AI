/**
 * ClinGraph AI - Patient Management & Clinical Profile View
 * Comprehensive view of synthetic patients, active EHR conditions, pharmacotherapy, allergies, and lab trends.
 */

import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Plus, 
  Activity, 
  Pill, 
  ShieldAlert, 
  FlaskConical, 
  FileText,
  Calendar,
  Share2,
  Sparkles,
  CheckCircle2,
  X
} from 'lucide-react';
import { Patient, PatientFullProfile } from '../types/clinical';

interface PatientManagementViewProps {
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const PatientManagementView: React.FC<PatientManagementViewProps> = ({
  selectedPatientId,
  onSelectPatient,
  onNavigateTab
}) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [profile, setProfile] = useState<PatientFullProfile | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProfileTab, setActiveProfileTab] = useState<'conditions' | 'medications' | 'allergies' | 'observations' | 'documents'>('conditions');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // New Patient Form State
  const [newPatientName, setNewPatientName] = useState('');
  const [newPatientAge, setNewPatientAge] = useState('52');
  const [newPatientGender, setNewPatientGender] = useState('Female');

  // Load patient list
  const fetchPatients = async () => {
    try {
      const res = await fetch('/api/patients');
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
      }
    } catch (err) {
      console.error('Failed to fetch patients', err);
    }
  };

  // Load detailed patient profile
  const fetchPatientProfile = async (id: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/patients/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
      }
    } catch (err) {
      console.error('Failed to fetch profile', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    if (selectedPatientId) {
      fetchPatientProfile(selectedPatientId);
    } else if (patients.length > 0) {
      onSelectPatient(patients[0].patient_id);
    }
  }, [selectedPatientId, patients]);

  const handleCreatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientName.trim()) return;

    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newPatientName,
          age: parseInt(newPatientAge, 10),
          gender: newPatientGender
        })
      });

      if (res.ok) {
        const created = await res.json();
        setIsAddModalOpen(false);
        setNewPatientName('');
        await fetchPatients();
        onSelectPatient(created.patient_id);
      }
    } catch (err) {
      console.error('Failed to create patient', err);
    }
  };

  const filteredPatients = patients.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.patient_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Patient Clinical Profiles</h1>
          <p className="text-xs text-slate-500">Structured EHR entities synchronized with Neo4j Knowledge Graph.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search synthetic patient..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-slate-900 w-52"
            />
          </div>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Patient</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Patient List (4 cols) */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Patient Directory</span>
            <span className="text-xs text-slate-500 font-mono tabular-nums">{patients.length} Registered</span>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {filteredPatients.map(patient => {
              const isSelected = patient.patient_id === selectedPatientId;
              return (
                <button
                  key={patient.patient_id}
                  onClick={() => onSelectPatient(patient.patient_id)}
                  className={`w-full text-left p-4 transition-colors flex items-center justify-between ${
                    isSelected ? 'bg-slate-100 border-l-2 border-slate-900' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-slate-900">{patient.name}</p>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span className="font-mono">{patient.patient_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{patient.age}y</span>
                      <span aria-hidden="true">·</span>
                      <span>{patient.gender}</span>
                    </div>
                  </div>

                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-medium">
                    {patient.record_status}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Full Clinical Chart (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {profile ? (
            <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              
              {/* Patient Banner */}
              <div className="p-6 border-b border-slate-100 bg-linear-to-r from-slate-50 to-white">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <h2 className="text-xl font-bold text-slate-900">{profile.patient.name}</h2>
                      <span className="text-xs font-mono font-medium px-2.5 py-0.5 rounded-md bg-slate-900 text-white">
                        {profile.patient.patient_id}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 flex items-center gap-2">
                      <span>Age: <strong className="text-slate-700 tabular-nums font-mono">{profile.patient.age}</strong></span>
                      <span aria-hidden="true">·</span>
                      <span>Gender: <strong className="text-slate-700">{profile.patient.gender}</strong></span>
                      <span aria-hidden="true">·</span>
                      <span>Source: <code className="font-mono text-slate-600">{profile.patient.source_record_id}</code></span>
                    </div>
                  </div>

                  {/* Actions for this patient */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onNavigateTab('graph')}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Share2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>View in Graph</span>
                    </button>
                    <button
                      onClick={() => onNavigateTab('rag')}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Ask ClinGraph</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Sub-tabs for clinical entities */}
              <div className="px-6 border-b border-slate-100 flex items-center gap-4 overflow-x-auto text-xs font-medium">
                <button
                  onClick={() => setActiveProfileTab('conditions')}
                  className={`py-3.5 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeProfileTab === 'conditions'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5 text-rose-500" />
                  <span>Conditions ({profile.conditions.length})</span>
                </button>

                <button
                  onClick={() => setActiveProfileTab('medications')}
                  className={`py-3.5 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeProfileTab === 'medications'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <Pill className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Medications ({profile.medications.length})</span>
                </button>

                <button
                  onClick={() => setActiveProfileTab('allergies')}
                  className={`py-3.5 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeProfileTab === 'allergies'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                  <span>Allergies ({profile.allergies.length})</span>
                </button>

                <button
                  onClick={() => setActiveProfileTab('observations')}
                  className={`py-3.5 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeProfileTab === 'observations'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5 text-purple-500" />
                  <span>Observations / Labs ({profile.observations.length})</span>
                </button>

                <button
                  onClick={() => setActiveProfileTab('documents')}
                  className={`py-3.5 border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                    activeProfileTab === 'documents'
                      ? 'border-slate-900 text-slate-900 font-semibold'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Documents ({profile.documents.length})</span>
                </button>
              </div>

              {/* Tab Content Display */}
              <div className="p-6">
                
                {/* 1. Conditions */}
                {activeProfileTab === 'conditions' && (
                  <div className="space-y-3">
                    {profile.conditions.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">No conditions documented in patient graph.</p>
                    ) : (
                      profile.conditions.map(c => (
                        <div key={c.condition_id} className="p-4 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{c.name}</span>
                              <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                ICD-10: {c.icd10_code || 'Unspecified'}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-2">
                              <span>Onset: <strong className="text-slate-700">{c.onset_date}</strong></span>
                              <span aria-hidden="true">·</span>
                              <span>Verification: <strong className="text-slate-700">{c.verification_status}</strong></span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2 py-1 rounded bg-rose-50 text-rose-700">
                            {c.clinical_status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 2. Medications */}
                {activeProfileTab === 'medications' && (
                  <div className="space-y-3">
                    {profile.medications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">No active medications documented.</p>
                    ) : (
                      profile.medications.map(m => (
                        <div key={m.medication_id} className="p-4 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{m.name}</span>
                              <span className="text-xs font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                                {m.dosage}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-2">
                              <span>Regimen: <strong className="text-slate-700">{m.frequency}</strong></span>
                              <span aria-hidden="true">·</span>
                              <span>Route: <strong className="text-slate-700">{m.route}</strong></span>
                              <span aria-hidden="true">·</span>
                              <span>Prescriber: <strong className="text-slate-700">{m.prescriber}</strong></span>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2 py-1 rounded bg-emerald-50 text-emerald-700">
                            {m.medication_status}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 3. Allergies */}
                {activeProfileTab === 'allergies' && (
                  <div className="space-y-3">
                    {profile.allergies.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">No allergies on record (NKDA).</p>
                    ) : (
                      profile.allergies.map(a => (
                        <div key={a.allergy_id} className="p-4 rounded-lg border border-amber-200 bg-amber-50/50 flex items-start justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-amber-950">{a.allergen}</span>
                              <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                                {a.severity}
                              </span>
                            </div>
                            <p className="text-xs text-amber-900">
                              <span className="font-semibold">Reaction Manifestation: </span>
                              {a.reaction}
                            </p>
                          </div>
                          <span className="text-xs font-mono text-amber-700 font-medium">
                            {a.category}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 4. Observations */}
                {activeProfileTab === 'observations' && (
                  <div className="space-y-3">
                    {profile.observations.length === 0 ? (
                      <p className="text-xs text-slate-500 py-6 text-center">No laboratory observations on record.</p>
                    ) : (
                      profile.observations.map(o => (
                        <div key={o.observation_id} className="p-4 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900">{o.analyte_name}</span>
                              <span className="text-xs font-mono text-slate-400">LOINC: {o.code}</span>
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-2">
                              <span>Ref Range: <strong className="text-slate-700">{o.reference_range}</strong></span>
                              <span aria-hidden="true">·</span>
                              <span>Date: <strong className="text-slate-700">{o.observation_date.split('T')[0]}</strong></span>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                              {o.value} <span className="text-xs font-normal text-slate-500">{o.unit}</span>
                            </div>
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                              o.interpretation === 'HIGH' || o.interpretation === 'CRITICAL'
                                ? 'bg-rose-50 text-rose-700'
                                : o.interpretation === 'LOW'
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}>
                              {o.interpretation}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* 5. Documents */}
                {activeProfileTab === 'documents' && (
                  <div className="space-y-3">
                    {profile.documents.length === 0 ? (
                      <div className="text-center py-6">
                        <p className="text-xs text-slate-500 mb-2">No documents linked for this patient yet.</p>
                        <button
                          onClick={() => onNavigateTab('documents')}
                          className="px-3 py-1.5 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          Upload Clinical Note
                        </button>
                      </div>
                    ) : (
                      profile.documents.map(d => (
                        <div key={d.document_id} className="p-4 rounded-lg border border-slate-200 bg-white flex items-center justify-between">
                          <div className="space-y-1">
                            <span className="text-sm font-bold text-slate-900">{d.title}</span>
                            <div className="text-xs text-slate-500 flex items-center gap-2">
                              <span className="font-mono">{d.file_name}</span>
                              <span aria-hidden="true">·</span>
                              <span>{d.total_pages} Pages</span>
                              <span aria-hidden="true">·</span>
                              <span>{d.chunks.length} Vector Chunks</span>
                            </div>
                          </div>

                          <button
                            onClick={() => onNavigateTab('documents')}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          >
                            Inspect Chunks
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}

              </div>
            </div>
          ) : (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Select a synthetic patient to inspect clinical graph details.</p>
            </div>
          )}
        </div>

      </div>

      {/* Add Synthetic Patient Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Register Synthetic Patient</h3>
              <button 
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePatient} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Patient Full Name (Synthetic)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. David Martinez"
                  value={newPatientName}
                  onChange={(e) => setNewPatientName(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={newPatientAge}
                    onChange={(e) => setNewPatientAge(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Gender
                  </label>
                  <select
                    value={newPatientGender}
                    onChange={(e) => setNewPatientGender(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900 bg-white"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Non-Binary">Non-Binary</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-md border border-slate-100">
                Notice: ClinGraph AI automatically assigns a stable patient ID (e.g. PT-1004) and binds default diagnostic evaluation nodes in the Neo4j schema.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-xs"
                >
                  Ingest into Graph
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
