/**
 * ClinGraph AI - Google Sheets Integration View
 * Setup instructions, Spreadsheet ID configuration, schema mapping, manual sync, and audit log.
 */

import React, { useState } from 'react';
import { 
  FileSpreadsheet, 
  RefreshCw, 
  CheckCircle2, 
  Copy, 
  Download, 
  ExternalLink,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { SheetSyncResult } from '../types/clinical';

interface GoogleSheetsViewProps {
  onSyncComplete?: () => void;
}

export const GoogleSheetsView: React.FC<GoogleSheetsViewProps> = ({ onSyncComplete }) => {
  const [spreadsheetId, setSpreadsheetId] = useState('1A2B3C4D5E6F7G8H9I0-CLINICAL-SYNTH-EHR');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<SheetSyncResult | null>(null);
  const [copied, setCopied] = useState(false);

  const sampleCsvContent = `Patient ID,Patient Name,Age,Gender,Recorded Conditions,Medications,Allergies,Observations
PT-1001,Sarah Jenkins,58,Female,Type 2 Diabetes Mellitus;Essential Hypertension,Metformin 500mg BID;Lisinopril 10mg QD,Penicillin G (Severe Anaphylaxis),HbA1c 7.8% (HIGH);Serum Creatinine 1.1 mg/dL
PT-1002,Robert Chen,64,Male,Atrial Fibrillation;Coronary Artery Disease,Apixaban 5mg BID;Atorvastatin 40mg QD,Sulfa drugs (Moderate Rash),NT-proBNP 420 pg/mL (HIGH)
PT-1003,Elena Rostova,42,Female,Moderate Persistent Asthma,Fluticasone/Salmeterol 250/50 mcg BID;Albuterol HFA PRN,Aspirin NSAIDs (Severe Bronchospasm),FEV1/FVC 68% (LOW)`;

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sheets/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spreadsheet_id: spreadsheetId })
      });

      if (res.ok) {
        const data = await res.json();
        setSyncResult(data);
        if (onSyncComplete) onSyncComplete();
      }
    } catch (err) {
      console.error('Failed to sync Google Sheets', err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCopySample = () => {
    navigator.clipboard.writeText(sampleCsvContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadCsv = () => {
    const blob = new Blob([sampleCsvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'ClinGraph_Synthetic_Patients_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">Google Sheets Integration</h1>
          <p className="text-xs text-slate-500">
            Bi-directional synchronization of patient records, conditions, medications, allergies, and observations.
          </p>
        </div>

        <button
          onClick={handleManualSync}
          disabled={isSyncing}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shadow-xs disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-cyan-400' : 'text-cyan-400'}`} />
          <span>{isSyncing ? 'Synchronizing with Neo4j...' : 'Synchronize Now'}</span>
        </button>
      </div>

      {/* Sync Configuration & Instructions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left: Configuration Box (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Spreadsheet Configuration</h2>
          
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Google Sheets Spreadsheet ID
            </label>
            <input
              type="text"
              value={spreadsheetId}
              onChange={(e) => setSpreadsheetId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
              placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Found in the Google Sheets URL between <code className="font-mono">/d/</code> and <code className="font-mono">/edit</code>.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-2">
            <span className="font-semibold text-slate-800">Connection Requirements:</span>
            <ol className="list-decimal pl-4 space-y-1 text-slate-600">
              <li>Enable the <strong>Google Sheets API v4</strong> in Google Cloud Console.</li>
              <li>Create a Service Account or use OAuth credentials.</li>
              <li>Share the Google Sheet with Viewer/Editor permissions to the Service Account email.</li>
              <li>Ensure column headers match the ClinGraph schema below.</li>
            </ol>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <button
              onClick={handleCopySample}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>{copied ? 'Copied to Clipboard!' : 'Copy Sample CSV'}</span>
            </button>
            <button
              onClick={handleDownloadCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Download Template</span>
            </button>
          </div>
        </div>

        {/* Right: Schema Column Mapping (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Schema Column Mapping</h2>
          <p className="text-xs text-slate-500">
            Stable patient IDs are enforced to eliminate duplicate graph nodes. Row numbers are never used as identifiers.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Column Header</th>
                  <th className="py-2.5 px-3">Target Neo4j Entity</th>
                  <th className="py-2.5 px-3">Relationship</th>
                  <th className="py-2.5 px-3">Format / Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Patient ID</td>
                  <td className="py-2 px-3 text-sky-700">:Patient (unique)</td>
                  <td className="py-2 px-3 text-slate-400">Node Root</td>
                  <td className="py-2 px-3 text-slate-600">PT-1001</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Patient Name</td>
                  <td className="py-2 px-3 text-sky-700">:Patient.name</td>
                  <td className="py-2 px-3 text-slate-400">Property</td>
                  <td className="py-2 px-3 text-slate-600">Sarah Jenkins</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Recorded Conditions</td>
                  <td className="py-2 px-3 text-rose-700">:Condition</td>
                  <td className="py-2 px-3 text-slate-600">[:HAS_CONDITION]</td>
                  <td className="py-2 px-3 text-slate-600">T2D; Hypertension</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Medications</td>
                  <td className="py-2 px-3 text-emerald-700">:Medication</td>
                  <td className="py-2 px-3 text-slate-600">[:HAS_MEDICATION_RECORD]</td>
                  <td className="py-2 px-3 text-slate-600">Metformin 500mg BID</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Allergies</td>
                  <td className="py-2 px-3 text-amber-700">:Allergy</td>
                  <td className="py-2 px-3 text-slate-600">[:HAS_ALLERGY]</td>
                  <td className="py-2 px-3 text-slate-600">Penicillin G (Severe)</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-bold text-slate-900">Observations</td>
                  <td className="py-2 px-3 text-purple-700">:Observation</td>
                  <td className="py-2 px-3 text-slate-600">[:HAS_OBSERVATION]</td>
                  <td className="py-2 px-3 text-slate-600">HbA1c 7.8% (HIGH)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Sync Result & Audit Log */}
      {syncResult && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Synchronization Audit Log</h2>
            </div>
            <span className="text-xs font-mono text-slate-400">
              Timestamp: {new Date(syncResult.timestamp).toLocaleString()}
            </span>
          </div>

          <p className="text-xs text-slate-700 bg-emerald-50 border border-emerald-200 p-3 rounded-lg font-medium">
            {syncResult.message}
          </p>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Detected Entity Changes & Neo4j Graph Merges
            </h3>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg bg-slate-50 text-xs">
              {syncResult.changes_detected.map((change, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="font-mono font-bold text-slate-900">{change.patient_id}</span>
                    <p className="text-slate-600">{change.details}</p>
                  </div>
                  <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                    {change.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
