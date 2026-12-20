/**
 * ClinGraph AI - Clinical Overview Dashboard
 * Displays telemetry metrics, Neo4j schema blueprint, synthetic case scenarios, and free-tier infrastructure state.
 */

import React from 'react';
import { 
  Users, 
  Activity, 
  Pill, 
  FileText, 
  Share2, 
  Cpu, 
  ArrowRight,
  Database,
  ShieldCheck,
  Zap,
  Sparkles
} from 'lucide-react';
import { SystemStats } from '../types/clinical';

interface DashboardViewProps {
  stats: SystemStats | null;
  onSelectPatient: (patientId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  onSelectPatient,
  onNavigateTab
}) => {
  const metricCards = [
    {
      title: 'Synthetic Patients',
      value: stats?.patients_count ?? 3,
      unit: 'EHR records',
      icon: Users,
      color: 'text-sky-600',
      bg: 'bg-sky-50'
    },
    {
      title: 'Medical Conditions',
      value: stats?.conditions_count ?? 5,
      unit: 'ICD-10 mapped',
      icon: Activity,
      color: 'text-rose-600',
      bg: 'bg-rose-50'
    },
    {
      title: 'Medication Records',
      value: stats?.medications_count ?? 6,
      unit: 'active Rx',
      icon: Pill,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50'
    },
    {
      title: 'Medical Documents',
      value: stats?.documents_count ?? 3,
      unit: `${stats?.document_chunks_count ?? 8} chunks`,
      icon: FileText,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50'
    },
    {
      title: 'Knowledge Graph Entities',
      value: stats?.total_graph_entities ?? 29,
      unit: 'Neo4j nodes',
      icon: Database,
      color: 'text-purple-600',
      bg: 'bg-purple-50'
    },
    {
      title: 'Clinical Relationships',
      value: stats?.total_graph_relationships ?? 34,
      unit: 'directed edges',
      icon: Share2,
      color: 'text-amber-600',
      bg: 'bg-amber-50'
    }
  ];

  const sampleCases = [
    {
      id: 'PT-1001',
      name: 'Sarah Jenkins',
      demographics: '58y · Female',
      diagnosis: 'Type 2 Diabetes Mellitus & Essential Hypertension',
      medications: 'Metformin 500mg BID, Lisinopril 10mg QD',
      criticalAlert: 'Severe Penicillin G Allergy (Anaphylaxis)',
      labObservation: 'HbA1c 7.8% (Elevated) · Serum Creatinine 1.1 mg/dL',
      document: 'Discharge_Summary_PT1001.pdf'
    },
    {
      id: 'PT-1002',
      name: 'Robert Chen',
      demographics: '64y · Male',
      diagnosis: 'Paroxysmal Atrial Fibrillation & Coronary Artery Disease',
      medications: 'Apixaban (Eliquis) 5mg BID, Atorvastatin 40mg QD',
      criticalAlert: 'Sulfa Drugs Allergy (Cutaneous rash)',
      labObservation: 'NT-proBNP 420 pg/mL (Elevated cardiac stress)',
      document: 'Cardiology_Consult_PT1002.pdf'
    },
    {
      id: 'PT-1003',
      name: 'Elena Rostova',
      demographics: '42y · Female',
      diagnosis: 'Moderate Persistent Asthma (Aspirin-Exacerbated)',
      medications: 'Fluticasone/Salmeterol 250/50 mcg, Albuterol HFA PRN',
      criticalAlert: 'Aspirin & NSAID Allergy (Acute Bronchospasm)',
      labObservation: 'FEV1 / FVC Ratio 68% (Airflow obstruction)',
      document: 'Pulmonology_Spiro_PT1003.pdf'
    }
  ];

  return (
    <div className="space-y-8">
      
      {/* Hero Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Healthcare Graph RAG Platform
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Synthesizing structured electronic health records from Neo4j with unstructured clinical notes via local HuggingFace embeddings and Groq Cloud orchestration. 100% free and open-source architecture.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => onNavigateTab('rag')}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Launch Graph RAG</span>
            </button>
            <button
              onClick={() => onNavigateTab('graph')}
              className="flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Share2 className="w-4 h-4 text-slate-500" />
              <span>Explore Knowledge Graph</span>
            </button>
          </div>
        </div>

        {/* System Architecture Specifications */}
        <div className="mt-6 pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
              <Database className="w-4 h-4 text-slate-700" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Neo4j Community Edition</p>
              <p className="text-slate-500">Native Graph Relationships & Vector Index</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4 text-slate-700" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Local HuggingFace Embeddings</p>
              <p className="text-slate-500">all-MiniLM-L6-v2 (384-dim, 0 API cost)</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-slate-700" />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Groq Cloud (Free Tier)</p>
              <p className="text-slate-500">llama-3.3-70b-versatile LPU Inference</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Metric Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div 
              key={idx}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.title}</span>
                <div className={`p-1.5 rounded-md ${card.bg}`}>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {card.value}
                </span>
                <p className="text-xs text-slate-400 mt-0.5">{card.unit}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Synthetic Patient Case Scenarios */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Synthetic Clinical Cohort</h2>
            <p className="text-xs text-slate-500">Fully anonymized synthetic patient graphs with multi-condition clinical complexity.</p>
          </div>
          <button
            onClick={() => onNavigateTab('patients')}
            className="text-xs font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1"
          >
            <span>View All Patients</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sampleCases.map((patient) => (
            <div
              key={patient.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between hover:border-slate-300 transition-all"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{patient.name}</h3>
                    <p className="text-xs text-slate-500 font-mono">{patient.id} · {patient.demographics}</p>
                  </div>
                  <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    Active EHR
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium">Condition: </span>
                    <span className="text-slate-800 font-medium">{patient.diagnosis}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Medication: </span>
                    <span className="text-slate-700">{patient.medications}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-medium">Observation: </span>
                    <span className="text-slate-700">{patient.labObservation}</span>
                  </div>
                </div>

                {/* Critical Alert Box */}
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold">Allergy Guardrail: </span>
                    <span>{patient.criticalAlert}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-slate-400 font-mono truncate max-w-[150px]">
                  {patient.document}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      onSelectPatient(patient.id);
                      onNavigateTab('graph');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                  >
                    Graph
                  </button>
                  <button
                    onClick={() => {
                      onSelectPatient(patient.id);
                      onNavigateTab('rag');
                    }}
                    className="px-2.5 py-1 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded transition-colors"
                  >
                    Query
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Neo4j Graph Schema Specification Section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-2">
          Knowledge Graph Schema & Relationship Topology
        </h2>
        <p className="text-xs text-slate-600 mb-6 max-w-3xl">
          ClinGraph AI enforces strict relational boundaries in Neo4j. Entities are preserved with stable IDs, and LLM extractions from document chunks are linked as non-verified references until validated by clinical review.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-sky-700">Patient Centric EHR</span>
            <p className="text-slate-600">
              Root node <code className="font-mono text-slate-800">:Patient</code> with stable <code className="font-mono">patient_id</code>, demographics, and temporal status.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-rose-700">Diagnosis & Medication</span>
            <p className="text-slate-600">
              <code className="font-mono">[:HAS_CONDITION]</code> to ICD-10 coded nodes, and <code className="font-mono">[:HAS_MEDICATION_RECORD]</code> with dosages and frequencies.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-purple-700">Safety & Observations</span>
            <p className="text-slate-600">
              <code className="font-mono">[:HAS_ALLERGY]</code> with severity levels, and <code className="font-mono">[:HAS_OBSERVATION]</code> with analyte values, units, and ranges.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
            <span className="font-bold text-emerald-700">Vector Chunk Links</span>
            <p className="text-slate-600">
              <code className="font-mono">[:HAS_CHUNK]</code> with 384-dim local embeddings, connecting to entities via <code className="font-mono">[:MENTIONS]</code> and <code className="font-mono">[:REFERENCES]</code>.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};
