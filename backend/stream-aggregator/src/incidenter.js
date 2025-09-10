/**
 * Incident posting service
 * Posts incidents to workflow service with idempotency
 */

const axios = require('axios')
const crypto = require('crypto')
const config = require('./config')

/**
 * Generate idempotency key for incident
 * @param {Object} features - Feature vector
 * @param {number} score - Anomaly score
 * @returns {string} Idempotency key
 */
function generateIdempotencyKey(features, score) {
  const data = JSON.stringify({
    features: {
      total_txns: features.total_txns,
      failure_rate: features.failure_rate,
      avg_latency_ms: features.avg_latency_ms,
      p95_latency_ms: features.p95_latency_ms,
      unique_customers: features.unique_customers,
    },
    score: score,
    timestamp: new Date().toISOString(),
  })

  return crypto.createHash('sha256').update(data).digest('hex')
}

/**
 * Post incident to workflow service
 * @param {Object} payload - Incident payload
 * @returns {Promise<Object|null>} Created incident or null on error
 */
async function postIncident(payload) {
  try {
    const idempotencyKey = generateIdempotencyKey(
      payload.features,
      payload.score
    )

    console.log('Posting incident to workflow service:', {
      idempotencyKey: idempotencyKey.substring(0, 8) + '...',
      features: payload.features,
      score: payload.score,
    })

    const response = await axios.post(config.WORKFLOW_URL, payload, {
      timeout: 10000, // 10 second timeout
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
    })

    if (response.status === 200 || response.status === 201) {
      console.log('Incident posted successfully:', response.data)
      return response.data
    } else {
      console.warn(
        'Unexpected response from workflow service:',
        response.status,
        response.data
      )
      return null
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.warn('Workflow service unavailable (connection refused)')
    } else if (error.code === 'ETIMEDOUT') {
      console.warn('Workflow service timeout')
    } else if (error.response) {
      console.warn(
        `Workflow service error: ${error.response.status} ${error.response.statusText}`
      )
      if (error.response.status === 409) {
        console.log('Incident already exists (idempotency conflict)')
      }
    } else {
      console.warn('Workflow service error:', error.message)
    }

    return null
  }
}

/**
 * Incident manager class
 */
class IncidentManager {
  constructor() {
    this.incidents = []
    this.maxIncidents = 100 // Keep last 100 incidents
  }

  /**
   * Create and post a new incident
   * @param {Object} features - Feature vector
   * @param {number} score - Anomaly score
   * @param {string} reason - Reason for anomaly detection
   * @param {Array} sampleTransactions - Sample transactions
   * @returns {Promise<Object|null>} Created incident or null
   */
  async createIncident(features, score, reason, sampleTransactions) {
    const incident = {
      id: `INC_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`,
      timestamp: new Date().toISOString(),
      features: features,
      score: score,
      reason: reason,
      sample_transactions: sampleTransactions,
      status: 'created',
    }

    // Post to workflow service
    const postedIncident = await postIncident(incident)

    if (postedIncident) {
      // Store in memory
      this.incidents.unshift(incident) // Add to beginning

      // Keep only recent incidents
      if (this.incidents.length > this.maxIncidents) {
        this.incidents = this.incidents.slice(0, this.maxIncidents)
      }

      console.log(`🚨 ANOMALY DETECTED: ${reason}`)
      console.log('Feature snapshot:', {
        total_txns: features.total_txns,
        failure_rate: features.failure_rate,
        avg_latency_ms: features.avg_latency_ms,
        p95_latency_ms: features.p95_latency_ms,
        unique_customers: features.unique_customers,
        error_code_entropy: features.error_code_entropy,
      })
      console.log('Score:', score)
      console.log('Incident ID:', incident.id)

      return incident
    }

    return null
  }

  /**
   * Get all incidents
   * @returns {Array} Array of incidents
   */
  getIncidents() {
    return this.incidents
  }

  /**
   * Get incident by ID
   * @param {string} id - Incident ID
   * @returns {Object|null} Incident or null if not found
   */
  getIncidentById(id) {
    return this.incidents.find((incident) => incident.id === id) || null
  }

  /**
   * Get incident statistics
   * @returns {Object} Statistics
   */
  getStats() {
    const total = this.incidents.length
    const recent = this.incidents.filter((incident) => {
      const incidentTime = new Date(incident.timestamp).getTime()
      const oneHourAgo = Date.now() - 60 * 60 * 1000
      return incidentTime > oneHourAgo
    }).length

    return {
      total_incidents: total,
      recent_incidents_1h: recent,
      oldest_incident: total > 0 ? this.incidents[total - 1].timestamp : null,
      newest_incident: total > 0 ? this.incidents[0].timestamp : null,
    }
  }
}

module.exports = {
  postIncident,
  generateIdempotencyKey,
  IncidentManager,
}
