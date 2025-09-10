/**
 * Stream Aggregator main orchestrator
 * Coordinates WebSocket client, windowing, scoring, and incident posting
 */

require('dotenv').config()
const express = require('express')
const cors = require('cors')

const config = require('./config')
const EventSimulatorClient = require('./client')
const { SlidingWindowManager } = require('./windowing')
const {
  sendFeatureVector,
  isAnomalyDetected,
  getAnomalyReason,
} = require('./scorer')
const { IncidentManager } = require('./incidenter')
const {
  callReasonerAndForward,
  localFallback,
} = require('./decision_forwarder')

// Create Express app
const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// Initialize components
const wsClient = new EventSimulatorClient()
const windowManager = new SlidingWindowManager()
const incidentManager = new IncidentManager()

// State tracking
let lastFeatures = null
let lastScore = null
let lastScoreTime = null
let isProcessing = false

// Global incidents buffer for UI
global.incidentsBuffer = global.incidentsBuffer || []

/**
 * Handle sliding window step
 * @param {Object} features - Computed features
 * @param {Array} windowTransactions - Transactions in current window
 * @param {Object} windowInfo - Window timing information
 */
async function handleWindowStep(features, windowTransactions, windowInfo) {
  if (isProcessing) {
    console.log('Skipping step - previous step still processing')
    return
  }

  isProcessing = true

  try {
    // Update state
    lastFeatures = features
    lastScoreTime = windowInfo.stepTime

    console.log(
      `Processing window step: ${features.total_txns} transactions, failure rate: ${features.failure_rate}`
    )

    // Send features to ML scorer
    const scoreResult = await sendFeatureVector(features)

    if (scoreResult) {
      lastScore = scoreResult.score
    }

    // Check for anomaly
    const isAnomaly = isAnomalyDetected(scoreResult, features.failure_rate)

    if (isAnomaly) {
      const reason = getAnomalyReason(scoreResult, features.failure_rate)
      const score = scoreResult ? scoreResult.score : null

      // Create incident payload
      const incidentPayload = {
        id: `INC_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`,
        timestamp: new Date().toISOString(),
        features: features,
        score: score,
        reason: reason,
        sample_transactions: features.sample_transactions,
        cohort_customers: features.cohort_customers || [],
        status: 'active',
      }

      // Log cohort information
      const cohortSize = features.cohort_size || 0
      const cohortSample = (features.cohort_customers || [])
        .slice(0, 5)
        .join(',')
      console.log(
        `Cohort size: ${cohortSize}, sample: [${cohortSample}${cohortSize > 5 ? '...' : ''}]`
      )

      // Send to Reasoner and forward to Workflow
      console.log(`Sending incident ${incidentPayload.id} to Reasoner...`)
      const decision = await callReasonerAndForward(incidentPayload)

      if (decision) {
        console.log(
          `Decision received: ${decision.action} (confidence: ${decision.confidence})`
        )

        // Add to global incidents buffer for UI
        global.incidentsBuffer.unshift({ incident: incidentPayload, decision })

        // Keep buffer size reasonable
        if (global.incidentsBuffer.length > 200) {
          global.incidentsBuffer.pop()
        }
      } else {
        console.log('Decision forwarder failed, incident stored in fallback')
      }

      // Also store locally for backward compatibility
      await incidentManager.createIncident(
        features,
        score,
        reason,
        features.sample_transactions
      )
    }
  } catch (error) {
    console.error('Error processing window step:', error)
  } finally {
    isProcessing = false
  }
}

/**
 * Start the stream aggregator
 */
function start() {
  console.log('Starting Stream Aggregator...')

  // Set up WebSocket client event handlers
  wsClient.on('connected', () => {
    console.log('WebSocket client connected, starting window processing')
    windowManager.start(handleWindowStep)
  })

  wsClient.on('disconnected', () => {
    console.log('WebSocket client disconnected, stopping window processing')
    windowManager.stop()
  })

  wsClient.on('transaction', (transaction) => {
    windowManager.addTransaction(transaction)
  })

  wsClient.on('error', (error) => {
    console.error('WebSocket client error:', error)
  })

  wsClient.on('maxReconnectAttemptsReached', () => {
    console.error(
      'Max reconnection attempts reached. Service may not function properly.'
    )
  })

  // Connect to Event Simulator
  wsClient.connect()
}

/**
 * Stop the stream aggregator
 */
function stop() {
  console.log('Stopping Stream Aggregator...')
  windowManager.stop()
  wsClient.disconnect()
}

// HTTP Endpoints

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  const wsStatus = wsClient.getStatus()
  const windowStatus = windowManager.getStatus()

  res.json({
    ok: true,
    service: 'stream-aggregator',
    timestamp: new Date().toISOString(),
    websocket: wsStatus,
    windowing: windowStatus,
    processing: isProcessing,
  })
})

/**
 * Status endpoint with current buffer and last processing info
 */
app.get('/status', (req, res) => {
  const wsStatus = wsClient.getStatus()
  const windowStatus = windowManager.getStatus()
  const incidentStats = incidentManager.getStats()

  res.json({
    buffer_size: windowStatus.bufferSize,
    last_features: lastFeatures,
    last_score: lastScore,
    last_score_time: lastScoreTime,
    is_processing: isProcessing,
    websocket_connected: wsStatus.isConnected,
    window_config: {
      window_ms: windowStatus.windowMs,
      step_ms: windowStatus.stepMs,
    },
    incident_stats: incidentStats,
  })
})

/**
 * Get all incidents
 */
app.get('/incidents', (req, res) => {
  // Return global incidents buffer if available, otherwise fallback to incident manager
  const incidents =
    global.incidentsBuffer && global.incidentsBuffer.length > 0
      ? global.incidentsBuffer
      : incidentManager.getIncidents()

  const stats = incidentManager.getStats()

  res.json({
    incidents: incidents,
    stats: stats,
    total: incidents.length,
  })
})

/**
 * Get specific incident by ID
 */
app.get('/incidents/:id', (req, res) => {
  const incident = incidentManager.getIncidentById(req.params.id)

  if (incident) {
    res.json(incident)
  } else {
    res.status(404).json({ error: 'Incident not found' })
  }
})

/**
 * Get incident statistics
 */
app.get('/incidents/stats', (req, res) => {
  const stats = incidentManager.getStats()
  res.json(stats)
})

/**
 * Get decision forwarder fallback incidents
 */
app.get('/decisions/fallback', (req, res) => {
  const fallbackIncidents = localFallback.all()
  res.json({
    incidents: fallbackIncidents,
    total: fallbackIncidents.length,
  })
})

/**
 * Get local fallback incidents (alternative endpoint)
 */
app.get('/local-fallback', (req, res) => {
  res.json({ ok: true, fallback: localFallback.all() })
})

// Start the server
const server = app.listen(config.PORT, () => {
  console.log(`Stream Aggregator server started on port ${config.PORT}`)
  console.log(`Health check: http://localhost:${config.PORT}/health`)
  console.log(`Status: http://localhost:${config.PORT}/status`)
  console.log(`Incidents: http://localhost:${config.PORT}/incidents`)

  // Start the aggregator
  start()
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down Stream Aggregator...')
  stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGTERM', () => {
  console.log('\nShutting down Stream Aggregator...')
  stop()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

module.exports = { app, server, wsClient, windowManager, incidentManager }
