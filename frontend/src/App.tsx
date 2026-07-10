import { useState, useCallback, useMemo, useEffect } from 'react';
import ReactFlow, { 
  Handle, 
  Position, 
  Background, 
  Controls, 
  useNodesState, 
  useEdgesState, 
  addEdge,
  Connection,
  Edge
} from 'reactflow';
import { 
  Play, 
  HelpCircle, 
  Trash2, 
  Terminal, 
  Code, 
  Cpu, 
  BookOpen,
  Sun,
  Moon
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:4001';

// Custom Input Node Component
function InputNode({ id, data }: any) {
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    data.updateNodeData(id, 'query', e.target.value);
  };

  return (
    <div className="custom-node">
      <div className="custom-node-header input">
        <HelpCircle size={14} />
        <span>Workflow Input</span>
      </div>
      <div className="custom-node-body">
        <label className="node-label">User Query / Prompt</label>
        <input 
          type="text" 
          className="node-input" 
          value={data.query || ''} 
          onChange={onChange}
          placeholder="Enter query..."
        />
      </div>
      <Handle 
        type="source" 
        position={Position.Bottom} 
        isConnectable={true} 
      />
    </div>
  );
}

// Custom RAG Search Node Component
function RagNode({ id, data }: any) {
  return (
    <div className="custom-node">
      <Handle 
        type="target" 
        position={Position.Top} 
        isConnectable={true} 
      />
      <div className="custom-node-header rag">
        <BookOpen size={14} />
        <span>Semantic RAG Search</span>
      </div>
      <div className="custom-node-body">
        <label className="node-label">Knowledge Base Source</label>
        <select 
          className="node-select" 
          value={data.kb || 'spectra_docs'}
          onChange={(e) => data.updateNodeData(id, 'kb', e.target.value)}
        >
          <option value="spectra_docs">SpectraLog Docs</option>
          <option value="system_design">System Design Info</option>
        </select>
      </div>
      <Handle 
        type="source" 
        position={Position.Bottom} 
        isConnectable={true} 
      />
    </div>
  );
}

// Custom Agent Node Component
function AgentNode({ id, data }: any) {
  return (
    <div className="custom-node">
      <Handle 
        type="target" 
        position={Position.Top} 
        isConnectable={true} 
      />
      <div className="custom-node-header agent">
        <Cpu size={14} />
        <span>LLM Agent Node</span>
      </div>
      <div className="custom-node-body">
        <label className="node-label">Agent Role</label>
        <select 
          className="node-select" 
          value={data.role || 'analyst'}
          onChange={(e) => data.updateNodeData(id, 'role', e.target.value)}
        >
          <option value="analyst">Data Analyst</option>
          <option value="coder">Systems Coder</option>
          <option value="assistant">General Assistant</option>
        </select>

        <label className="node-label" style={{ marginTop: '0.3rem' }}>System Prompt</label>
        <textarea 
          className="node-textarea"
          value={data.prompt || ''} 
          onChange={(e) => data.updateNodeData(id, 'prompt', e.target.value)}
          placeholder="System instructions..."
        />
      </div>
      <Handle 
        type="source" 
        position={Position.Bottom} 
        isConnectable={true} 
      />
    </div>
  );
}

// Custom Python Exec Node Component
function PythonNode({ id, data }: any) {
  return (
    <div className="custom-node">
      <Handle 
        type="target" 
        position={Position.Top} 
        isConnectable={true} 
      />
      <div className="custom-node-header python">
        <Code size={14} />
        <span>Python Code Exec</span>
      </div>
      <div className="custom-node-body">
        <label className="node-label">Python Script main()</label>
        <textarea 
          className="node-textarea"
          style={{ height: '90px' }}
          value={data.code || ''} 
          onChange={(e) => data.updateNodeData(id, 'code', e.target.value)}
        />
      </div>
      <Handle 
        type="source" 
        position={Position.Bottom} 
        isConnectable={true} 
      />
    </div>
  );
}

export default function App() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [running, setRunning] = useState(false);
  const [traceLogs, setTraceLogs] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [backendWaking, setBackendWaking] = useState(false);

  useEffect(() => {
    const wakeBackend = async () => {
      const timer = setTimeout(() => {
        setBackendWaking(true);
      }, 1000);

      try {
        await fetch(BACKEND_URL);
      } catch (e) {
        // ignore
      } finally {
        clearTimeout(timer);
        setBackendWaking(false);
      }
    };
    wakeBackend();
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const updateNodeData = useCallback((nodeId: string, key: string, value: any) => {
    setNodes((nds) =>
      nds.map((node) => {
        if (node.id === nodeId) {
          return {
            ...node,
            data: {
              ...node.data,
              [key]: value,
            },
          };
        }
        return node;
      })
    );
  }, [setNodes]);

  // Memoize nodeTypes configuration object
  const nodeTypes = useMemo(() => ({
    workflowInput: InputNode,
    rag: RagNode,
    agent: AgentNode,
    python: PythonNode
  }), []);

  // Setup initial template flow on mount
  useState(() => {
    const initialNodes = [
      {
        id: '1',
        type: 'workflowInput',
        position: { x: 100, y: 50 },
        data: { 
          query: 'Explain how SpectraLog manages memory under high ingestion load.',
          updateNodeData 
        },
      },
      {
        id: '2',
        type: 'rag',
        position: { x: 100, y: 200 },
        data: { 
          kb: 'spectra_docs',
          updateNodeData 
        },
      },
      {
        id: '3',
        type: 'agent',
        position: { x: 100, y: 350 },
        data: { 
          role: 'analyst',
          prompt: 'You are a database systems analyst. Summarize the logs database architecture. Highlight the key optimizations mentioned.',
          updateNodeData 
        },
      },
      {
        id: '4',
        type: 'python',
        position: { x: 100, y: 560 },
        data: { 
          code: 'def main(input_data):\n    print("Executing Python formatter script...")\n    return input_data.upper()',
          updateNodeData 
        },
      }
    ];

    const initialEdges = [
      { id: 'e1-2', source: '1', target: '2' },
      { id: 'e2-3', source: '2', target: '3' },
      { id: 'e3-4', source: '3', target: '4' }
    ];

    setNodes(initialNodes);
    setEdges(initialEdges);
  });

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const addNewNode = (type: string) => {
    const id = `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
    const yPos = nodes.length > 0 ? Math.max(...nodes.map(n => n.position.y)) + 150 : 50;
    
    let defaultData: any = { updateNodeData };
    if (type === 'workflowInput') defaultData.query = '';
    if (type === 'rag') defaultData.kb = 'spectra_docs';
    if (type === 'agent') {
      defaultData.role = 'assistant';
      defaultData.prompt = 'You are a helpful assistant.';
    }
    if (type === 'python') {
      defaultData.code = 'def main(input_data):\n    return input_data';
    }

    setNodes((nds) => [
      ...nds,
      {
        id,
        type,
        position: { x: 100, y: yPos },
        data: defaultData
      }
    ]);
  };

  const clearCanvas = () => {
    setNodes([]);
    setEdges([]);
    setTraceLogs([]);
    setErrorMsg(null);
  };

  const executeWorkflow = async () => {
    setRunning(true);
    setErrorMsg(null);
    setTraceLogs([]);

    const graphPayload = {
      graph: {
        nodes: nodes.map(n => ({ id: n.id, type: n.type, data: n.data })),
        edges: edges.map(e => ({ id: e.id, source: e.source, target: e.target }))
      },
      inputs: {}
    };

    try {
      const response = await fetch(`${BACKEND_URL}/api/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(graphPayload)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Execution failed.');
      }

      setTraceLogs(data.steps);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="app-container">
      {backendWaking && (
        <div style={{
          background: 'rgba(59, 130, 246, 0.1)',
          borderBottom: '1px solid rgba(59, 130, 246, 0.3)',
          padding: '0.6rem 1rem',
          textAlign: 'center',
          fontSize: '0.85rem',
          color: theme === 'light' ? '#1d4ed8' : '#93c5fd',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '0.5rem',
          zIndex: 1000
        }}>
          <span style={{ display: 'inline-block', width: '8px', height: '8px', borderRadius: '50%', background: '#3b82f6', animation: 'pulse 1.5s infinite' }}></span>
          <strong>Server Wakeup:</strong> Waking up the free-tier backend pipeline orchestrator. First action may take up to 60 seconds.
        </div>
      )}
      {/* Header */}
      <header className="header">
        <div className="logo-section">
          <h1>Agentic<span>Flow</span></h1>
          <p>Visual Orchestration for Multi-Agent AI Pipelines</p>
        </div>

        <div style={{ display: 'flex', gap: '0.8rem', alignItems: 'center' }}>
          <button 
            className="theme-toggle-btn" 
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
          
          <button className="btn-primary" onClick={executeWorkflow} disabled={running || nodes.length === 0}>
            <Play size={15} />
            <span>{running ? 'Executing...' : 'Run Workflow'}</span>
          </button>
        </div>
      </header>

      {/* Workspace */}
      <div className="main-layout">
        
        {/* Left Sidebar: Node Library */}
        <aside className="sidebar">
          <div className="welcome-banner">
            <div className="welcome-title">Quick Start Guide</div>
            <p>
              This canvas lets you build visual multi-agent workflows. Link nodes to pass execution context down the DAG path:
            </p>
            <div className="step-indicator">
              <div>📥 <strong>Input</strong>: Starting query statement.</div>
              <div>🔍 <strong>RAG Search</strong>: Fetches semantic reference context.</div>
              <div>🤖 <strong>AI Agent</strong>: Formulates reasoning response.</div>
              <div>🐍 <strong>Python Exec</strong>: Runs formatting code scripts.</div>
            </div>
            <p style={{ marginTop: '0.5rem', opacity: 0.8, fontSize: '0.7rem' }}>
              <em>Click "Run Workflow" to execute topologically!</em>
            </p>
          </div>

          <div>
            <h2>Node Library</h2>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: '1rem', marginTop: '0.2rem' }}>
              Click to add nodes to the canvas workflow
            </p>
            <div className="node-selector-list">
              <button className="node-drag-item input" onClick={() => addNewNode('workflowInput')}>
                <HelpCircle size={15} />
                <span>Workflow Input</span>
              </button>
              <button className="node-drag-item rag" onClick={() => addNewNode('rag')}>
                <BookOpen size={15} />
                <span>RAG Search</span>
              </button>
              <button className="node-drag-item agent" onClick={() => addNewNode('agent')}>
                <Cpu size={15} />
                <span>LLM Agent</span>
              </button>
              <button className="node-drag-item python" onClick={() => addNewNode('python')}>
                <Code size={15} />
                <span>Python Script</span>
              </button>
            </div>
          </div>

          <div style={{ marginTop: 'auto' }}>
            <button className="service-btn" onClick={clearCanvas} style={{ width: '100%', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.05)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.15)', borderRadius: '6px', padding: '0.6rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Trash2 size={15} />
              <span>Clear Canvas</span>
            </button>
          </div>
        </aside>

        {/* Center: Canvas */}
        <main className="canvas-container">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
          >
            <Background color="#1b1e2a" gap={20} />
            <Controls />
          </ReactFlow>
        </main>

        {/* Right Sidebar: Execution Trace / Logs */}
        <aside className="details-panel">
          <h2><Terminal size={15} style={{ verticalAlign: 'middle' }} /> Execution Trace</h2>
          
          {errorMsg && (
            <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)', padding: '0.8rem', borderRadius: '6px', fontSize: '0.8rem', color: '#fca5a5' }}>
              <strong>Execution Error:</strong>
              <div style={{ marginTop: '0.25rem', fontFamily: 'var(--font-mono)' }}>{errorMsg}</div>
            </div>
          )}

          {running && (
            <div style={{ color: 'var(--accent-cyan)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
              Solving DAG topological order and executing agent nodes...
            </div>
          )}

          {!running && traceLogs.length === 0 && !errorMsg && (
            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center', padding: '2rem' }}>
              Configure your workflow nodes, link them together, and click "Run Workflow" to inspect execution trace logs.
            </div>
          )}

          {traceLogs.length > 0 && (
            <div className="trace-log">
              {traceLogs.map((step, idx) => (
                <div key={idx} className="trace-step">
                  <div className={`trace-step-header ${step.status.toLowerCase()}`}>
                    <span>Step {idx + 1}: {step.nodeName} ({step.nodeType})</span>
                    <span>{step.durationMs}ms</span>
                  </div>
                  
                  {step.nodeType === 'rag' && step.output?.documents && (
                    <div className="trace-data">
                      <strong>Retrieved docs:</strong>
                      {step.output.documents.map((d: string, dIdx: number) => (
                        <div key={dIdx} style={{ marginTop: '0.2rem', borderLeft: '2px solid var(--accent-green)', paddingLeft: '0.4rem' }}>{d}</div>
                      ))}
                    </div>
                  )}

                  {step.nodeType === 'agent' && step.output && (
                    <div className="trace-data">
                      {step.output.reasoning_logs?.map((l: any, lIdx: number) => (
                        <div key={lIdx} style={{ marginBottom: '0.4rem' }}>
                          <span style={{ color: 'var(--accent-purple)' }}>[Thought {l.step}]:</span> {l.thought}<br />
                          <span style={{ color: 'var(--accent-cyan)' }}>[Action {l.step}]:</span> {l.action} $\rightarrow$ {l.observation}
                        </div>
                      ))}
                      <div style={{ borderTop: '1px solid var(--panel-border)', paddingTop: '0.4rem', marginTop: '0.4rem', color: '#fff' }}>
                        <strong>Output:</strong> {step.output.output}
                      </div>
                    </div>
                  )}

                  {step.nodeType === 'python' && step.output && (
                    <div className="trace-data">
                      {step.output.logs && (
                        <div style={{ color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: '0.4rem' }}>
                          <strong>Console Logs:</strong><br />
                          {step.output.logs}
                        </div>
                      )}
                      <strong>Return Output:</strong><br />
                      <span style={{ color: '#fbbf24' }}>{step.output.output}</span>
                    </div>
                  )}

                  {step.nodeType === 'workflowInput' && step.output && (
                    <div className="trace-data">
                      <strong>Query:</strong> {step.output.query}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>

      </div>
    </div>
  );
}
