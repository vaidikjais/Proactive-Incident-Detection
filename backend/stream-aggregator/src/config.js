/**
 * Configuration for Stream Aggregator service
 */

// WebSocket connection to Event Simulator
const WS_URL = process.env.WS_URL || 'ws://localhost:3001/ws'

// ML Scorer service endpoint
const ML_URL = process.env.ML_URL || 'http://localhost:8000/score'

// Workflow service endpoint for incident posting
const WORKFLOW_URL =
  process.env.WORKFLOW_URL || 'http://localhost:3003/incidents'

// Sliding window configuration
const WINDOW_MS = 10000 // 10 seconds window
const STEP_MS = 5000 // 5 seconds step (50% overlap)

// Anomaly detection thresholds
const ANOMALY_SCORE_THRESHOLD = 0.85 // ML score threshold for anomaly
const FALLBACK_FAILURE_RATE = 0.5 // Fallback threshold when ML is unavailable

// Server configuration
const PORT = process.env.PORT || 3002

// Feature computation settings
const MAX_SAMPLE_TRANSACTIONS = 5 // Max transactions to include in sample
const LATENCY_PERCENTILE = 95 // Percentile for latency calculation

module.exports = {
  WS_URL,
  ML_URL,
  WORKFLOW_URL,
  WINDOW_MS,
  STEP_MS,
  ANOMALY_SCORE_THRESHOLD,
  FALLBACK_FAILURE_RATE,
  PORT,
  MAX_SAMPLE_TRANSACTIONS,
  LATENCY_PERCENTILE,
}
