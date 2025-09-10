# ML Service

A simple ML scoring service for the proactive incident detection demo. This service provides anomaly scoring based on transaction features.

## Features

- **Anomaly Scoring**: Returns scores between 0.0 (normal) and 1.0 (highly anomalous)
- **Feature Analysis**: Considers failure rates, latency, error patterns, and transaction volume
- **Confidence Metrics**: Provides confidence scores for the predictions
- **Reasoning**: Explains why a particular score was assigned

## API Endpoints

### `GET /health`

Health check endpoint.

**Response:**

```json
{
  "ok": true,
  "service": "ml-service",
  "version": "1.0.0",
  "status": "healthy"
}
```

### `POST /score`

Score transaction features for anomaly detection.

**Request Body:**

```json
{
  "total_txns": 10,
  "failure_rate": 0.3,
  "avg_latency_ms": 150,
  "p95_latency_ms": 3000,
  "error_code_counts": { "TIMEOUT": 2, "NETWORK_ERROR": 1 },
  "error_code_entropy": 1.2,
  "unique_customers": 5
}
```

**Response:**

```json
{
  "score": 0.75,
  "confidence": 0.8,
  "reasoning": "High failure rate (30.0%); High latency (3000ms)"
}
```

## Scoring Algorithm

The ML service uses a simple rule-based scoring algorithm:

1. **Failure Rate** (40% weight): Higher failure rates increase anomaly score
2. **Latency** (30% weight): Higher P95 latency increases anomaly score
3. **Error Entropy** (20% weight): More diverse error patterns increase anomaly score
4. **Volume** (10% weight): Low transaction volume with failures is suspicious

## Development

### Prerequisites

- Python 3.10+
- pip

### Installation

```bash
pip install -r requirements.txt
```

### Running

```bash
# Development server
uvicorn src.api:app --host 0.0.0.0 --port 8000 --reload

# Or using Python
python -m src.api
```

### Testing

```bash
# Health check
curl http://localhost:8000/health

# Score example
curl -X POST http://localhost:8000/score \
  -H "Content-Type: application/json" \
  -d '{
    "total_txns": 10,
    "failure_rate": 0.3,
    "avg_latency_ms": 150,
    "p95_latency_ms": 3000,
    "error_code_counts": {"TIMEOUT": 2},
    "error_code_entropy": 1.2,
    "unique_customers": 5
  }'
```

## Integration

This service is used by the Stream Aggregator to score transaction features and determine if anomalies should be escalated to the Reasoner service.

The service runs on port 8000 and is automatically started by the development scripts.
