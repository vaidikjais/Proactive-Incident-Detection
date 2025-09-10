# Stream Aggregator Service

A Node.js service that connects to the Event Simulator WebSocket, aggregates events in sliding windows, calls an ML scorer stub, and forwards incidents to the Reasoner for decision-making.

## Features

- **WebSocket Client**: Connects to Event Simulator for real-time transaction data
- **Sliding Window Aggregation**: Computes features over configurable time windows
- **ML Scoring Integration**: Calls ML scorer stub for anomaly detection
- **Decision Forwarding**: Sends incidents to Reasoner and forwards decisions to Workflow
- **Fallback Storage**: Local storage for incidents when services are unavailable

## Environment Variables

Create a `.env` file with the following variables:

```bash
# WebSocket connection to Event Simulator
WS_URL=ws://localhost:3001/ws

# ML Scorer stub endpoint
ML_URL=http://localhost:8000/score

# Workflow endpoint (receives decisions)
WORKFLOW_URL=http://localhost:3003/incidents

# Reasoner endpoint (sends incidents for decision)
REASONER_URL=http://localhost:5000/reason

# Timeout for HTTP calls (ms)
SHORT_TIMEOUT_MS=2000

# Window configuration
WINDOW_MS=10000
STEP_MS=5000

# Anomaly detection thresholds
ANOMALY_SCORE_THRESHOLD=0.85
FALLBACK_FAILURE_RATE=0.5

# Server port
PORT=3002
```

## Quick Start

### Prerequisites

- Node.js 16+
- Event Simulator running on port 3001
- Reasoner service running on port 5000
- Workflow Stub running on port 3003

### Installation

```bash
cd backend/stream-aggregator
npm install
```

### Development

```bash
npm run dev
```

### Production

```bash
npm start
```

### Testing

```bash
npm test
```

## API Endpoints

### Health Check

```
GET /health
```

Returns service health and component status.

### Status

```
GET /status
```

Returns current buffer size, last features, last score, and processing status.

### Incidents

```
GET /incidents
```

Returns all locally stored incidents.

### Decision Fallback

```
GET /decisions/fallback
```

Returns incidents stored in the decision forwarder fallback store.

## Architecture

The service implements the following flow:

1. **WebSocket Client** connects to Event Simulator
2. **Sliding Window Manager** aggregates transactions in time windows
3. **Feature Computation** calculates metrics (failure rate, latency, etc.)
4. **ML Scoring** calls ML scorer stub for anomaly detection
5. **Decision Forwarding** sends incidents to Reasoner
6. **Workflow Integration** forwards decisions to Workflow Stub

## Decision Forwarder

The `decision_forwarder.js` module handles:

- Sending incident payloads to the Reasoner service
- Receiving decisions with action recommendations
- Forwarding actionable decisions to the Workflow service
- Local fallback storage when services are unavailable
- Idempotency key management for reliable processing

## Integration Flow

```
Event Simulator → Stream Aggregator → Reasoner → Workflow Stub
     (WS)           (Features)      (Decision)    (Processing)
```

## Demo Mode

The service supports two modes:

- **RULE Mode**: Reasoner uses deterministic rule-based decisions
- **LLM Mode**: Reasoner uses OpenAI for agentic decision-making

Configure the Reasoner service's `MOCK_MODE` environment variable to switch between modes.
