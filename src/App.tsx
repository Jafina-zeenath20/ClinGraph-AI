/**
 * ClinGraph AI - Main Application Component
 * Free & Open-Source Healthcare Graph RAG Platform
 */

import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { DashboardView } from './components/DashboardView';
import { PatientManagementView } from './components/PatientManagementView';
import { DocumentManagementView } from './components/DocumentManagementView';
import { KnowledgeGraphExplorer } from './components/KnowledgeGraphExplorer';
import { GraphRagAssistantView } from './components/GraphRagAssistantView';
import { GoogleSheetsView } from './components/GoogleSheetsView';
import { SettingsModal } from './components/SettingsModal';
import { SystemStats, Patient } from './types/clinical';
import { Network, Database, Cpu, ShieldCheck } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [selectedPatientId, setSelectedPatientId] = useState<string>('PT-1001');
  const [stats, setStats] = useState<SystemStats | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      console.error('Failed to load stats', err);
    }
  };

  const fetchPatients = async () => {
    try {
      const res = await fetch('/api/patients');
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const data = await res.json();
        setPatients(data);
        if (data.length > 0 && !selectedPatientId) {
          setSelectedPatientId(data[0].patient_id);
        }
      }
    } catch (err) {
      console.error('Failed to load patients', err);
    }
  };

  useEffect(() => {
    fetchStats();
    fetchPatients();
  }, []);

  const handleQuickSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sheets/sync', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSyncToast(data.message || 'Synchronized successfully with Google Sheets and Neo4j.');
        await fetchStats();
        await fetchPatients();
        setTimeout(() => setSyncToast(null), 4000);
      }
    } catch (err) {
      console.error('Sync failed', err);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-cyan-500/20 selection:text-cyan-900">
      
      {/* Top Header conforming to 3-Zone Top Bar Contract */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onQuickSync={handleQuickSync}
        isSyncing={isSyncing}
      />

      {/* Sync Toast Notification */}
      {syncToast && (
        <div className="fixed top-20 right-6 z-50 max-w-md bg-slate-900 text-white text-xs px-4 py-3 rounded-lg shadow-xl border border-slate-800 flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{syncToast}</span>
        </div>
      )}

      {/* Main Container Viewport */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {activeTab === 'dashboard' && (
          <DashboardView
            stats={stats}
            onSelectPatient={(id) => setSelectedPatientId(id)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'patients' && (
          <PatientManagementView
            selectedPatientId={selectedPatientId}
            onSelectPatient={(id) => setSelectedPatientId(id)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'documents' && (
          <DocumentManagementView
            selectedPatientId={selectedPatientId}
            onSelectPatient={(id) => setSelectedPatientId(id)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'graph' && (
          <KnowledgeGraphExplorer
            selectedPatientId={selectedPatientId}
            onSelectPatient={(id) => setSelectedPatientId(id)}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'rag' && (
          <GraphRagAssistantView
            selectedPatientId={selectedPatientId}
            onSelectPatient={(id) => setSelectedPatientId(id)}
            patients={patients}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        )}

        {activeTab === 'sheets' && (
          <GoogleSheetsView
            onSyncComplete={() => {
              fetchStats();
              fetchPatients();
            }}
          />
        )}
      </main>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={() => {
          fetchStats();
        }}
      />

      {/* Clinical Disclaimer & Free Architecture Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-900">ClinGraph AI</span>
            <span aria-hidden="true">·</span>
            <span>Completely Free & Open-Source Healthcare Graph RAG MVP</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-400">Neo4j + Groq + sentence-transformers</span>
          </div>

          <div className="text-slate-400 text-center md:text-right">
            <span>Synthetic clinical data only. Investigational decision support — not for autonomous diagnosis.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
