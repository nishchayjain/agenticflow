import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';
import { GraphSolver, FlowGraph, FlowNode } from './solver.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4001;
const AGENT_SERVICE_URL = process.env.AGENT_SERVICE_URL || 'http://localhost:8000';

app.use(cors());
app.use(express.json());

interface ExecutionStep {
  nodeId: string;
  nodeName: string;
  nodeType: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  input: any;
  output: any;
  durationMs: number;
}

app.post('/api/execute', async (req, res) => {
  const graph: FlowGraph = req.body.graph;
  const initialInputs = req.body.inputs || {};

  if (!graph || !graph.nodes) {
    return res.status(400).json({ error: 'Missing required graph definition.' });
  }

  const solver = new GraphSolver(graph);
  
  if (solver.hasCycle()) {
    return res.status(400).json({ error: 'Infinite loop detected! Workflow graph has cycles.' });
  }

  let executionOrder: FlowNode[];
  try {
    executionOrder = solver.getExecutionOrder();
  } catch (err: any) {
    return res.status(400).json({ error: err.message });
  }

  const steps: ExecutionStep[] = [];
  let context: any = { ...initialInputs };

  for (const node of executionOrder) {
    const step: ExecutionStep = {
      nodeId: node.id,
      nodeName: node.data?.label || node.type,
      nodeType: node.type,
      status: 'RUNNING',
      input: { ...context },
      output: null,
      durationMs: 0
    };

    const startTime = Date.now();

    try {
      if (node.type === 'workflowInput') {
        // Capture user input
        context.query = context.query || node.data?.query || '';
        step.output = { query: context.query };
        step.status = 'COMPLETED';
      } 
      else if (node.type === 'rag') {
        // Query semantic database
        const payload = {
          query: context.query || '',
          kb_name: node.data?.kb || 'default_knowledge'
        };

        const response = await axios.post(`${AGENT_SERVICE_URL}/api/rag`, payload);
        context.ragResults = response.data.results;
        context.ragContextString = response.data.context_string;
        
        step.output = { 
          documents: response.data.results,
          context_string: response.data.context_string 
        };
        step.status = 'COMPLETED';
      } 
      else if (node.type === 'agent') {
        // Trigger LLM Agent Execution
        const payload = {
          role: node.data?.role || 'assistant',
          system_prompt: node.data?.prompt || 'You are a helpful assistant.',
          user_query: context.query || '',
          rag_context: context.ragContextString || ''
        };

        const response = await axios.post(`${AGENT_SERVICE_URL}/api/agent/run`, payload);
        context.lastAgentOutput = response.data.output;
        context.reasoningLogs = response.data.reasoning_logs;

        step.output = {
          thought: response.data.thought,
          output: response.data.output,
          reasoning_logs: response.data.reasoning_logs
        };
        step.status = 'COMPLETED';
      } 
      else if (node.type === 'python') {
        // Run code executor
        const code = node.data?.code || 'def main(input):\n    return input';
        const payload = {
          code,
          input_data: context.lastAgentOutput || context.query || ''
        };

        const response = await axios.post(`${AGENT_SERVICE_URL}/api/exec`, payload);
        context.codeOutput = response.data.output;

        step.output = {
          output: response.data.output,
          logs: response.data.logs
        };
        step.status = 'COMPLETED';
      }

      step.durationMs = Date.now() - startTime;
      steps.push(step);
    } catch (err: any) {
      step.status = 'FAILED';
      step.output = { error: err.response?.data?.detail || err.message };
      step.durationMs = Date.now() - startTime;
      steps.push(step);
      
      // Stop pipeline execution on failure
      return res.status(500).json({
        error: `Execution failed at node: ${step.nodeName}`,
        steps
      });
    }
  }

  res.json({
    status: 'SUCCESS',
    finalContext: context,
    steps
  });
});

app.listen(PORT, () => {
  console.log(`Orchestrator running on http://localhost:${PORT}`);
});
