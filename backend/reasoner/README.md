# Agentic Reasoner Service

An AI-powered incident reasoning service that provides intelligent decision-making for payment system incidents. The service combines deterministic rule-based reasoning with optional OpenAI enrichment for enhanced analysis.

## Features

- **Rule-based Reasoning**: Deterministic logic for incident classification and action recommendations
- **Optional OpenAI Integration**: AI-powered enrichment with strict cost controls and safety measures
- **Idempotency Support**: Caching and deduplication of reasoning requests
- **Atomic Storage**: JSON-based persistence with atomic writes
- **Mock Mode**: Safe demo mode that skips real OpenAI calls
- **Comprehensive Testing**: Unit tests for all core functionality

## Quick Start

### 1. Install Dependencies

```bash
cd backend/reasoner
pip install -r requirements.txt
```

### 2. Configure Environment

Copy the example environment file and configure:

```bash
cp .env.example .env
```

Edit `.env` and set your OpenAI API key if you want GenAI enrichment:

```bash
# Optional: Set your OpenAI API key for GenAI enrichment
OPENAI_API_KEY=your_openai_api_key_here

# Optional: Configure GenAI limits (defaults are cost-safe)
GENAI_MAX_TOKENS=150
GENAI_TIMEOUT_MS=5000
GENAI_RETRY_COUNT=1
GENAI_CACHE_TTL_SEC=3600

# Optional: Enable mock mode for demos (no real OpenAI calls)
MOCK_MODE=false
```

### 3. Run the Service

```bash
# Development mode with auto-reload
python -m src.main

# Or using uvicorn directly
uvicorn src.api:app --host 0.0.0.0 --port 5000 --reload
```

The service will start on `http://localhost:5000`

### 4. Test the Service

```bash
# Run unit tests
pytest tests/

# Test with curl
curl -X POST http://localhost:5000/reason \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: test-123" \
  -d @example_incident.json

# Check health
curl http://localhost:5000/health

# Get all decisions
curl http://localhost:5000/decisions
```

## API Endpoints

### POST /reason

Analyze an incident and provide reasoning decision.

**Headers:**

- `Idempotency-Key` (optional): For caching and deduplication

**Request Body:** `IncidentPayload` JSON

**Response:** `Decision` JSON with action, confidence, rationale, and suggested messages

### GET /decisions

Get all stored decisions with statistics.

**Response:** List of decisions with metadata

### GET /decisions/{id}

Get specific decision by ID.

**Response:** Decision data

### GET /health

Health check endpoint.

**Response:** Service status and configuration

### GET /stats

Get service statistics and configuration.

**Response:** Storage stats and GenAI configuration

## Cost Control Tips

### For Live Demos

- **Use Mock Mode**: Set `MOCK_MODE=true` to skip real OpenAI calls
- **Leave API Key Unset**: Service works perfectly without OpenAI for rule-based reasoning

### For Real GenAI Usage

- **Use Cheaper Models**: Set `OPENAI_MODEL=gpt-3.5-turbo` (default)
- **Limit Tokens**: Set `GENAI_MAX_TOKENS=80` for minimal responses
- **Fast Timeouts**: Set `GENAI_TIMEOUT_MS=3000` for quick failures
- **No Retries**: Set `GENAI_RETRY_COUNT=0` to avoid multiple calls
- **Cache Responses**: Use `GENAI_CACHE_TTL_SEC=3600` to reuse identical requests

### Example Cost-Safe Configuration

```bash
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-3.5-turbo
GENAI_MAX_TOKENS=80
GENAI_TIMEOUT_MS=3000
GENAI_RETRY_COUNT=0
GENAI_CACHE_TTL_SEC=3600
```

## Rule-Based Logic

The service implements deterministic rules for incident classification:

| Condition                             | Action     | Confidence | Rationale                                  |
| ------------------------------------- | ---------- | ---------- | ------------------------------------------ |
| `failure_rate >= 0.5`                 | `escalate` | 0.98       | Critical failure rate detected             |
| `failure_rate >= 0.25`                | `notify`   | 0.85       | Elevated failure rate                      |
| `p95_latency_ms >= 3000`              | `notify`   | 0.80       | High P95 latency                           |
| `error_code_entropy > 1.0`            | `escalate` | 0.90       | Diverse error codes suggest systemic issue |
| `total_txns < 3 AND failure_rate > 0` | `notify`   | 0.55       | Low volume with failures                   |
| Otherwise                             | `ignore`   | 0.05       | No significant anomalies                   |

## GenAI Enrichment

When enabled, the service enriches rule-based decisions with AI insights:

- **Small Prompts**: Concise feature summaries (~350 tokens input)
- **Strict Limits**: Configurable token limits and timeouts
- **Safety Guards**: Rejects responses with PII requests or hallucinations
- **Caching**: Identical requests are cached to avoid redundant API calls
- **Fallback**: Falls back to rule-based reasoning if GenAI fails

## Data Models

### IncidentPayload

```json
{
  "id": "INC_001",
  "timestamp": "2024-01-01T10:00:00Z",
  "features": {
    "total_txns": 10,
    "failure_rate": 0.3,
    "avg_latency_ms": 1200,
    "p95_latency_ms": 2500,
    "error_code_counts": {"TIMEOUT": 2, "NETWORK_ERROR": 1},
    "error_code_entropy": 0.8,
    "unique_customers": 8,
    "sample_transactions": [...]
  },
  "score": 0.85,
  "reason": "High failure rate detected",
  "sample_transactions": [...],
  "status": "active"
}
```

### Decision

```json
{
  "id": "DEC_001",
  "incident_id": "INC_001",
  "action": "escalate",
  "confidence": 0.98,
  "rationale": "Critical failure rate detected, immediate escalation required.",
  "cohort_query": "region:us-east",
  "cohort_count": 5,
  "suggested_messages": [
    {
      "type": "hsm",
      "template_id": "emi_incident_cover_call_v1",
      "variables": [
        "{customer_name}",
        "{due_date}",
        "{status_line}",
        "{action_link}"
      ],
      "buttons": [
        { "type": "reply", "title": "Check Status", "payload": "CHECK_STATUS" },
        {
          "type": "reply",
          "title": "Retry Payment",
          "payload": "RETRY_PAYMENT"
        }
      ]
    }
  ],
  "created_at": "2024-01-01T10:05:00Z",
  "idempotency_key": "test-123",
  "source": "genai",
  "genai_metadata": {
    "model": "gpt-3.5-turbo",
    "prompt_tokens": 50,
    "completion_tokens": 30,
    "total_tokens": 80
  }
}
```

## Privacy and Security

- **No PII in Prompts**: GenAI prompts use feature summaries, not raw customer data
- **Local Storage**: All decisions are stored locally in JSON files
- **API Key Security**: OpenAI API key is only used for enrichment, not stored
- **Input Validation**: All inputs are validated using Pydantic models
- **Error Handling**: Comprehensive error handling with fallbacks

## Development

### Running Tests

```bash
# Run all tests
pytest tests/

# Run with coverage
pytest tests/ --cov=src

# Run specific test file
pytest tests/test_reasoner.py
```

### Code Structure

```
src/
├── config.py          # Configuration and environment variables
├── models.py          # Pydantic data models
├── reasoner.py        # Core reasoning logic
├── genai_client.py    # OpenAI integration with safety controls
├── storage.py         # Atomic JSON storage
├── api.py            # FastAPI application and endpoints
└── main.py           # Service entry point

tests/
└── test_reasoner.py  # Unit tests for all components
```

## Troubleshooting

### Common Issues

1. **Import Errors**: Make sure you're running from the correct directory
2. **OpenAI API Errors**: Check your API key and rate limits
3. **Storage Errors**: Ensure the `data/` directory exists and is writable
4. **Port Conflicts**: Change the `PORT` in your `.env` file

### Logs

The service logs all important events including:

- Incident processing
- GenAI enrichment attempts
- Storage operations
- Error conditions

Check the console output for detailed logging information.

## License

This service is part of the Proactive Incident Detection system and is intended for demo purposes.
