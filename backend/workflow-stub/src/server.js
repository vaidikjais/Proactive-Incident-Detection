/**
 * Workflow Stub Service
 * Receives decisions from Reasoner and simulates workflow processing
 */

require('dotenv').config()
const express = require('express')
const cors = require('cors')

const PORT = process.env.PORT || 3003

// Create Express app
const app = express()

// Middleware
app.use(cors())
app.use(express.json())

// In-memory storage for demo purposes
const workflowIncidents = []
const workflowStats = {
  total_received: 0,
  by_action: {},
  by_source: {},
  last_updated: null,
}

/**
 * Process a decision and incident from the Reasoner
 */
function processWorkflowIncident(decision, incident) {
  const workflowIncident = {
    id: `WF_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`,
    decision_id: decision.id,
    incident_id: incident.id,
    action: decision.action,
    confidence: decision.confidence,
    rationale: decision.rationale,
    source: decision.source,
    suggested_messages: decision.suggested_messages,
    tool_calls: decision.genai_metadata?.tool_calls || null,
    created_at: new Date().toISOString(),
    status: 'received',
    processed_at: null,
  }

  // Simulate processing delay
  setTimeout(
    () => {
      workflowIncident.status = 'processed'
      workflowIncident.processed_at = new Date().toISOString()
      console.log(
        `Workflow processed incident ${workflowIncident.id} with action: ${decision.action}`
      )
    },
    1000 + Math.random() * 2000
  ) // 1-3 second delay

  return workflowIncident
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    ok: true,
    service: 'workflow-stub',
    timestamp: new Date().toISOString(),
  })
})

// Receive incidents from Stream Aggregator
app.post('/incidents', (req, res) => {
  try {
    const { decision, incident } = req.body
    const idempotencyKey = req.headers['idempotency-key']

    if (!decision || !incident) {
      return res.status(400).json({
        error: 'Missing decision or incident in request body',
      })
    }

    console.log(
      `Received incident ${incident.id} with decision ${decision.action}`
    )

    // Process the workflow incident
    const workflowIncident = processWorkflowIncident(decision, incident)
    workflowIncidents.push(workflowIncident)

    // Update stats
    workflowStats.total_received++
    workflowStats.by_action[decision.action] =
      (workflowStats.by_action[decision.action] || 0) + 1
    workflowStats.by_source[decision.source] =
      (workflowStats.by_source[decision.source] || 0) + 1
    workflowStats.last_updated = new Date().toISOString()

    res.json({
      ok: true,
      workflow_incident_id: workflowIncident.id,
      status: 'received',
      message: `Incident ${incident.id} queued for processing`,
    })
  } catch (error) {
    console.error('Error processing incident:', error)
    res.status(500).json({
      error: 'Internal server error',
      message: error.message,
    })
  }
})

// Get all workflow incidents
app.get('/incidents', (req, res) => {
  const stats = {
    ...workflowStats,
    total_incidents: workflowIncidents.length,
  }

  res.json({
    incidents: workflowIncidents.slice().reverse(), // Most recent first
    stats: stats,
  })
})

// Get workflow statistics
app.get('/stats', (req, res) => {
  res.json(workflowStats)
})

// Get specific workflow incident
app.get('/incidents/:id', (req, res) => {
  const incident = workflowIncidents.find((inc) => inc.id === req.params.id)

  if (incident) {
    res.json(incident)
  } else {
    res.status(404).json({ error: 'Workflow incident not found' })
  }
})

// Start the server
const server = app.listen(PORT, () => {
  console.log(`Workflow Stub server started on port ${PORT}`)
  console.log(`Health check: http://localhost:${PORT}/health`)
  console.log(`Incidents: http://localhost:${PORT}/incidents`)
  console.log(`Stats: http://localhost:${PORT}/stats`)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down Workflow Stub...')
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGTERM', () => {
  console.log('\nShutting down Workflow Stub...')
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

module.exports = { app, server }
