/**
 * Tests for windowing module
 */

const {
  computeFeatures,
  filterTransactionsByWindow,
} = require('../src/windowing')

describe('Windowing Module', () => {
  describe('computeFeatures', () => {
    test('should handle empty transaction array', () => {
      const features = computeFeatures([])

      expect(features).toEqual({
        total_txns: 0,
        failure_rate: 0,
        avg_latency_ms: 0,
        p95_latency_ms: 0,
        error_code_counts: {},
        error_code_entropy: 0,
        unique_customers: 0,
        sample_transactions: [],
      })
    })

    test('should handle null/undefined input', () => {
      const features = computeFeatures(null)

      expect(features.total_txns).toBe(0)
      expect(features.failure_rate).toBe(0)
      expect(features.avg_latency_ms).toBe(0)
    })

    test('should compute basic features correctly', () => {
      const transactions = [
        {
          txn_id: 'TXN_001',
          customer_id: 'CUST_001',
          status: 'success',
          error_code: null,
          latency_ms: 100,
          timestamp: '2024-01-15T10:00:00.000Z',
        },
        {
          txn_id: 'TXN_002',
          customer_id: 'CUST_002',
          status: 'failed',
          error_code: 'TIMEOUT',
          latency_ms: 200,
          timestamp: '2024-01-15T10:00:01.000Z',
        },
        {
          txn_id: 'TXN_003',
          customer_id: 'CUST_001',
          status: 'success',
          error_code: null,
          latency_ms: 150,
          timestamp: '2024-01-15T10:00:02.000Z',
        },
      ]

      const features = computeFeatures(transactions)

      expect(features.total_txns).toBe(3)
      expect(features.failure_rate).toBe(1 / 3) // 1 failed out of 3
      expect(features.avg_latency_ms).toBe(150) // (100 + 200 + 150) / 3
      expect(features.unique_customers).toBe(2) // CUST_001 and CUST_002
      expect(features.error_code_counts).toEqual({ TIMEOUT: 1 })
      expect(features.sample_transactions).toHaveLength(3)
    })

    test('should compute p95 latency correctly', () => {
      const transactions = Array.from({ length: 20 }, (_, i) => ({
        txn_id: `TXN_${i}`,
        customer_id: `CUST_${i}`,
        status: 'success',
        error_code: null,
        latency_ms: i * 10, // 0, 10, 20, ..., 190
        timestamp: `2024-01-15T10:00:${i.toString().padStart(2, '0')}.000Z`,
      }))

      const features = computeFeatures(transactions)

      // P95 of [0, 10, 20, ..., 190] should be around 180.5
      expect(features.p95_latency_ms).toBeCloseTo(180.5, 1)
    })

    test('should compute error code entropy correctly', () => {
      const transactions = [
        {
          txn_id: 'TXN_001',
          customer_id: 'CUST_001',
          status: 'failed',
          error_code: 'TIMEOUT',
          latency_ms: 100,
          timestamp: '2024-01-15T10:00:00.000Z',
        },
        {
          txn_id: 'TXN_002',
          customer_id: 'CUST_002',
          status: 'failed',
          error_code: 'TIMEOUT',
          latency_ms: 200,
          timestamp: '2024-01-15T10:00:01.000Z',
        },
        {
          txn_id: 'TXN_003',
          customer_id: 'CUST_003',
          status: 'failed',
          error_code: 'NETWORK_ERROR',
          latency_ms: 300,
          timestamp: '2024-01-15T10:00:02.000Z',
        },
      ]

      const features = computeFeatures(transactions)

      expect(features.error_code_counts).toEqual({
        TIMEOUT: 2,
        NETWORK_ERROR: 1,
      })

      // Entropy should be > 0 for mixed error codes
      expect(features.error_code_entropy).toBeGreaterThan(0)
    })

    test('should limit sample transactions to MAX_SAMPLE_TRANSACTIONS', () => {
      const transactions = Array.from({ length: 10 }, (_, i) => ({
        txn_id: `TXN_${i}`,
        customer_id: `CUST_${i}`,
        status: 'success',
        error_code: null,
        latency_ms: 100,
        timestamp: `2024-01-15T10:00:${i.toString().padStart(2, '0')}.000Z`,
      }))

      const features = computeFeatures(transactions)

      expect(features.sample_transactions).toHaveLength(5) // MAX_SAMPLE_TRANSACTIONS
      expect(features.sample_transactions[0].txn_id).toBe('TXN_9') // Most recent first
    })

    test('should handle transactions with missing latency', () => {
      const transactions = [
        {
          txn_id: 'TXN_001',
          customer_id: 'CUST_001',
          status: 'success',
          error_code: null,
          latency_ms: null,
          timestamp: '2024-01-15T10:00:00.000Z',
        },
        {
          txn_id: 'TXN_002',
          customer_id: 'CUST_002',
          status: 'success',
          error_code: null,
          latency_ms: 100,
          timestamp: '2024-01-15T10:00:01.000Z',
        },
      ]

      const features = computeFeatures(transactions)

      expect(features.avg_latency_ms).toBe(100) // Only one valid latency
      expect(features.p95_latency_ms).toBe(100)
    })
  })

  describe('filterTransactionsByWindow', () => {
    test('should filter transactions by time window', () => {
      const transactions = [
        { txn_id: 'TXN_001', timestamp: '2024-01-15T10:00:00.000Z' },
        { txn_id: 'TXN_002', timestamp: '2024-01-15T10:00:05.000Z' },
        { txn_id: 'TXN_003', timestamp: '2024-01-15T10:00:10.000Z' },
        { txn_id: 'TXN_004', timestamp: '2024-01-15T10:00:15.000Z' },
      ]

      const windowStart = new Date('2024-01-15T10:00:05.000Z').getTime()
      const windowEnd = new Date('2024-01-15T10:00:10.000Z').getTime()

      const filtered = filterTransactionsByWindow(
        transactions,
        windowStart,
        windowEnd
      )

      expect(filtered).toHaveLength(2)
      expect(filtered[0].txn_id).toBe('TXN_002')
      expect(filtered[1].txn_id).toBe('TXN_003')
    })

    test('should handle empty transaction array', () => {
      const filtered = filterTransactionsByWindow([], 0, 1000)
      expect(filtered).toHaveLength(0)
    })

    test('should handle window with no matching transactions', () => {
      const transactions = [
        { txn_id: 'TXN_001', timestamp: '2024-01-15T10:00:00.000Z' },
        { txn_id: 'TXN_002', timestamp: '2024-01-15T10:00:05.000Z' },
      ]

      const windowStart = new Date('2024-01-15T10:00:10.000Z').getTime()
      const windowEnd = new Date('2024-01-15T10:00:15.000Z').getTime()

      const filtered = filterTransactionsByWindow(
        transactions,
        windowStart,
        windowEnd
      )
      expect(filtered).toHaveLength(0)
    })
  })
})
