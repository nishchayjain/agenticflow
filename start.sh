#!/bin/sh

# Start Python agent service in the background
cd /app/agent-service
python3 -m uvicorn main:app --host 127.0.0.1 --port 8000 &

# Start Node.js orchestrator-service in the foreground
cd /app/orchestrator-service
node dist/index.js
