# Proactive Incident Detection - Demo Instructions

This guide explains how to run the complete integrated system with Stream Aggregator → Reasoner → Workflow pipeline, including both RULE mode (deterministic) and LLM mode (OpenAI agentic) configurations.

## 🏗️ System Architecture

```
Event Simulator → Stream Aggregator → Reasoner → Workflow Stub
     (WS)           (Features)      (Decision)    (Processing)
                                        ↓
                                   Frontend Dashboard
```

## 🚀 Quick Start (RULE Mode - Default)

### 1. Start All Services

Open 4 terminal windows and run each service:

**Terminal 1 - Event Simulator:**

```bash
cd backend/event-simulator
npm install
npm run dev
# Runs on http://localhost:3001
```

**Terminal 2 - Stream Aggregator:**

```bash
cd backend/stream-aggregator
npm install
npm run dev
# Runs on http://localhost:3002
```

**Terminal 3 - Reasoner (RULE Mode):**

```bash
cd backend/reasoner
pip install -r requirements.txt
python -m src.main
# Runs on http://localhost:5000
```

**Terminal 4 - Workflow Stub:**

```bash
cd backend/workflow-stub
npm install
npm run dev
# Runs on http://localhost:3003
```

**Terminal 5 - Frontend:**

```bash
npm install
npm run dev
# Runs on http://localhost:3000
```

### 2. Verify Services

Check that all services are running:

```bash
# Event Simulator
curl http://localhost:3001/health

# Stream Aggregator
curl http://localhost:3002/health

# Reasoner
curl http://localhost:5000/health

# Workflow Stub
curl http://localhost:3003/health
```

### 3. Run Demo

1. Open http://localhost:3000 in your browser
2. Click "Go to Live Demo"
3. Click "🚀 Simulate Anomaly Spike"
4. Watch the real-time flow:
   - **Anomaly Chart**: Shows transaction spikes
   - **AI Reasoner Decision**: Displays rule-based decisions
   - **Workflow Incidents**: Shows processed incidents
   - **WhatsApp Notifications**: Mock customer notifications

## 🤖 LLM Mode (OpenAI Integration)

### 1. Configure OpenAI

Create `backend/reasoner/.env`:

```bash
# Enable OpenAI integration
MOCK_MODE=false
OPENAI_API_KEY=your_openai_api_key_here

# Cost-safe limits for demos
OPENAI_MODEL=gpt-3.5-turbo
GENAI_MAX_TOKENS=80
GENAI_TIMEOUT_MS=3000
GENAI_RETRY_COUNT=0
GENAI_CACHE_TTL_SEC=3600
```

### 2. Restart Reasoner

```bash
cd backend/reasoner
python -m src.main
```

### 3. Run Demo

The same demo flow now uses OpenAI for decision-making:

- **Rule-based decisions** are enriched with AI insights
- **Tool calls** may be included for agentic actions
- **Caching** prevents redundant API calls

## 🔧 Environment Configuration

### Stream Aggregator (.env)

```bash
# Service URLs
WS_URL=ws://localhost:3001/ws
REASONER_URL=http://localhost:5000/reason
WORKFLOW_URL=http://localhost:3003/incidents
ML_URL=http://localhost:8000/score

# Timeouts
SHORT_TIMEOUT_MS=2000

# Window config
WINDOW_MS=10000
STEP_MS=5000

# Thresholds
ANOMALY_SCORE_THRESHOLD=0.85
FALLBACK_FAILURE_RATE=0.5

# Port
PORT=3002
```

### Reasoner (.env)

```bash
# OpenAI Configuration
MOCK_MODE=true                # Set to false for real OpenAI calls
OPENAI_API_KEY=               # Your OpenAI API key
OPENAI_MODEL=gpt-3.5-turbo
GENAI_MAX_TOKENS=80
GENAI_TIMEOUT_MS=3000
GENAI_RETRY_COUNT=0
GENAI_CACHE_TTL_SEC=3600

# Storage
STORE_FILE=./data/decisions.json

# Port
PORT=5000
```

## 📊 Monitoring & Debugging

### Check Service Status

```bash
# Stream Aggregator status
curl http://localhost:3002/status

# Reasoner decisions
curl http://localhost:5000/decisions

# Workflow incidents
curl http://localhost:3003/incidents

# Decision forwarder fallback
curl http://localhost:3002/decisions/fallback
```

### View Logs

Each service logs important events:

- **Event Simulator**: WebSocket connections, anomaly mode changes
- **Stream Aggregator**: Feature computation, decision forwarding
- **Reasoner**: Rule-based decisions, GenAI enrichment
- **Workflow Stub**: Incident processing

## 🧪 Testing

### Run Unit Tests

```bash
# Event Simulator
cd backend/event-simulator
npm test

# Stream Aggregator
cd backend/stream-aggregator
npm test

# Reasoner
cd backend/reasoner
python -m pytest tests/
```

### Integration Test

```bash
# Test the complete pipeline
cd backend/reasoner
python test_service.py
```

## 🎯 Demo Scenarios

### Scenario 1: Normal Operations

1. Start all services
2. Observe normal transaction flow
3. No anomalies detected → no incidents

### Scenario 2: Anomaly Detection (RULE Mode)

1. Start simulation
2. Watch failure rate spike
3. See rule-based escalation decisions
4. Observe workflow processing

### Scenario 3: LLM Enhancement

1. Configure OpenAI API key
2. Set MOCK_MODE=false
3. Trigger anomalies
4. See AI-enriched decisions with tool calls

### Scenario 4: Service Failure

1. Stop Reasoner service
2. Trigger anomalies
3. See fallback storage in Stream Aggregator
4. Restart Reasoner → decisions resume

## 🔒 Safety Features

### Cost Control (OpenAI)

- **Token Limits**: Max 80 tokens per request
- **Timeout**: 3 second timeout
- **No Retries**: Prevents multiple calls
- **Caching**: 1 hour cache TTL
- **Mock Mode**: Safe demo mode by default

### Fallback Handling

- **Local Storage**: Incidents stored when services unavailable
- **Idempotency**: Prevents duplicate processing
- **Error Recovery**: Graceful degradation

## 🚨 Troubleshooting

### Common Issues

**Services won't start:**

- Check port conflicts (3001, 3002, 3003, 5000)
- Verify Node.js and Python versions
- Check environment variables

**No decisions appearing:**

- Verify Reasoner is running on port 5000
- Check Stream Aggregator logs for errors
- Ensure Event Simulator is broadcasting

**OpenAI errors:**

- Verify API key is valid
- Check rate limits
- Ensure MOCK_MODE=false

**Frontend not updating:**

- Check browser console for errors
- Verify API endpoints are accessible
- Check CORS configuration

### Debug Commands

```bash
# Check service health
curl http://localhost:3001/health
curl http://localhost:3002/health
curl http://localhost:5000/health
curl http://localhost:3003/health

# View recent decisions
curl http://localhost:5000/decisions | jq

# Check fallback storage
curl http://localhost:3002/decisions/fallback | jq

# Test reasoner directly
curl -X POST http://localhost:5000/reason \
  -H "Content-Type: application/json" \
  -d @example_incident.json
```

## 📈 Performance Tips

### For Demos

- Use **RULE mode** for consistent, fast responses
- Set **MOCK_MODE=true** to avoid OpenAI costs
- Use **small timeouts** for quick failure detection

### For Production

- Enable **OpenAI integration** for enhanced decisions
- Configure **proper caching** for cost optimization
- Set **appropriate thresholds** for your use case
- Monitor **service health** and **fallback storage**

## 🎉 Demo Flow Summary

1. **Start Services**: All 5 services running
2. **Open Dashboard**: http://localhost:3000/agent
3. **Start Simulation**: Click "🚀 Simulate Anomaly Spike"
4. **Observe Flow**:
   - Transactions spike in chart
   - Features computed in Stream Aggregator
   - Decisions made in Reasoner (rule-based or LLM)
   - Incidents processed in Workflow
   - Real-time updates in frontend
5. **Stop Simulation**: Click "Stop Simulation"

The complete pipeline demonstrates proactive incident detection with AI-powered decision-making and automated workflow processing!
