/**
 * ML Scorer service client
 * Sends feature vectors to ML service and returns anomaly scores
 */

const axios = require('axios')
const config = require('./config')

/**
 * Send feature vector to ML scorer service
 * @param {Object} features - Feature vector object
 * @returns {Promise<Object|null>} Score object with {score: number} or null on error
 */
async function sendFeatureVector(features) {
  try {
    console.log('Sending features to ML scorer:', {
      total_txns: features.total_txns,
      failure_rate: features.failure_rate,
      avg_latency_ms: features.avg_latency_ms,
      p95_latency_ms: features.p95_latency_ms,
      unique_customers: features.unique_customers,
    })

    const response = await axios.post(
      config.ML_URL,
      features, // Send features directly, not wrapped in an object
      {
        timeout: 5000, // 5 second timeout
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )

    if (response.status === 200 && response.data) {
      const score = response.data.score
      if (typeof score === 'number' && score >= 0 && score <= 1) {
        console.log(`ML scorer returned score: ${score}`)
        return { score }
      } else {
        console.warn('Invalid score returned from ML scorer:', score)
        return null
      }
    } else {
      console.warn(
        'Unexpected response from ML scorer:',
        response.status,
        response.data
      )
      return null
    }
  } catch (error) {
    if (error.code === 'ECONNREFUSED') {
      console.warn('ML scorer service unavailable (connection refused)')
    } else if (error.code === 'ETIMEDOUT') {
      console.warn('ML scorer service timeout')
    } else if (error.response) {
      console.warn(
        `ML scorer service error: ${error.response.status} ${error.response.statusText}`
      )
    } else {
      console.warn('ML scorer service error:', error.message)
    }

    return null
  }
}

/**
 * Check if a score indicates an anomaly
 * @param {Object|null} scoreResult - Result from sendFeatureVector
 * @param {number} failureRate - Current failure rate for fallback logic
 * @returns {boolean} True if anomaly detected
 */
function isAnomalyDetected(scoreResult, failureRate) {
  // If ML scorer is available and returns a score
  if (
    scoreResult &&
    scoreResult.score !== null &&
    scoreResult.score !== undefined
  ) {
    return scoreResult.score >= config.ANOMALY_SCORE_THRESHOLD
  }

  // Fallback to failure rate threshold when ML is unavailable
  return failureRate > config.FALLBACK_FAILURE_RATE
}

/**
 * Get anomaly detection reason
 * @param {Object|null} scoreResult - Result from sendFeatureVector
 * @param {number} failureRate - Current failure rate
 * @returns {string} Reason for anomaly detection
 */
function getAnomalyReason(scoreResult, failureRate) {
  if (
    scoreResult &&
    scoreResult.score !== null &&
    scoreResult.score !== undefined
  ) {
    return `ML score ${scoreResult.score} >= threshold ${config.ANOMALY_SCORE_THRESHOLD}`
  }

  return `ML unavailable, failure rate ${failureRate} > fallback threshold ${config.FALLBACK_FAILURE_RATE}`
}

module.exports = {
  sendFeatureVector,
  isAnomalyDetected,
  getAnomalyReason,
}
