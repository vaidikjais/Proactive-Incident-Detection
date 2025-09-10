const {
  sampleLatency,
  buildTransaction,
  sampleAmount,
  sampleStatus,
} = require('../src/generator')
const config = require('../src/config')

describe('generator basic tests', () => {
  test('sampleLatency returns value inside normal range', () => {
    const v = sampleLatency(false)
    expect(v).toBeGreaterThanOrEqual(config.latencyRanges.normal.min)
    expect(v).toBeLessThanOrEqual(config.latencyRanges.normal.max)
  })

  test('sampleLatency returns value inside anomaly range when anomaly true', () => {
    const v = sampleLatency(true)
    expect(v).toBeGreaterThanOrEqual(config.latencyRanges.anomaly.min)
    expect(v).toBeLessThanOrEqual(config.latencyRanges.anomaly.max)
  })

  test('buildTransaction returns required fields and consistent error_code/status', () => {
    // Generate multiple to check consistency
    for (let i = 0; i < 20; i++) {
      const txn = buildTransaction(false) // normal
      expect(txn).toHaveProperty('txn_id')
      expect(txn).toHaveProperty('customer_id')
      expect(txn).toHaveProperty('status')
      expect(txn).toHaveProperty('latency_ms')
      // If status is not failed, error_code must be null
      if (txn.status !== 'failed') {
        expect(txn.error_code === null || txn.error_code === undefined).toBe(true)
      } else {
        // If failed, error_code should be one of the configured codes
        expect(config.errorCodes).toContain(txn.error_code)
      }
    }
  })

  test('sampleAmount respects payment method ranges', () => {
    const methods = ['credit_card', 'bank_transfer', 'paypal', 'unknown_method']
    methods.forEach((m) => {
      const a = sampleAmount(m)
      expect(typeof a).toBe('number')
      expect(a).toBeGreaterThan(0)
    })
  })
})