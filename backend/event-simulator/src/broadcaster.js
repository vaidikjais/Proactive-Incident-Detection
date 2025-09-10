/**
 * WebSocket broadcaster for Event Simulator
 * Handles broadcasting transactions to connected clients
 */

const config = require('./config')
const { buildTransaction } = require('./generator')

class EventBroadcaster {
  constructor() {
    this.serverWs = null
    this.broadcastInterval = null
    this.isAnomalyMode = false
    this.anomalyTimeout = null
  }

  /**
   * Start broadcasting transactions to all connected WebSocket clients
   * @param {WebSocketServer} serverWs - WebSocket server instance
   */
  startBroadcast(serverWs) {
    this.serverWs = serverWs

    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval)
    }

    console.log('Starting event broadcast...')

    this.broadcastInterval = setInterval(() => {
      this.broadcastTransaction()
    }, config.normalEventInterval)
  }

  /**
   * Stop broadcasting transactions
   */
  stopBroadcast() {
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval)
      this.broadcastInterval = null
    }

    if (this.anomalyTimeout) {
      clearTimeout(this.anomalyTimeout)
      this.anomalyTimeout = null
    }

    this.isAnomalyMode = false
    console.log('Event broadcast stopped')
  }

  /**
   * Start anomaly mode for a specified duration
   * @param {number} durationMs - Duration in milliseconds
   */
  startAnomaly(durationMs = config.demo.defaultDurationMs) {
    if (!this.serverWs) {
      console.error('Broadcaster not started. Call startBroadcast() first.')
      return
    }

    console.log(`Starting anomaly mode for ${durationMs}ms...`)

    // Clear existing interval
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval)
    }

    // Set anomaly mode
    this.isAnomalyMode = true

    // Start broadcasting with anomaly interval
    this.broadcastInterval = setInterval(() => {
      this.broadcastTransaction()
    }, config.anomalyEventInterval)

    // Set timeout to revert to normal mode
    this.anomalyTimeout = setTimeout(() => {
      this.stopAnomaly()
    }, durationMs)
  }

  /**
   * Stop anomaly mode and revert to normal broadcasting
   */
  stopAnomaly() {
    if (!this.isAnomalyMode) {
      console.log('Not in anomaly mode')
      return
    }

    console.log('Stopping anomaly mode, reverting to normal...')

    // Clear anomaly timeout
    if (this.anomalyTimeout) {
      clearTimeout(this.anomalyTimeout)
      this.anomalyTimeout = null
    }

    // Clear existing interval
    if (this.broadcastInterval) {
      clearInterval(this.broadcastInterval)
    }

    // Revert to normal mode
    this.isAnomalyMode = false

    // Restart with normal interval
    this.broadcastInterval = setInterval(() => {
      this.broadcastTransaction()
    }, config.normalEventInterval)
  }

  /**
   * Broadcast a single transaction to all connected clients
   */
  broadcastTransaction() {
    if (!this.serverWs) {
      return
    }

    const transaction = buildTransaction(this.isAnomalyMode)
    const message = JSON.stringify({
      type: 'transaction',
      data: transaction,
      mode: this.isAnomalyMode ? 'anomaly' : 'normal',
    })

    // Send to all connected clients
    this.serverWs.clients.forEach((client) => {
      if (client.readyState === client.OPEN) {
        client.send(message)
      }
    })

    // Log sample events (every 10th event to avoid spam)
    if (Math.random() < 0.1) {
      console.log(
        `Broadcasted ${this.isAnomalyMode ? 'anomaly' : 'normal'} transaction:`,
        {
          txn_id: transaction.txn_id,
          customer_id: transaction.customer_id,
          status: transaction.status,
          latency_ms: transaction.latency_ms,
        }
      )
    }
  }

  /**
   * Get current broadcast status
   * @returns {Object} Status information
   */
  getStatus() {
    return {
      isBroadcasting: !!this.broadcastInterval,
      isAnomalyMode: this.isAnomalyMode,
      interval: this.isAnomalyMode
        ? config.anomalyEventInterval
        : config.normalEventInterval,
      connectedClients: this.serverWs ? this.serverWs.clients.size : 0,
    }
  }
}

// Create singleton instance
const broadcaster = new EventBroadcaster()

module.exports = broadcaster
