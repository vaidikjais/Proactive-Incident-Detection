# Event Simulator Service

A Node.js service that simulates transaction events and broadcasts them via WebSocket to connected clients. Designed for demo purposes in proactive incident detection systems.

## Features

- **Real-time Event Broadcasting**: WebSocket-based event streaming
- **Normal/Anomaly Modes**: Configurable event patterns for demo scenarios
- **RESTful API**: Control endpoints for demo management
- **Configurable Timing**: Adjustable intervals for normal and anomaly events
- **Realistic Data**: Customer transactions with proper status distributions

## Quick Start

### Prerequisites

- Node.js 16+
- npm or yarn

### Installation

```bash
cd backend/event-simulator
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

Returns: `{ "ok": true }`

### Start Anomaly Mode

```
POST /demo/start-anomaly
Body: { "duration_ms": 30000 } // optional
```

Returns: `{ "ok": true, "mode": "anomaly", "duration_ms": 30000 }`

### Stop Anomaly Mode

```
POST /demo/stop-anomaly
```

Returns: `{ "ok": true, "mode": "normal" }`

## WebSocket

Connect to: `ws://localhost:3001/ws`

### Message Types

**Welcome Message** (on connect):

```json
{
  "type": "welcome",
  "message": "Connected to Event Simulator",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "status": { "isBroadcasting": true, "isAnomalyMode": false, ... }
}
```

**Transaction Event**:

```json
{
  "type": "transaction",
  "data": {
    "txn_id": "TXN_1705312200000_abc123",
    "customer_id": "CUST001",
    "region": "us-east",
    "amount": 1250,
    "status": "success",
    "error_code": null,
    "latency_ms": 150,
    "payment_method": "credit_card",
    "due_date": "2024-02-15",
    "timestamp": "2024-01-15T10:30:00.000Z"
  },
  "mode": "normal"
}
```

## Configuration

Edit `src/config.js` to customize:

- **Event Intervals**: Normal (2s) vs Anomaly (0.5s)
- **Customer Data**: 8 predefined customers with regions and payment methods
- **Status Distributions**: Success/failure rates for normal vs anomaly
- **Latency Ranges**: Response time patterns
- **Error Codes**: Realistic failure scenarios

## Architecture

```
src/
├── config.js      # Configuration and constants
├── generator.js    # Transaction generation logic
├── broadcaster.js  # WebSocket broadcasting
└── server.js       # Express + WebSocket server

tests/
└── generator.test.js # Jest tests
```

## Demo Flow

1. **Start Service**: `npm run dev`
2. **Connect WebSocket**: Client connects to `ws://localhost:3001/ws`
3. **Normal Events**: Service broadcasts transactions every 2 seconds
4. **Trigger Anomaly**: POST to `/demo/start-anomaly`
5. **Anomaly Events**: Service broadcasts faster (0.5s) with higher failure rates
6. **Auto-Revert**: After duration, automatically returns to normal mode
7. **Manual Stop**: POST to `/demo/stop-anomaly` to stop early

## Testing

The service includes comprehensive Jest tests covering:

- Transaction generation with proper field validation
- Status distribution differences between normal/anomaly modes
- Latency range compliance
- Error code assignment logic
- Data type validation

Run tests with: `npm test`
