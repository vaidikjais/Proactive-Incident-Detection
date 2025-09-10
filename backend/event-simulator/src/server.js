/**
 * Event Simulator Server
 * Express server with WebSocket support for broadcasting transaction events
 */

require('dotenv').config()
const express = require('express')
const WebSocket = require('ws')
const cors = require('cors')
const http = require('http')

const config = require('./config')
const broadcaster = require('./broadcaster')

// Create Express app
const app = express()
const server = http.createServer(app)

// Middleware
app.use(
  cors({
    origin: 'http://localhost:3000', // Allow frontend to connect
    credentials: true,
  })
)
app.use(express.json())

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ ok: true })
})

// Demo control endpoints
app.post('/demo/start-anomaly', (req, res) => {
  try {
    const { duration_ms } = req.body
    const duration = duration_ms || config.demo.defaultDurationMs

    broadcaster.startAnomaly(duration)

    console.log(`Anomaly mode started for ${duration}ms`)

    res.json({
      ok: true,
      mode: 'anomaly',
      duration_ms: duration,
    })
  } catch (error) {
    console.error('Error starting anomaly:', error)
    res.status(500).json({
      ok: false,
      error: 'Failed to start anomaly mode',
    })
  }
})

app.post('/demo/stop-anomaly', (req, res) => {
  try {
    broadcaster.stopAnomaly()

    console.log('Anomaly mode stopped')

    res.json({
      ok: true,
      mode: 'normal',
    })
  } catch (error) {
    console.error('Error stopping anomaly:', error)
    res.status(500).json({
      ok: false,
      error: 'Failed to stop anomaly mode',
    })
  }
})

// WebSocket server
const wss = new WebSocket.Server({
  server,
  path: config.WS_PATH,
})

// WebSocket connection handling
wss.on('connection', (ws, req) => {
  console.log('WebSocket client connected')

  // Send welcome message
  const welcomeMessage = {
    type: 'welcome',
    message: 'Connected to Event Simulator',
    timestamp: new Date().toISOString(),
    status: broadcaster.getStatus(),
  }

  ws.send(JSON.stringify(welcomeMessage))

  // Handle client messages (if needed)
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message)
      console.log('Received message from client:', data)

      // Echo back with timestamp
      ws.send(
        JSON.stringify({
          type: 'echo',
          original: data,
          timestamp: new Date().toISOString(),
        })
      )
    } catch (error) {
      console.error('Error parsing client message:', error)
    }
  })

  // Handle client disconnect
  ws.on('close', () => {
    console.log('WebSocket client disconnected')
  })

  // Handle errors
  ws.on('error', (error) => {
    console.error('WebSocket error:', error)
  })
})

// Start the server
server.listen(config.PORT, () => {
  console.log(`Event Simulator server started on port ${config.PORT}`)
  console.log(
    `WebSocket endpoint: ws://localhost:${config.PORT}${config.WS_PATH}`
  )
  console.log(`Health check: http://localhost:${config.PORT}/health`)

  // Start broadcasting events
  broadcaster.startBroadcast(wss)
})

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down Event Simulator server...')
  broadcaster.stopBroadcast()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

process.on('SIGTERM', () => {
  console.log('\nShutting down Event Simulator server...')
  broadcaster.stopBroadcast()
  server.close(() => {
    console.log('Server closed')
    process.exit(0)
  })
})

module.exports = { app, server, wss }
