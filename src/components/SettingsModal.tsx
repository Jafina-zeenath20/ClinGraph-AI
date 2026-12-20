/**
 * ClinGraph AI - Settings Modal
 * Configures Groq Cloud API key, model selection, Neo4j Bolt URI, and Google Sheets ID.
 */

import React, { useState, useEffect } from 'react';
import { X, Key, Database, Cpu, ExternalLink, Check, Save } from 'lucide-react';
import { AppSettings } from '../types/clinical';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  onSave
}) => {
  const [apiKey, setApiKey] = useState('');
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [selectedModel, setSelectedModel] = useState('qwen/qwen3.8-27b');
  const [availableModels, setAvailableModels] = useState<string[]>([
    'qwen/qwen3.8-27b',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'mixtral-8x7b-32768',
    'gemma2-9b-it'
  ]);
  const [neo4jUri, setNeo4jUri] = useState('bolt://localhost:7687');
  const [sheetsId, setSheetsId] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetch('/api/settings')
        .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : null)
        .then((data: AppSettings | null) => {
          if (!data) return;
          setApiKeyConfigured(Boolean(data.groqApiKeyConfigured));
          setSelectedModel(data.groqModel || 'qwen/qwen3.8-27b');
          if (Array.isArray(data.availableGroqModels) && data.availableGroqModels.length > 0) {
            setAvailableModels(data.availableGroqModels);
          }
          setNeo4jUri(data.neo4jUri || 'bolt://localhost:7687');
          setSheetsId(data.googleSheetsId || '');
        })
        .catch(err => console.error(err));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: Record<string, string> = {
        groqModel: selectedModel,
        neo4jUri,
        googleSheetsId: sheetsId
      };
      if (apiKey.trim()) {
        payload.groqApiKey = apiKey.trim();
      }
      await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      setIsSaved(true);
      setTimeout(() => {
        setIsSaved(false);
        if (onSave) onSave();
        onClose();
      }, 800);
    } catch (err) {
      console.error('Failed to update settings', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5">
        
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-slate-900" />
            <h2 className="text-base font-bold text-slate-900">ClinGraph AI Engine Settings</h2>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 rounded-md p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          
          {/* Groq Cloud Section */}
          <div className="space-y-3 p-4 rounded-lg bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-cyan-600" />
                <span>Groq Cloud API (Free Tier)</span>
                {apiKeyConfigured && (
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                    Key Active
                  </span>
                )}
              </span>
              <a 
                href="https://console.groq.com/keys" 
                target="_blank" 
                rel="noreferrer"
                className="text-[11px] text-cyan-700 hover:underline flex items-center gap-1"
              >
                <span>Get Free Key</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Groq API Key
              </label>
              <input
                type="password"
                placeholder={apiKeyConfigured ? "Configured on server (enter new key to replace)" : "gsk_..."}
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900 bg-white"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Leave blank to keep the active server key, or use deterministic Graph RAG if no key is configured.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Active Groq Model
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900 bg-white"
              >
                {availableModels.map((modelName) => (
                  <option key={modelName} value={modelName}>
                    {modelName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Neo4j Connection */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-purple-600" />
              <span>Neo4j Bolt URI</span>
            </label>
            <input
              type="text"
              value={neo4jUri}
              onChange={(e) => setNeo4jUri(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            />
          </div>

          {/* Google Sheets ID */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Google Sheets Spreadsheet ID
            </label>
            <input
              type="text"
              value={sheetsId}
              onChange={(e) => setSheetsId(e.target.value)}
              className="w-full px-3 py-1.5 text-xs font-mono border border-slate-200 rounded-md focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
            >
              Close
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-xs"
            >
              {isSaved ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Save className="w-3.5 h-3.5" />}
              <span>{isSaved ? 'Settings Saved!' : 'Save Configuration'}</span>
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
