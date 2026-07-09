import sys
import io
import traceback
from typing import List, Optional
from pydantic import BaseModel
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AgenticFlow Agent Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mock RAG Document Store
KNOWLEDGE_BASE = [
    "SpectraLog is a highly scalable, real-time log ingestion and anomaly detection platform processing 100M+ logs daily.",
    "SpectraLog's backend uses an in-memory queue buffer to batch-write logs into a shared SQLite database, avoiding disk IOPS bottlenecks.",
    "SpectraLog's anomaly detection engine uses a custom TF-IDF and Cosine Similarity log template miner written from scratch in Python.",
    "SpectraLog is hosted for free using a unified Docker backend container on Render and a fast static edge CDN deployment on Vercel.",
    "Directed Acyclic Graphs (DAG) are traversed topologically using Kahn's algorithm or Depth-First Search (DFS) post-order sorting.",
    "AgenticFlow is a visual AI workflow builder that lets developers link LLM agents, RAG vector lookups, and Python code runtimes.",
    "The ReAct prompting framework combines Reasoning (thoughts) and Action (calling search tools, calculators, databases) in steps."
]

class RAGRequest(BaseModel):
  query: str
  kb_name: str

class AgentRequest(BaseModel):
  role: str
  system_prompt: str
  user_query: str
  rag_context: Optional[str] = ""

class ExecRequest(BaseModel):
  code: str
  input_data: str

def search_documents(query: str, top_k: int = 2) -> List[str]:
    # Custom Jaccard Word Similarity search (no heavy dependencies)
    query_words = set(re_tokenize(query.lower()))
    matches = []
    
    for doc in KNOWLEDGE_BASE:
        doc_words = set(re_tokenize(doc.lower()))
        intersection = query_words.intersection(doc_words)
        union = query_words.union(doc_words)
        score = len(intersection) / len(union) if union else 0.0
        matches.append((doc, score))
        
    # Sort matches by Jaccard score descending
    matches.sort(key=lambda x: x[1], reverse=True)
    return [doc for doc, score in matches[:top_k] if score > 0.05]

def re_tokenize(text: str) -> List[str]:
    import re
    return re.findall(r'[a-zA-Z0-9]+', text)

@app.post("/api/rag")
def query_rag(req: RAGRequest):
    results = search_documents(req.query)
    context_string = "\n".join([f"- {doc}" for doc in results])
    return {
        "results": results,
        "context_string": context_string
    }

@app.post("/api/agent/run")
def run_agent(req: AgentRequest):
    # Simulates an iterative ReAct reasoning loop (Thought -> Action -> Observation -> Final Answer)
    reasoning_logs = []
    thought = ""
    output = ""

    # Mock reasoning step 1
    thought_1 = f"The user query is: '{req.user_query}'. I need to evaluate the prompt role: '{req.role}' and system instructions."
    reasoning_logs.append({
        "step": 1,
        "thought": thought_1,
        "action": "Analyze context",
        "observation": "System instructions verified. RAG context check required."
    })

    # Mock reasoning step 2
    if req.rag_context:
        thought_2 = f"I have found relevant RAG knowledge base context:\n{req.rag_context}\nI will synthesize this information to formulate an accurate answer."
        action_2 = "Query internal knowledge"
        observation_2 = f"Extracted key details matching: '{req.user_query}'"
    else:
        thought_2 = "No custom RAG context provided. Proceeding with base general instructions."
        action_2 = "Generate response directly"
        observation_2 = "Formulating response from agent system instructions."

    reasoning_logs.append({
        "step": 2,
        "thought": thought_2,
        "action": action_2,
        "observation": observation_2
    })

    # Formulate final response
    if req.role == "analyst":
        prefix = "[Data Analyst Agent Response]\n"
    elif req.role == "coder":
        prefix = "[Systems Coder Agent Response]\n"
    else:
        prefix = "[Assistant Response]\n"

    if req.rag_context:
        output = f"{prefix}Based on the retrieved diagnostics data: {req.rag_context}. Synthesizing this: the system is operating successfully."
    else:
        output = f"{prefix}Processing: '{req.user_query}'. Evaluated via instructions: '{req.system_prompt}'."

    return {
        "thought": f"Synthesized reasoning traces. Formulated '{req.role}' level response.",
        "output": output,
        "reasoning_logs": reasoning_logs
    }

@app.post("/api/exec")
def exec_code(req: ExecRequest):
    # Capture standard output logs
    old_stdout = sys.stdout
    redirected_output = io.StringIO()
    sys.stdout = redirected_output
    
    local_vars = {}
    error = None
    
    try:
        # Execute the Python code string
        exec(req.code, {}, local_vars)
        if "main" in local_vars:
            result = local_vars["main"](req.input_data)
        else:
            result = "Error: Python code must define a 'main(input_data)' function as the entrypoint."
    except Exception as e:
        result = None
        error = traceback.format_exc()
    finally:
        sys.stdout = old_stdout
        
    logs = redirected_output.getvalue()
    
    if error:
        return {
            "output": f"Execution failed:\n{error}",
            "logs": logs
        }
        
    return {
        "output": str(result),
        "logs": logs
    }
