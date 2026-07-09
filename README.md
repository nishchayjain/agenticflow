# AgenticFlow

AgenticFlow is a visual multi-agent AI pipeline orchestrator. It is built as a monorepo containing a React Flow canvas builder, a Node.js topological graph execution service, and a Python runtime managing agent reasonings and code executions.

The goal of this project was to design a functional workspace demonstrating:
1. **DAG Graph Solver**: Cycle detection (DFS) and topological ordering (Kahn's algorithm) to guarantee sequential context propagation.
2. **Interactive Node Canvas**: Drag-and-drop workflow configuration using custom React Flow nodes.
3. **Agent Runtime**: Simulated ReAct reasoning loops, a lightweight Jaccard similarity vector search, and a Python sandbox script runner.

---

## Technical Architecture

* **React Frontend (React Flow)**: Interactive canvas linking nodes:
  * **Input Node**: Workflow entry query.
  * **RAG Node**: Queries database context tags.
  * **Agent Node**: Sets role-play configurations and prompt templates.
  * **Python Exec Node**: Runs custom code processing final results.
* **Orchestrator Backend (Node.js & TS)**: Solves node dependencies, validates that connections contain zero cycles, and routes execution steps down the solved graph sequence.
* **Agent Runtime (Python FastAPI)**: Simulates multi-step agent thought processes and executes scripts safely, redirecting stdout to capture logs.

---

## How to Run

### 1. Install dependencies

```bash
npm install
npm run install:all
```

Set up the Python virtual environment:

```bash
cd agent-service
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..
```

### 2. Start Services

Start all three components concurrently:

```bash
npm run dev
```

* Frontend: `http://localhost:3001`
* Orchestrator Backend: `http://localhost:4001`
* Agent Runtime: `http://localhost:8000`

---

## Sample Flow to Test

Once the dashboard is open, a default template is pre-configured on the canvas:
1. **Input Node**: Configures a query about "SpectraLog".
2. **RAG Node**: Looks up context matching the keyword.
3. **Agent Node**: System Prompt summarizes the architecture and database tricks.
4. **Python Node**: A formatter that takes the agent output text, converts it to uppercase, and prints execution statements.

Click **Run Workflow** on the header. The execution trace sidebar on the right will display each step's latency, retrieved documents, internal agent thought trace logs, and Python print console outputs in real-time.
