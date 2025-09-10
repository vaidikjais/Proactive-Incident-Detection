/**
 * Sliding window aggregator for computing features from transaction streams
 */

const config = require('./config')

/**
 * Calculate percentile from sorted array
 * @param {Array} sortedArray - Sorted array of numbers
 * @param {number} percentile - Percentile to calculate (0-100)
 * @returns {number} Percentile value
 */
function calculatePercentile(sortedArray, percentile) {
  if (sortedArray.length === 0) return 0

  const index = (percentile / 100) * (sortedArray.length - 1)
  const lower = Math.floor(index)
  const upper = Math.ceil(index)
  const weight = index % 1

  if (upper >= sortedArray.length) return sortedArray[sortedArray.length - 1]
  if (lower === upper) return sortedArray[lower]

  return sortedArray[lower] * (1 - weight) + sortedArray[upper] * weight
}

/**
 * Calculate entropy of error code distribution
 * @param {Object} errorCodeCounts - Object with error codes as keys and counts as values
 * @param {number} totalCount - Total number of transactions
 * @returns {number} Entropy value
 */
function calculateEntropy(errorCodeCounts, totalCount) {
  if (totalCount === 0) return 0

  let entropy = 0
  for (const count of Object.values(errorCodeCounts)) {
    if (count > 0) {
      const probability = count / totalCount
      entropy -= probability * Math.log2(probability)
    }
  }

  return entropy
}

/**
 * Compute features from a window of transactions
 * @param {Array} transactions - Array of transaction objects
 * @returns {Object} Computed features
 */
function computeFeatures(transactions) {
  if (!transactions || transactions.length === 0) {
    return {
      total_txns: 0,
      failure_rate: 0,
      avg_latency_ms: 0,
      p95_latency_ms: 0,
      error_code_counts: {},
      error_code_entropy: 0,
      unique_customers: 0,
      sample_transactions: [],
      cohort_customers: [],
      cohort_size: 0,
    }
  }

  // Basic counts
  const totalTxn = transactions.length
  const failedTxn = transactions.filter((t) => t.status === 'failed').length
  const failureRate = totalTxn > 0 ? failedTxn / totalTxn : 0

  // Latency calculations
  const latencies = transactions
    .map((t) => t.latency_ms)
    .filter((l) => l != null)
  const avgLatency =
    latencies.length > 0
      ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length
      : 0

  const sortedLatencies = latencies.sort((a, b) => a - b)
  const p95Latency = calculatePercentile(
    sortedLatencies,
    config.LATENCY_PERCENTILE
  )

  // Error code analysis
  const errorCodeCounts = {}
  transactions.forEach((t) => {
    if (t.error_code) {
      errorCodeCounts[t.error_code] = (errorCodeCounts[t.error_code] || 0) + 1
    }
  })

  const errorCodeEntropy = calculateEntropy(errorCodeCounts, totalTxn)

  // Unique customers
  const uniqueCustomers = new Set(transactions.map((t) => t.customer_id)).size

  // Compute cohort customers (customers with failed transactions or high latency)
  const cohortCustomers = new Set()
  const HIGH_LATENCY_THRESHOLD = 2000 // 2 seconds threshold for high latency

  transactions.forEach((t) => {
    // Include customers with failed transactions
    if (t.status === 'failed') {
      cohortCustomers.add(t.customer_id)
    }
    // Include customers with high latency
    if (t.latency_ms > HIGH_LATENCY_THRESHOLD) {
      cohortCustomers.add(t.customer_id)
    }
  })

  // Convert to array and limit to 200 for demo purposes
  const cohortCustomersArray = Array.from(cohortCustomers).slice(0, 200)
  const cohortSize = cohortCustomersArray.length

  // Sample transactions (most recent, up to MAX_SAMPLE_TRANSACTIONS)
  const sampleTransactions = transactions
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, config.MAX_SAMPLE_TRANSACTIONS)
    .map((t) => ({
      txn_id: t.txn_id,
      customer_id: t.customer_id,
      status: t.status,
      error_code: t.error_code,
      latency_ms: t.latency_ms,
      timestamp: t.timestamp,
    }))

  return {
    total_txns: totalTxn,
    failure_rate: failureRate,
    avg_latency_ms: Math.round(avgLatency * 100) / 100, // Round to 2 decimal places
    p95_latency_ms: Math.round(p95Latency * 100) / 100,
    error_code_counts: errorCodeCounts,
    error_code_entropy: Math.round(errorCodeEntropy * 100) / 100,
    unique_customers: uniqueCustomers,
    sample_transactions: sampleTransactions,
    cohort_customers: cohortCustomersArray,
    cohort_size: cohortSize,
  }
}

/**
 * Filter transactions within a time window
 * @param {Array} transactions - Array of transaction objects
 * @param {number} windowStartMs - Start of window in milliseconds since epoch
 * @param {number} windowEndMs - End of window in milliseconds since epoch
 * @returns {Array} Filtered transactions within the window
 */
function filterTransactionsByWindow(transactions, windowStartMs, windowEndMs) {
  return transactions.filter((t) => {
    const txnTime = new Date(t.timestamp).getTime()
    return txnTime >= windowStartMs && txnTime <= windowEndMs
  })
}

/**
 * Sliding window manager
 */
class SlidingWindowManager {
  constructor() {
    this.transactions = []
    this.lastStepTime = Date.now()
    this.windowInterval = null
  }

  /**
   * Add a new transaction to the buffer
   * @param {Object} transaction - Transaction object
   */
  addTransaction(transaction) {
    this.transactions.push(transaction)

    // Keep only recent transactions (within 2x window size for safety)
    const cutoffTime = Date.now() - config.WINDOW_MS * 2
    this.transactions = this.transactions.filter(
      (t) => new Date(t.timestamp).getTime() > cutoffTime
    )
  }

  /**
   * Start the sliding window processing
   * @param {Function} onStep - Callback function called on each step
   */
  start(onStep) {
    console.log(
      `Starting sliding window: ${config.WINDOW_MS}ms window, ${config.STEP_MS}ms step`
    )

    this.windowInterval = setInterval(() => {
      const now = Date.now()
      const windowStart = now - config.WINDOW_MS
      const windowEnd = now

      // Get transactions in current window
      const windowTransactions = filterTransactionsByWindow(
        this.transactions,
        windowStart,
        windowEnd
      )

      // Compute features
      const features = computeFeatures(windowTransactions)

      // Call the step callback
      onStep(features, windowTransactions, {
        windowStart,
        windowEnd,
        stepTime: now,
      })

      this.lastStepTime = now
    }, config.STEP_MS)
  }

  /**
   * Stop the sliding window processing
   */
  stop() {
    if (this.windowInterval) {
      clearInterval(this.windowInterval)
      this.windowInterval = null
    }
    console.log('Stopped sliding window processing')
  }

  /**
   * Get current buffer status
   */
  getStatus() {
    return {
      bufferSize: this.transactions.length,
      lastStepTime: this.lastStepTime,
      windowMs: config.WINDOW_MS,
      stepMs: config.STEP_MS,
    }
  }
}

module.exports = {
  computeFeatures,
  filterTransactionsByWindow,
  SlidingWindowManager,
}
