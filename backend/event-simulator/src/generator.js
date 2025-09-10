/**
 * Transaction generator for Event Simulator
 * Generates realistic transaction data with configurable normal/anomaly patterns
 */

const config = require('./config')

/**
 * Pick a random customer from the configured customers array
 * @returns {Object} Customer object
 */
function pickCustomer() {
  const randomIndex = Math.floor(Math.random() * config.customers.length)
  return config.customers[randomIndex]
}

/**
 * Sample a status based on the current mode (normal vs anomaly)
 * @param {boolean} isAnomaly - Whether we're in anomaly mode
 * @returns {string} Transaction status
 */
function sampleStatus(isAnomaly = false) {
  const distribution = isAnomaly
    ? config.anomalyStatusDistribution
    : config.normalStatusDistribution

  const random = Math.random()
  let cumulative = 0

  for (const [status, probability] of Object.entries(distribution)) {
    cumulative += probability
    if (random <= cumulative) {
      return status
    }
  }

  // Fallback to success if something goes wrong
  return 'success'
}

/**
 * Sample latency based on the current mode
 * @param {boolean} isAnomaly - Whether we're in anomaly mode
 * @returns {number} Latency in milliseconds
 */
function sampleLatency(isAnomaly = false) {
  const range = isAnomaly
    ? config.latencyRanges.anomaly
    : config.latencyRanges.normal

  return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min
}

/**
 * Pick an error code for failed transactions
 * IMPORTANT: expects the already-sampled status to avoid resampling mismatch
 * @param {string} status - The already-sampled status for this transaction
 * @returns {string|null} Error code or null for non-failed transactions
 */
function pickErrorCode(status) {
  // Only return error codes for failed transactions
  if (status !== 'failed') {
    return null
  }

  const randomIndex = Math.floor(Math.random() * config.errorCodes.length)
  return config.errorCodes[randomIndex]
}

/**
 * Generate a realistic amount based on payment method
 * @param {string} method
 */
function sampleAmount(payment_method) {
  // Tune ranges per method for realism
  const ranges = {
    credit_card: { min: 500, max: 10000 },
    bank_transfer: { min: 1000, max: 50000 },
    paypal: { min: 100, max: 8000 },
    default: { min: 100, max: 5000 },
  }

  const r = ranges[payment_method] || ranges.default
  return Math.floor(Math.random() * (r.max - r.min + 1)) + r.min
}

/**
 * Build a complete transaction object
 * @param {boolean} isAnomaly - Whether we're in anomaly mode
 * @returns {Object} Transaction object with all required fields
 */
function buildTransaction(isAnomaly = false) {
  const customer = pickCustomer()
  const status = sampleStatus(isAnomaly)
  const latency = sampleLatency(isAnomaly)
  const errorCode = pickErrorCode(status)

  // Generate transaction ID (timestamp + random suffix)
  const txnId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 8)}`

  // Amount tuned to payment method for realism
  const amount = sampleAmount(customer.payment_method)

  return {
    txn_id: txnId,
    customer_id: customer.id,
    region: customer.region,
    amount: amount,
    status: status,
    error_code: errorCode,
    latency_ms: latency,
    payment_method: customer.payment_method,
    due_date: customer.dueDate,
    timestamp: new Date().toISOString(),
  }
}

module.exports = {
  pickCustomer,
  sampleStatus,
  sampleLatency,
  pickErrorCode,
  buildTransaction,
  sampleAmount,
}