FROM nikolaik/python-nodejs:python3.11-nodejs20-alpine

WORKDIR /app

# Copy dependency configuration files
COPY package.json package-lock.json ./
COPY orchestrator-service/package.json orchestrator-service/package-lock.json ./orchestrator-service/
COPY agent-service/requirements.txt ./agent-service/

# Install Node and Python packages
RUN npm install
RUN npm install --prefix orchestrator-service
RUN pip install -r agent-service/requirements.txt

# Copy source code files
COPY orchestrator-service/ ./orchestrator-service/
COPY agent-service/ ./agent-service/
COPY start.sh ./

# Compile TypeScript orchestrator-service code
RUN npm run build --prefix orchestrator-service

# Ensure start script has execution permissions
RUN chmod +x start.sh

# Expose orchestrator public port
EXPOSE 4001

CMD ["./start.sh"]
