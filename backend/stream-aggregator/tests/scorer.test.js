/**
 * Tests for scorer module
 */

const axios = require('axios')
const {
  sendFeatureVector,
  isAnomalyDetected,
  getAnomalyReason,
} = require('../src/scorer')

// Mock axios
jest.mock('axios')
const mockedAxios = axios

describe('Scorer Module', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('sendFeatureVector', () => {
    test('should send features and return score on success', async () => {
      const mockResponse = {
        status: 200,
        data: { score: 0.9 },
      }

      mockedAxios.post.mockResolvedValue(mockResponse)

      const features = {
        total_txns: 10,
        failure_rate: 0.3,
        avg_latency_ms: 150,
        p95_latency_ms: 300,
        unique_customers: 5,
      }

      const result = await sendFeatureVector(features)

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'http://localhost:8000/score',
        {
          features: features,
          timestamp: expect.any(String),
        },
        {
          timeout: 5000,
          headers: {
            'Content-Type': 'application/json',
          },
        }
      )

      expect(result).toEqual({ score: 0.9 })
    })

    test('should return null on connection error', async () => {
      const error = new Error('Connection refused')
      error.code = 'ECONNREFUSED'
      mockedAxios.post.mockRejectedValue(error)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })

    test('should return null on timeout', async () => {
      const error = new Error('Timeout')
      error.code = 'ETIMEDOUT'
      mockedAxios.post.mockRejectedValue(error)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })

    test('should return null on HTTP error response', async () => {
      const error = new Error('Server Error')
      error.response = {
        status: 500,
        statusText: 'Internal Server Error',
      }
      mockedAxios.post.mockRejectedValue(error)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })

    test('should return null on invalid score response', async () => {
      const mockResponse = {
        status: 200,
        data: { score: 'invalid' }, // Not a number
      }

      mockedAxios.post.mockResolvedValue(mockResponse)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })

    test('should return null on score out of range', async () => {
      const mockResponse = {
        status: 200,
        data: { score: 1.5 }, // Out of range [0, 1]
      }

      mockedAxios.post.mockResolvedValue(mockResponse)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })

    test('should return null on unexpected response format', async () => {
      const mockResponse = {
        status: 200,
        data: { anomaly: true }, // Missing score field
      }

      mockedAxios.post.mockResolvedValue(mockResponse)

      const features = { total_txns: 10, failure_rate: 0.3 }
      const result = await sendFeatureVector(features)

      expect(result).toBeNull()
    })
  })

  describe('isAnomalyDetected', () => {
    test('should detect anomaly when score exceeds threshold', () => {
      const scoreResult = { score: 0.9 }
      const failureRate = 0.2

      const isAnomaly = isAnomalyDetected(scoreResult, failureRate)

      expect(isAnomaly).toBe(true)
    })

    test('should not detect anomaly when score below threshold', () => {
      const scoreResult = { score: 0.5 }
      const failureRate = 0.2

      const isAnomaly = isAnomalyDetected(scoreResult, failureRate)

      expect(isAnomaly).toBe(false)
    })

    test('should use fallback threshold when ML unavailable and failure rate high', () => {
      const scoreResult = null // ML unavailable
      const failureRate = 0.6 // Above fallback threshold

      const isAnomaly = isAnomalyDetected(scoreResult, failureRate)

      expect(isAnomaly).toBe(true)
    })

    test('should not detect anomaly when ML unavailable and failure rate low', () => {
      const scoreResult = null // ML unavailable
      const failureRate = 0.3 // Below fallback threshold

      const isAnomaly = isAnomalyDetected(scoreResult, failureRate)

      expect(isAnomaly).toBe(false)
    })

    test('should handle edge case with exact threshold values', () => {
      const scoreResult = { score: 0.85 } // Exact threshold
      const failureRate = 0.5 // Exact fallback threshold

      const isAnomaly = isAnomalyDetected(scoreResult, failureRate)

      expect(isAnomaly).toBe(true)
    })
  })

  describe('getAnomalyReason', () => {
    test('should return ML-based reason when score available', () => {
      const scoreResult = { score: 0.9 }
      const failureRate = 0.2

      const reason = getAnomalyReason(scoreResult, failureRate)

      expect(reason).toBe('ML score 0.9 >= threshold 0.85')
    })

    test('should return fallback reason when ML unavailable', () => {
      const scoreResult = null
      const failureRate = 0.6

      const reason = getAnomalyReason(scoreResult, failureRate)

      expect(reason).toBe(
        'ML unavailable, failure rate 0.6 > fallback threshold 0.5'
      )
    })

    test('should handle edge case with exact threshold', () => {
      const scoreResult = { score: 0.85 }
      const failureRate = 0.3

      const reason = getAnomalyReason(scoreResult, failureRate)

      expect(reason).toBe('ML score 0.85 >= threshold 0.85')
    })
  })
})
