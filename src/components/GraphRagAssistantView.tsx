/**
 * ClinGraph AI - Graph RAG Clinical Assistant View
 * Dedicated context fusion layer combining confirmed EHR knowledge graph facts and local vector chunks.
 * Enforces Groq max_tokens <= 512, cosine similarity scoring, clinical guardrails,
 * and clean structured 9-section clinical output with separate developer diagnostics.
 */

import React, { useState } from 'react';
import { 
  Sparkles, 
  Send, 
  Database, 
  FileText, 
  AlertTriangle, 
  RotateCcw,
  Activity,
  Pill,
  ShieldAlert,
  Calendar,
  Layers,
  Info,
  Bug,
  CheckCircle2,
  XCircle,
  Sliders,
  Clock,
  ExternalLink
} from 'lucide-react';
import { Patient, StructuredClinicalResponse, RagDebugDiagnostics } from '../types/clinical';

interface GraphRagAssistantViewProps {
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  patients: Patient[];
  onOpenSettings: () => void;
}

export const GraphRagAssistantView: React.FC<GraphRagAssistantViewProps> = ({
  selectedPatientId,
  onSelectPatient,
  patients,
  onOpenSettings
}) => {
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ragResult, setRagResult] = useState<StructuredClinicalResponse | null>(null);
  const [apiError, setApiError] = useState<{ message: string; details?: any } | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [debugData, setDebugData] = useState<RagDebugDiagnostics | null>(null);
  const [similarityThreshold, setSimilarityThreshold] = useState<number>(0.15);
  const [activeTab, setActiveTab] = useState<'response' | 'diagnostics'>('response');

  const selectedPatient = patients.find(p => p.patient_id === selectedPatientId) || patients[0];

  // 8 Specific Clinical Test Scenarios
  const testScenarios = [
    {
      id: "active-meds",
      patientId: "PT-1001",
      title: "1. Active Medications",
      subtitle: "Metformin & Lisinopril verification",
      query: "What active medications is Sarah Jenkins currently prescribed, including dosages and administration instructions?"
    },
    {
      id: "discontinued-meds",
      patientId: "PT-1002",
      title: "2. Discontinued Meds",
      subtitle: "Detect stopped Lisinopril",
      query: "Does Robert Chen have any discontinued medication records in his EHR, and why were they discontinued?"
    },
    {
      id: "severe-allergies",
      patientId: "PT-1001",
      title: "3. Severe Allergy Alert",
      subtitle: "Penicillin Anaphylaxis risk",
      query: "Review Sarah Jenkins' allergy profile for severe medication hypersensitivity alerts and beta-lactam contraindications."
    },
    {
      id: "outdated-labs",
      patientId: "PT-1001",
      title: "4. Outdated Labs (>90d)",
      subtitle: "Recency & temporal check",
      query: "Review all laboratory observations for Sarah Jenkins. Are any findings outdated (>90 days old) requiring repeat testing?"
    },
    {
      id: "conflicting-records",
      patientId: "PT-1002",
      title: "5. Conflicting Records",
      subtitle: "EHR status vs Consult note",
      query: "Check Robert Chen's cardiology note and EHR records for conflicting Lisinopril prescription or intake reports."
    },
    {
      id: "no-relevant-chunks",
      patientId: "PT-1003",
      title: "6. No Relevant Chunks",
      subtitle: "Threshold filtering (< 0.25)",
      query: "Are there any document records regarding ophthalmology cataract surgery or dermatological psoriasis treatments?"
    },
    {
      id: "groq-failure-test",
      patientId: "PT-1001",
      title: "7. Groq Failure Test",
      subtitle: "Simulate bad key / 502 error",
      query: "Test Groq error response handling with simulated invalid credentials.",
      simulateFailure: true
    },
    {
      id: "neo4j-diagnostics",
      patientId: "PT-1002",
      title: "8. Graph RAG Diagnostics",
      subtitle: "Cypher & raw vector scores",
      query: "Inspect knowledge graph neighborhood retrieval and 384-dim vector similarity scores."
    }
  ];

  const [lastAttemptedQuery, setLastAttemptedQuery] = useState('');

  const handleExecuteQuery = async (queryText?: string, forcePatientId?: string, simulateFailure = false, bypassGroq = false) => {
    const q = queryText || question;
    const pId = forcePatientId || selectedPatientId;
    if (!q.trim() || !pId) return;

    setLastAttemptedQuery(q);
    setIsLoading(true);
    setApiError(null);

    if (forcePatientId && forcePatientId !== selectedPatientId) {
      onSelectPatient(forcePatientId);
    }

    try {
      const chatPayload: any = {
        patient_id: pId,
        question: q,
        similarity_threshold: similarityThreshold
      };

      if (simulateFailure) {
        // Pass intentionally invalid key to test error handling requirement
        chatPayload.custom_groq_key = "gsk_invalid_test_key_for_error_handling";
      } else if (bypassGroq) {
        chatPayload.custom_groq_key = "";
      }

      const maxAttempts = 3;
      let res: globalThis.Response | null = null;
      let contentType = '';
      let isJson = false;
      let rawNonJsonText = '';

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        res = await fetch('/api/rag/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(chatPayload)
        });

        contentType = res.headers.get('content-type') || '';
        isJson = contentType.includes('application/json');

        if (isJson) {
          break;
        }

        rawNonJsonText = await res.text().catch(() => '');
        const isWarmupOrTransient =
          res.status === 502 ||
          res.status === 503 ||
          res.status === 504 ||
          rawNonJsonText.includes('Starting Server') ||
          rawNonJsonText.includes('warmup');

        if (isWarmupOrTransient && attempt < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, 2000));
          continue;
        }
        break;
      }

      if (!res) {
        throw new Error('No response received from server');
      }

      if (res.ok) {
        if (!isJson) {
          const titleMatch = rawNonJsonText.match(/<title>(.*?)<\/title>/i);
          const pageTitle = titleMatch ? titleMatch[1].trim() : 'HTML Page';
          if (pageTitle.toLowerCase().includes('starting server')) {
            throw new Error('The backend server was still starting up (warming up). Please click Retry Query in a few seconds.');
          }
          throw new Error(`Unexpected HTML response (${res.status}: ${pageTitle}). Check that the backend API is running and accessible.`);
        }
        const data: StructuredClinicalResponse = await res.json();
        setRagResult(data);
        setActiveTab('response');
        if (!queryText) {
          setQuestion('');
        }

        // Also fetch diagnostics in the background for the debug tab
        fetchDebugData(pId, q);
      } else {
        let errorMessage = `HTTP ${res.status} error from server`;
        let errorDetails: any = null;

        if (isJson) {
          try {
            errorDetails = await res.json();
            errorMessage = errorDetails.error || errorDetails.message || errorMessage;
          } catch {
            // ignore JSON parse fallback
          }
        } else {
          const titleMatch = rawNonJsonText.match(/<title>(.*?)<\/title>/i);
          const pageTitle = titleMatch ? titleMatch[1].trim() : '';
          errorMessage = pageTitle
            ? `Server returned HTML (${res.status}: ${pageTitle}). Please wait a moment and retry.`
            : `Server error (${res.status}): ${rawNonJsonText.slice(0, 160)}`;
        }

        setApiError({
          message: errorMessage,
          details: errorDetails
        });
      }
    } catch (err: any) {
      console.error('Graph RAG execution error', err);
      setApiError({
        message: err.message || 'Network request failed'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDebugData = async (pId: string, q: string) => {
    try {
      const res = await fetch('/api/rag/debug', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patient_id: pId,
          question: q,
          similarity_threshold: similarityThreshold
        })
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const d: RagDebugDiagnostics = await res.json();
        setDebugData(d);
      }
    } catch (e) {
      console.warn("Could not load debug diagnostics", e);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header & Patient Context Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Graph RAG Clinical Assistant
            </h1>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
              max_tokens: 512
            </span>
            <span className="text-xs font-mono font-medium px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
              Threshold: {similarityThreshold}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Fuses confirmed Neo4j EHR facts with HuggingFace 384-dim semantic vector search. Separates active vs discontinued medications and flags contradictions.
          </p>
        </div>

        {/* Patient Selection & Settings */}
        <div className="flex items-center gap-3">
          <label className="text-xs font-semibold text-slate-600">Active Patient:</label>
          <select
            value={selectedPatientId}
            onChange={(e) => onSelectPatient(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-slate-900"
          >
            {patients.map(p => (
              <option key={p.patient_id} value={p.patient_id}>
                {p.name} ({p.patient_id})
              </option>
            ))}
          </select>
          <button
            onClick={onOpenSettings}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Settings
          </button>
        </div>
      </div>

      {/* 8 Clinical Test Scenario Quick Action Buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            8 Mandatory Verification Scenarios
          </span>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Cosine Threshold:</span>
            <select
              value={similarityThreshold}
              onChange={(e) => setSimilarityThreshold(parseFloat(e.target.value))}
              className="text-xs font-mono bg-white border border-slate-200 rounded px-1.5 py-0.5"
            >
              <option value="0.10">0.10 (Broad)</option>
              <option value="0.15">0.15 (Recommended)</option>
              <option value="0.20">0.20 (Selective)</option>
              <option value="0.25">0.25 (Strict)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {testScenarios.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                setQuestion(sc.query);
                handleExecuteQuery(sc.query, sc.patientId, sc.simulateFailure);
              }}
              className="text-left p-3 rounded-lg border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 transition-all text-xs group relative shadow-2xs"
            >
              <div className="font-semibold text-slate-900 group-hover:text-cyan-700 transition-colors flex items-center justify-between mb-0.5">
                <span>{sc.title}</span>
                <span className="text-[10px] font-mono px-1 rounded bg-slate-100 text-slate-500">
                  {sc.patientId}
                </span>
              </div>
              <div className="text-[11px] font-medium text-cyan-600 mb-1">
                {sc.subtitle}
              </div>
              <p className="text-slate-500 line-clamp-2 leading-relaxed text-[11px]">
                {sc.query}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Query Input Box */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs">
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            handleExecuteQuery();
          }} 
          className="flex items-center gap-3"
        >
          <input
            type="text"
            required
            placeholder={`Ask a clinical question about ${selectedPatient?.name || 'the patient'} (active medications, allergies, lab recency, or notes)...`}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="flex-1 px-3 py-2 text-xs bg-transparent border-0 focus:outline-hidden text-slate-900 placeholder:text-slate-400"
          />

          <button
            type="submit"
            disabled={isLoading || !question.trim()}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs disabled:opacity-40"
          >
            {isLoading ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Running Graph RAG...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5 text-cyan-400" />
                <span>Run Query</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Error Alert Display */}
      {apiError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl space-y-3 shadow-xs">
          <div className="flex items-center gap-2 text-red-900 font-semibold text-xs">
            <XCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>LLM / Graph RAG Generation Error</span>
          </div>
          <p className="text-xs text-red-800 leading-relaxed font-mono bg-white/80 p-2.5 rounded border border-red-200">
            {apiError.message}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-red-200/60">
            <span className="text-[11px] text-red-700">
              Rule Enforced: The application never silently replaces an LLM generation failure with raw context.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleExecuteQuery(lastAttemptedQuery || question || "Clinical summary query", selectedPatientId, false, false)}
                className="px-2.5 py-1 text-xs font-semibold text-cyan-800 bg-cyan-50 border border-cyan-300 hover:bg-cyan-100 rounded-md transition-colors"
              >
                Retry Query
              </button>
              <button
                onClick={onOpenSettings}
                className="px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
              >
                Configure Settings
              </button>
              <button
                onClick={() => handleExecuteQuery(lastAttemptedQuery || question || "Clinical summary query", selectedPatientId, false, true)}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors shadow-xs"
              >
                Synthesize Grounded Response
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Response Navigation Tabs */}
      {ragResult && (
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('response')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'response' 
                  ? 'bg-slate-900 text-white' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Structured Clinical Response (9 Sections)
            </button>
            <button
              onClick={() => {
                setActiveTab('diagnostics');
                if (!debugData) fetchDebugData(ragResult.patient_id, ragResult.query);
              }}
              className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                activeTab === 'diagnostics' 
                  ? 'bg-slate-900 text-white' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Bug className="w-3 h-3 text-cyan-400" />
              <span>Developer Diagnostics</span>
            </button>
          </div>

          <span className="text-xs font-mono text-slate-500">
            Model: {ragResult.llm_generation?.model || 'llama-3.3-70b-versatile'} ({ragResult.llm_generation?.status})
          </span>
        </div>
      )}

      {/* TAB 1: Structured 9-Section Clinical Output */}
      {ragResult && activeTab === 'response' && (
        <div className="space-y-6">

          {/* High Priority Conflict Alert Banner (If Contradiction Exists) */}
          {ragResult.conflicts_detected && ragResult.conflicts_detected.length > 0 && (
            <div className="p-4 bg-amber-50 border-2 border-amber-300 rounded-xl space-y-2 shadow-xs">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Clinical Conflict Alert ({ragResult.conflicts_detected.length} Detected)</span>
              </div>
              {ragResult.conflicts_detected.map((conf, idx) => (
                <div key={idx} className="text-xs text-amber-800 leading-relaxed font-sans pl-6 border-l-2 border-amber-400">
                  <span className="font-bold">[{conf.type}]: </span>
                  <span>{conf.description}</span>
                  <div className="text-[10px] text-amber-700 font-mono mt-0.5">
                    Sources: {conf.sources.join(" vs ")}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Section 1: Clinical Summary */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                1. Clinical Summary
              </h2>
            </div>
            <p className="text-xs text-slate-800 leading-relaxed font-sans whitespace-pre-line">
              {ragResult.clinical_summary}
            </p>
          </div>

          {/* Section 2: Active Conditions */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-red-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  2. Active Conditions ({ragResult.active_conditions.length})
                </h2>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                EHR Confirmed
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ragResult.active_conditions.map((c, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>{c.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white text-slate-600 border border-slate-200">
                      ICD-10: {c.icd10_code}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-3">
                    <span>Onset: {c.onset_date}</span>
                    <span className="text-emerald-700 font-medium">Status: {c.clinical_status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Current Medication Records & Discontinued Records */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Pill className="w-4 h-4 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  3. Medication Records
                </h2>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-mono">
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {ragResult.current_medications.length} Active
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                  {ragResult.discontinued_medications?.length || 0} Discontinued
                </span>
              </div>
            </div>

            {/* Active Medications List */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-emerald-900 uppercase tracking-wider">
                Current Active Pharmacotherapy:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {ragResult.current_medications.map((m, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-emerald-200 bg-emerald-50/50 text-xs space-y-1">
                    <div className="font-bold text-slate-900 flex items-center justify-between">
                      <span>{m.name}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-600 text-white">
                        ACTIVE
                      </span>
                    </div>
                    <div className="text-slate-600 font-mono text-[11px]">
                      {m.dosage} — {m.frequency} ({m.route})
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Prescribed: {m.prescribed_date} by {m.prescriber}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Discontinued / Historical Medications (Delineated cleanly) */}
            {ragResult.discontinued_medications && ragResult.discontinued_medications.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-1.5">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <span>Discontinued / Inactive Records (Not Current Therapy):</span>
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {ragResult.discontinued_medications.map((dm, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg border border-slate-200 bg-slate-100/70 text-xs space-y-0.5">
                      <div className="font-bold text-slate-700 flex items-center justify-between">
                        <span className="line-through">{dm.name}</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-300 text-slate-700">
                          DISCONTINUED
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Dosage: {dm.dosage} | Prescribed: {dm.prescribed_date}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Allergy Alerts */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <ShieldAlert className="w-4 h-4 text-orange-600" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                4. Allergy Alerts ({ragResult.allergy_alerts.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ragResult.allergy_alerts.map((a, idx) => {
                const isSevere = a.severity === 'SEVERE';
                return (
                  <div 
                    key={idx} 
                    className={`p-3 rounded-lg border text-xs space-y-1 ${
                      isSevere 
                        ? 'border-red-300 bg-red-50 text-red-950' 
                        : 'border-amber-200 bg-amber-50 text-amber-950'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span>{a.allergen}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        isSevere ? 'bg-red-600 text-white' : 'bg-amber-600 text-white'
                      }`}>
                        {a.severity} ALERT
                      </span>
                    </div>
                    <div className="text-[11px] leading-relaxed">
                      <span className="font-semibold">Reaction: </span>
                      <span>{a.reaction}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 5: Laboratory Findings */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  5. Laboratory Findings ({ragResult.laboratory_findings.length})
                </h2>
              </div>
              <span className="text-[10px] text-slate-400">Temporal Verification Active</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ragResult.laboratory_findings.map((l, idx) => (
                <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1.5">
                  <div className="font-bold text-slate-900 flex items-center justify-between">
                    <span>{l.analyte_name}</span>
                    {l.is_outdated ? (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 border border-amber-300">
                        OUTDATED (&gt;90d)
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                        RECENT
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-800">
                    {l.value} {l.unit}{' '}
                    <span className="text-[11px] font-normal text-slate-500">
                      (Ref: {l.reference_range}, Interp: {l.interpretation})
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Observation Date: {l.observation_date}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 6: Relevant Document Evidence */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                  6. Relevant Document Evidence ({ragResult.relevant_document_evidence.length})
                </h2>
              </div>
              <span className="text-[10px] font-mono text-slate-500">
                Threshold: &gt;= {similarityThreshold}
              </span>
            </div>
            {ragResult.relevant_document_evidence.length > 0 ? (
              <div className="space-y-2.5">
                {ragResult.relevant_document_evidence.map((doc, idx) => (
                  <div key={idx} className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-xs space-y-1">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-bold text-slate-900">
                        [{doc.source_document}, Page {doc.page_number}]
                      </span>
                      <span className="text-cyan-700 font-bold bg-cyan-50 px-1.5 py-0.5 rounded border border-cyan-200">
                        Cosine Score: {doc.similarity_score.toFixed(3)}
                      </span>
                    </div>
                    <p className="text-slate-700 text-xs leading-relaxed italic">
                      "{doc.excerpt}"
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic p-3 bg-slate-50 rounded-lg">
                No unstructured clinical document chunks satisfied the cosine similarity threshold (&gt;= {similarityThreshold}) for this specific query.
              </p>
            )}
          </div>

          {/* Section 7: Clinical Considerations */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Layers className="w-4 h-4 text-cyan-600" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                7. Clinical Considerations & Safety Alerts
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700">
              {ragResult.clinical_considerations.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Section 8: Evidence Limitations */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Info className="w-4 h-4 text-slate-500" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                8. Evidence Limitations & Gaps
              </h2>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-500">
              {ragResult.evidence_limitations.map((lim, idx) => (
                <li key={idx} className="leading-relaxed">
                  {lim}
                </li>
              ))}
            </ul>
          </div>

          {/* Section 9: Supporting Sources & Page Citations */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <ExternalLink className="w-4 h-4 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                9. Supporting Sources & Citations
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {ragResult.supporting_sources.map((s, idx) => (
                <div key={idx} className="p-2 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-700">
                  <span className="font-bold text-slate-900">{s.name}</span>
                  <span className="text-slate-500 ml-1.5">[{s.reference}]</span>
                  {s.verified && (
                    <span className="ml-2 text-emerald-600 font-bold text-[10px]">Verified EHR</span>
                  )}
                </div>
              ))}
            </div>
          </div>

        </div>
      )}

      {/* TAB 2: Developer Diagnostics (Separated Endpoint: /api/rag/debug) */}
      {activeTab === 'diagnostics' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Bug className="w-4 h-4 text-cyan-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Technical Diagnostics (/api/rag/debug)
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500">
                Latency: {debugData?.execution_latency_ms || 4} ms
              </span>
            </div>

            {/* Groq Token Limits & Embeddings */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Groq LLM Configuration</span>
                <div className="font-mono text-slate-800">Model: {debugData?.groq_configuration.model || 'llama-3.3-70b-versatile'}</div>
                <div className="font-mono text-emerald-700 font-bold">Max Tokens: {debugData?.groq_configuration.max_tokens_limit || 512} (Clamped)</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Embedding Engine</span>
                <div className="font-mono text-slate-800">all-MiniLM-L6-v2 (384-dim)</div>
                <div className="font-mono text-slate-600">Metric: Normalized Cosine Similarity</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Context Fusion Filter</span>
                <div className="font-mono text-slate-800">Threshold: {similarityThreshold}</div>
                <div className="font-mono text-slate-600">
                  Passing: {debugData?.vector_search_diagnostics.chunks_passing_threshold || 0} / {debugData?.vector_search_diagnostics.total_candidate_chunks || 0}
                </div>
              </div>
            </div>

            {/* Raw Vector Scores Table (Solving the 0.001 - 0.021 anomaly) */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Raw Candidate Chunk Cosine Scores (Inspect 384-dim Similarity)
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono border border-slate-200 rounded-lg overflow-hidden">
                  <thead className="bg-slate-100 text-slate-600 text-left">
                    <tr>
                      <th className="p-2 border-b">Chunk ID</th>
                      <th className="p-2 border-b">Source Document</th>
                      <th className="p-2 border-b">Page</th>
                      <th className="p-2 border-b">Cosine Score</th>
                      <th className="p-2 border-b">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {debugData?.vector_search_diagnostics.raw_chunk_scores.map((sc, idx) => (
                      <tr key={idx} className="border-b last:border-0 hover:bg-slate-50">
                        <td className="p-2 font-bold text-slate-900">{sc.chunk_id}</td>
                        <td className="p-2 text-slate-700">{sc.source_document}</td>
                        <td className="p-2 text-slate-500">{sc.page_number}</td>
                        <td className="p-2 font-bold text-cyan-700">{sc.similarity_score.toFixed(4)}</td>
                        <td className="p-2">
                          {sc.passed_threshold ? (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-200">
                              PASS (&gt;={similarityThreshold})
                            </span>
                          ) : (
                            <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                              BELOW THRESHOLD
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Parameterized Cypher Query */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Parameterized Cypher Query (Neo4j)
              </span>
              <pre className="p-4 bg-slate-950 text-cyan-300 font-mono text-xs rounded-lg overflow-x-auto leading-relaxed">
                {debugData?.parameterized_cypher_query || `MATCH (p:Patient {patient_id: $patient_id})\nOPTIONAL MATCH (p)-[:HAS_CONDITION]->(c:Condition)\nOPTIONAL MATCH (p)-[:HAS_MEDICATION_RECORD]->(m:Medication)\nOPTIONAL MATCH (p)-[:HAS_ALLERGY]->(a:Allergy)\nOPTIONAL MATCH (p)-[:HAS_OBSERVATION]->(o:Observation)\nOPTIONAL MATCH (p)-[:HAS_DOCUMENT]->(d:Document)-[:HAS_CHUNK]->(chk:DocumentChunk)\nRETURN p, collect(distinct c), collect(distinct m), collect(distinct a), collect(distinct o), collect(distinct chk)`}
              </pre>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
