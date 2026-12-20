/**
 * ClinGraph AI - Knowledge Graph Explorer (Cytoscape.js)
 * Interactive visual representation of Patient, Condition, Medication, Allergy, Observation, Document, and Chunk nodes.
 */

import React, { useEffect, useRef, useState } from 'react';
import cytoscape, { Core, NodeSingular, EventObject } from 'cytoscape';
import { 
  Share2, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  RotateCcw, 
  Search, 
  Layers, 
  Code,
  Info,
  X,
  Database,
  Copy,
  Download,
  Terminal,
  CheckCircle,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { Patient } from '../types/clinical';

interface KnowledgeGraphExplorerProps {
  selectedPatientId: string;
  onSelectPatient: (patientId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const KnowledgeGraphExplorer: React.FC<KnowledgeGraphExplorerProps> = ({
  selectedPatientId,
  onSelectPatient,
  onNavigateTab
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cyRef = useRef<Core | null>(null);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedNodeData, setSelectedNodeData] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutName, setLayoutName] = useState<'cose' | 'concentric' | 'breadthfirst' | 'circle'>('cose');
  
  // Entity Filter Toggles
  const [filterTypes, setFilterTypes] = useState<Record<string, boolean>>({
    Patient: true,
    Condition: true,
    Medication: true,
    Allergy: true,
    Observation: true,
    Document: true,
    DocumentChunk: true
  });

  const [graphStats, setGraphStats] = useState({ nodes: 0, edges: 0 });
  const [neo4jStatus, setNeo4jStatus] = useState<any>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedFeedback, setSeedFeedback] = useState<string | null>(null);
  const [showCypherModal, setShowCypherModal] = useState(false);
  const [fullCypherScript, setFullCypherScript] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);

  // Fetch Neo4j connection status and Cypher script
  const fetchNeo4jStatus = async () => {
    try {
      const res = await fetch('/api/neo4j/status');
      if (res.ok) {
        const data = await res.json();
        setNeo4jStatus(data);
      }
    } catch (err) {
      console.error('Failed to get Neo4j status', err);
    }
  };

  const fetchCypherScript = async () => {
    try {
      const res = await fetch('/api/neo4j/script');
      if (res.ok) {
        const data = await res.json();
        setFullCypherScript(data.cypher || '');
      }
    } catch (err) {
      console.error('Failed to fetch Cypher script', err);
    }
  };

  const handleSeedNeo4j = async () => {
    setIsSeeding(true);
    setSeedFeedback(null);
    try {
      const res = await fetch('/api/neo4j/seed', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSeedFeedback(data.message);
        await fetchNeo4jStatus();
        if (selectedPatientId) {
          await loadGraph(selectedPatientId);
        }
      }
    } catch (err: any) {
      setSeedFeedback(`Seeding error: ${err.message}`);
    } finally {
      setIsSeeding(false);
      setTimeout(() => setSeedFeedback(null), 6000);
    }
  };

  const handleCopyFullCypher = () => {
    if (!fullCypherScript) {
      fetch('/api/neo4j/script')
        .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : { cypher: '' })
        .then(data => {
          navigator.clipboard.writeText(data.cypher || '');
          setCopiedScript(true);
          setTimeout(() => setCopiedScript(false), 2000);
        })
        .catch(err => console.warn('Could not copy cypher script', err));
    } else {
      navigator.clipboard.writeText(fullCypherScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    }
  };

  const handleDownloadCypherFile = () => {
    const blob = new Blob([fullCypherScript || '// ClinGraph AI Master Seed\n'], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'seed_graph.cypher');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Load patients list and Neo4j status on mount
  useEffect(() => {
    fetch('/api/patients')
      .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) setPatients(data);
      })
      .catch(err => console.error(err));
    fetchNeo4jStatus();
    fetchCypherScript();
  }, []);

  // Fetch and render graph data in Cytoscape
  const loadGraph = async (patientId: string) => {
    if (!containerRef.current) return;

    try {
      const res = await fetch(`/api/graph/${patientId}`);
      if (!res.ok) return;
      const data = await res.json();

      const elements = data.elements;
      setGraphStats({
        nodes: elements.nodes.length,
        edges: elements.edges.length
      });

      if (cyRef.current) {
        cyRef.current.destroy();
      }

      const cy = cytoscape({
        container: containerRef.current,
        elements: [
          ...elements.nodes,
          ...elements.edges
        ],
        style: [
          {
            selector: 'node',
            style: {
              'label': 'data(label)',
              'text-valign': 'center',
              'text-halign': 'center',
              'text-wrap': 'wrap',
              'text-max-width': '120px',
              'font-size': '10px',
              'font-family': 'Plus Jakarta Sans, sans-serif',
              'font-weight': 600,
              'color': '#ffffff',
              'background-color': 'data(color)',
              'width': 'data(size)',
              'height': 'data(size)',
              'border-width': 2,
              'border-color': '#ffffff',
              'border-opacity': 0.8,
              'text-outline-width': 1.5,
              'text-outline-color': '#0f172a',
              'text-outline-opacity': 0.7,
              'transition-property': 'background-color, border-width, width, height',
              'transition-duration': 0.2
            }
          },
          {
            selector: 'node:selected',
            style: {
              'border-width': 4,
              'border-color': '#f59e0b',
              'border-opacity': 1
            }
          },
          {
            selector: 'edge',
            style: {
              'width': 1.5,
              'line-color': '#94a3b8',
              'target-arrow-color': '#94a3b8',
              'target-arrow-shape': 'triangle',
              'curve-style': 'bezier',
              'label': 'data(label)',
              'font-size': '8px',
              'font-family': 'JetBrains Mono, monospace',
              'color': '#64748b',
              'text-rotation': 'autorotate',
              'text-background-color': '#ffffff',
              'text-background-opacity': 0.85,
              'text-background-padding': '2px',
              'arrow-scale': 0.8
            }
          },
          {
            selector: 'edge:selected',
            style: {
              'width': 3,
              'line-color': '#0284c7',
              'target-arrow-color': '#0284c7'
            }
          }
        ],
        layout: {
          name: layoutName,
          animate: true,
          padding: 40
        }
      });

      // Node Click Handler
      cy.on('tap', 'node', (evt: EventObject) => {
        const node: NodeSingular = evt.target;
        setSelectedNodeData(node.data());
      });

      // Background tap clears selection
      cy.on('tap', (evt: EventObject) => {
        if (evt.target === cy) {
          setSelectedNodeData(null);
        }
      });

      cyRef.current = cy;
      applyFilters(cy, filterTypes);
    } catch (err) {
      console.error('Failed to load Cytoscape graph', err);
    }
  };

  useEffect(() => {
    if (selectedPatientId) {
      loadGraph(selectedPatientId);
    }
  }, [selectedPatientId, layoutName]);

  const applyFilters = (cy: Core, filters: Record<string, boolean>) => {
    cy.nodes().forEach(node => {
      const type = node.data('type');
      if (filters[type] === false) {
        node.style('display', 'none');
      } else {
        node.style('display', 'element');
      }
    });
  };

  const toggleFilter = (type: string) => {
    const updated = { ...filterTypes, [type]: !filterTypes[type] };
    setFilterTypes(updated);
    if (cyRef.current) {
      applyFilters(cyRef.current, updated);
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    if (!cyRef.current) return;
    const cy = cyRef.current;

    if (!query.trim()) {
      cy.elements().removeClass('highlighted faded');
      return;
    }

    const matched = cy.nodes().filter(node => {
      const label = node.data('label') || '';
      return label.toLowerCase().includes(query.toLowerCase());
    });

    if (matched.length > 0) {
      cy.elements().removeClass('highlighted').addClass('faded');
      matched.removeClass('faded').addClass('highlighted');
      matched.connectedEdges().removeClass('faded').addClass('highlighted');
      cy.center(matched);
    }
  };

  const generateCypherSnippet = (nodeData: any) => {
    if (!nodeData) return '';
    const type = nodeData.type;
    const props = nodeData.properties || {};

    switch (type) {
      case 'Patient':
        return `// Retrieve patient and complete clinical star graph\nMATCH (p:Patient {patient_id: "${props['Patient ID']}"})\nOPTIONAL MATCH (p)-[r]->(connected)\nRETURN p, r, connected;`;
      case 'Condition':
        return `// Query verified condition status\nMATCH (p:Patient)-[:HAS_CONDITION]->(c:Condition {condition_id: "${props['Condition ID']}"})\nRETURN p.name, c.name, c.icd10_code, c.clinical_status;`;
      case 'Medication':
        return `// Query active prescription and prescriber\nMATCH (p:Patient)-[:HAS_MEDICATION_RECORD]->(m:Medication {medication_id: "${props['Medication ID']}"})\nRETURN m.name, m.dosage, m.frequency, m.medication_status;`;
      case 'Allergy':
        return `// Query contraindication risk profile\nMATCH (p:Patient)-[:HAS_ALLERGY]->(a:Allergy {allergen: "${props['Allergen']}"})\nRETURN a.allergen, a.severity, a.reaction;`;
      case 'Observation':
        return `// Query lab observation analyte values and ranges\nMATCH (p:Patient)-[:HAS_OBSERVATION]->(o:Observation {observation_id: "${props['Observation ID']}"})\nRETURN o.analyte_name, o.value, o.unit, o.interpretation;`;
      case 'DocumentChunk':
        return `// Query chunk vector embedding & mentions\nMATCH (dc:DocumentChunk {chunk_id: "${props['Chunk ID']}"})\nOPTIONAL MATCH (dc)-[:MENTIONS]->(c:Condition)\nOPTIONAL MATCH (dc)-[:REFERENCES]->(m:Medication)\nRETURN dc.source_document, dc.page_number, c.name, m.name;`;
      default:
        return `MATCH (n {id: "${nodeData.id}"}) RETURN n;`;
    }
  };

  return (
    <div className="space-y-4">
      
      {/* Neo4j Live Database & Seeder Strip */}
      <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-800 flex items-center justify-center text-cyan-400 shrink-0">
            <Database className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Neo4j Database Engine</span>
              <span className={`text-[10px] font-mono px-2 py-0.5 rounded font-semibold ${
                neo4jStatus?.connected 
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-cyan-950 text-cyan-400 border border-cyan-800'
              }`}>
                {neo4jStatus?.connected ? `Connected (${neo4jStatus?.uri})` : 'In-Memory Graph Engine Active'}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              {neo4jStatus?.connected
                ? `Live Neo4j instance detected (${neo4jStatus?.live_neo4j_nodes || 0} nodes in DB). Ready for Cypher synchronization.`
                : 'Cytoscape is rendering the full clinical graph (31 nodes, 44 edges). You can seed directly to live Neo4j with 1 click.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleSeedNeo4j}
            disabled={isSeeding}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 rounded-md transition-colors whitespace-nowrap shadow-xs disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
            <span>{isSeeding ? 'Executing Cypher...' : 'Seed Neo4j Database'}</span>
          </button>

          <button
            onClick={() => setShowCypherModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span>View Master Cypher</span>
          </button>

          <button
            onClick={handleCopyFullCypher}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            {copiedScript ? <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
            <span>{copiedScript ? 'Copied Cypher!' : 'Copy Cypher'}</span>
          </button>
        </div>
      </div>

      {/* Seeding Feedback Notice */}
      {seedFeedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{seedFeedback}</span>
          </div>
          <button onClick={() => setSeedFeedback(null)} className="text-emerald-700 hover:text-emerald-900">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Left: Patient Selector & Count */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-0.5">Active Patient Graph</label>
            <select
              value={selectedPatientId}
              onChange={(e) => onSelectPatient(e.target.value)}
              className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-slate-900"
            >
              {patients.map(p => (
                <option key={p.patient_id} value={p.patient_id}>
                  {p.name} ({p.patient_id})
                </option>
              ))}
            </select>
          </div>

          <div className="h-6 w-px bg-slate-200 hidden md:block" />

          {/* Search Node */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search node by name..."
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-1 focus:ring-slate-900 w-44"
            />
          </div>

          {/* Layout Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-0.5">Layout</label>
            <select
              value={layoutName}
              onChange={(e) => setLayoutName(e.target.value as any)}
              className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              <option value="cose">Force Directed (CoSE)</option>
              <option value="concentric">Concentric (Patient Center)</option>
              <option value="breadthfirst">Breadthfirst Tree</option>
              <option value="circle">Circular Topology</option>
            </select>
          </div>
        </div>

        {/* Right: Quick Zoom & Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => cyRef.current?.zoom(cyRef.current.zoom() * 1.25)}
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={() => cyRef.current?.zoom(cyRef.current.zoom() * 0.8)}
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={() => cyRef.current?.fit()}
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            title="Fit to Screen"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => cyRef.current?.reset()}
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            title="Reset View"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            onClick={() => onNavigateTab('rag')}
            className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs ml-2 whitespace-nowrap"
          >
            Query with Groq
          </button>
        </div>

      </div>

      {/* Entity Type Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
        <span className="font-semibold text-slate-500 mr-2 flex items-center gap-1">
          <Layers className="w-3.5 h-3.5" />
          <span>Entity Filters:</span>
        </span>

        {[
          { key: 'Patient', label: 'Patient', color: 'bg-sky-600' },
          { key: 'Condition', label: 'Condition', color: 'bg-red-600' },
          { key: 'Medication', label: 'Medication', color: 'bg-green-600' },
          { key: 'Allergy', label: 'Allergy', color: 'bg-orange-600' },
          { key: 'Observation', label: 'Observation', color: 'bg-purple-600' },
          { key: 'Document', label: 'Document', color: 'bg-slate-600' },
          { key: 'DocumentChunk', label: 'Chunk (384-dim)', color: 'bg-cyan-600' }
        ].map(item => (
          <button
            key={item.key}
            onClick={() => toggleFilter(item.key)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md transition-all ${
              filterTypes[item.key]
                ? 'bg-white border border-slate-300 text-slate-900 shadow-2xs font-medium'
                : 'bg-slate-200/60 text-slate-400 line-through'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
            <span>{item.label}</span>
          </button>
        ))}

        <div className="ml-auto text-xs text-slate-400 font-mono">
          {graphStats.nodes} nodes · {graphStats.edges} edges
        </div>
      </div>

      {/* Cytoscape Canvas & Side-Drawer */}
      <div className="relative bg-slate-900 rounded-xl overflow-hidden border border-slate-800 h-[620px]">
        
        {/* Cytoscape Container */}
        <div ref={containerRef} className="w-full h-full cursor-crosshair" />

        {/* Legend Overlay at bottom left */}
        <div className="absolute bottom-4 left-4 p-3 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-800 text-xs text-slate-300 space-y-1 font-mono pointer-events-none">
          <div className="font-bold text-slate-100 mb-1">Neo4j Relationships</div>
          <div className="text-slate-400">(:Patient)-[:HAS_CONDITION]-&gt;(:Condition)</div>
          <div className="text-slate-400">(:Patient)-[:HAS_MEDICATION_RECORD]-&gt;(:Medication)</div>
          <div className="text-slate-400">(:Patient)-[:HAS_ALLERGY]-&gt;(:Allergy)</div>
          <div className="text-slate-400">(:Patient)-[:HAS_OBSERVATION]-&gt;(:Observation)</div>
          <div className="text-slate-400">(:Document)-[:HAS_CHUNK]-&gt;(:DocumentChunk)</div>
          <div className="text-slate-400">(:DocumentChunk)-[:MENTIONS]-&gt;(:Condition)</div>
        </div>

        {/* Selected Node Details Drawer at right */}
        {selectedNodeData && (
          <div className="absolute top-4 right-4 bottom-4 w-80 md:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 p-5 flex flex-col justify-between overflow-y-auto z-20">
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span 
                    className="w-3.5 h-3.5 rounded-full" 
                    style={{ backgroundColor: selectedNodeData.color }} 
                  />
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-tight">
                      {selectedNodeData.type} Node
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      ID: {selectedNodeData.id}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedNodeData(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-md"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Node Properties Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Entity Properties
                </h4>
                <div className="bg-slate-50 border border-slate-200 rounded-lg divide-y divide-slate-100 text-xs">
                  {Object.entries(selectedNodeData.properties || {}).map(([key, val]) => (
                    <div key={key} className="p-2.5 flex items-start justify-between gap-2">
                      <span className="font-semibold text-slate-600">{key}:</span>
                      <span className="font-mono text-slate-900 text-right break-all">
                        {String(val)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cypher Equivalent */}
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  <Code className="w-3.5 h-3.5" />
                  <span>Cypher Query Representation</span>
                </div>
                <div className="p-3 bg-slate-950 text-cyan-300 font-mono text-xs rounded-lg overflow-x-auto leading-relaxed">
                  <pre>{generateCypherSnippet(selectedNodeData)}</pre>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100">
              <button
                onClick={() => onNavigateTab('rag')}
                className="w-full py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg text-center"
              >
                Query in Graph RAG Assistant
              </button>
            </div>
          </div>
        )}

      </div>

      {/* Complete Cypher Master Script Modal */}
      {showCypherModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-3xl w-full max-h-[85vh] flex flex-col justify-between overflow-hidden">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5 text-slate-800" />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Neo4j Master Cypher Seeding Script</h3>
                  <p className="text-xs text-slate-500">Executable Cypher statements creating constraints, indexes, nodes, and relationships.</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCypherModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-4 font-sans text-xs">
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-slate-700 space-y-1">
                <span className="font-semibold text-slate-900">Quick Execution Guide:</span>
                <ol className="list-decimal pl-4 space-y-1 text-slate-600 font-mono text-[11px]">
                  <li>Start Neo4j: <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">docker-compose up -d neo4j</code> (or run Neo4j Desktop / Aura)</li>
                  <li>Open Neo4j Browser at <code className="bg-slate-200 px-1 py-0.5 rounded text-slate-900">http://localhost:7474</code></li>
                  <li>Copy and paste the Cypher below into the Neo4j query editor and press Execute (Ctrl+Enter)</li>
                </ol>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700">Cypher Statements (neo4j/seed_graph.cypher):</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleCopyFullCypher}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      {copiedScript ? <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedScript ? 'Copied!' : 'Copy Script'}</span>
                    </button>
                    <button
                      onClick={handleDownloadCypherFile}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download .cypher</span>
                    </button>
                  </div>
                </div>

                <pre className="p-4 bg-slate-950 text-cyan-300 font-mono text-xs rounded-lg overflow-x-auto max-h-[380px] leading-relaxed select-all">
                  {fullCypherScript || '// Loading Cypher script...'}
                </pre>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="text-xs text-slate-500 font-mono">
                {fullCypherScript.split(';').filter(s => s.trim().length > 0).length} Total Cypher Statements
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSeedNeo4j}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs"
                >
                  Execute Directly into Neo4j
                </button>
                <button
                  onClick={() => setShowCypherModal(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200 rounded-lg"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
