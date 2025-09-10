/**
 * WebSocket client for connecting to Event Simulator
 * Maintains connection and emits transaction events
 */

const WebSocket = require('ws')
const EventEmitter = require('events')
const config = require('./config')

class EventSimulatorClient extends EventEmitter {
  constructor() {
    super()
    this.ws = null
    this.isConnected = false
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 1000 // Start with 1 second
  }

  /**
   * Connect to the Event Simulator WebSocket
   */
  connect() {
    try {
      console.log(`Connecting to Event Simulator at ${config.WS_URL}`)

      this.ws = new WebSocket(config.WS_URL)

      this.ws.on('open', () => {
        console.log('Connected to Event Simulator')
        this.isConnected = true
        this.reconnectAttempts = 0
        this.reconnectDelay = 1000
        this.emit('connected')
      })

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString())

          // Only process transaction messages
          if (message.type === 'transaction') {
            this.emit('transaction', message.data)
          } else if (message.type === 'welcome') {
            console.log('Received welcome message:', message.message)
            this.emit('welcome', message)
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
        }
      })

      this.ws.on('close', (code, reason) => {
        console.log(`WebSocket connection closed: ${code} ${reason}`)
        this.isConnected = false
        this.emit('disconnected', { code, reason })

        // Attempt to reconnect
        this.attemptReconnect()
      })

      this.ws.on('error', (error) => {
        console.error('WebSocket error:', error)
        this.emit('error', error)
      })
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error)
      this.emit('error', error)
    }
  }

  /**
   * Attempt to reconnect with exponential backoff
   */
  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached. Giving up.')
      this.emit('maxReconnectAttemptsReached')
      return
    }

    this.reconnectAttempts++
    console.log(
      `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${this.reconnectDelay}ms`
    )

    setTimeout(() => {
      this.connect()
      // Exponential backoff with max delay of 30 seconds
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, 30000)
    }, this.reconnectDelay)
  }

  /**
   * Disconnect from the WebSocket
   */
  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    this.isConnected = false
    console.log('Disconnected from Event Simulator')
  }

  /**
   * Get connection status
   */
  getStatus() {
    return {
      isConnected: this.isConnected,
      reconnectAttempts: this.reconnectAttempts,
      url: config.WS_URL,
    }
  }
}

module.exports = EventSimulatorClient
