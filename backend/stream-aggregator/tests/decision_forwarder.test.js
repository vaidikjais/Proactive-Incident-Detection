/**
 * Tests for decision_forwarder.js
 */

const axios = require('axios')
const {
  callReasonerAndForward,
  localFallback,
} = require('../src/decision_forwarder')

// Mock axios
jest.mock('axios')
const mockedAxios = axios

describe('decision_forwarder', () => {
  beforeEach(() => {
    // Clear the fallback store before each test
    localFallback.incidents = []
    jest.clearAllMocks()
  })

  describe('callReasonerAndForward', () => {
    const mockIncidentPayload = {
      id: 'INC_001',
      timestamp: '2024-01-01T10:00:00Z',
      features: {
        total_txns: 10,
        failure_rate: 0.6,
        avg_latency_ms: 2000,
        p95_latency_ms: 4000,
        error_code_counts: { TIMEOUT: 5 },
        error_code_entropy: 1.0,
        unique_customers: 8,
        sample_transactions: [],
      },
      score: 0.9,
      reason: 'High failure rate detected',
      sample_transactions: [],
      status: 'active',
    }

    const mockDecision = {
      id: 'DEC_001',
      incident_id: 'INC_001',
      action: 'escalate',
      confidence: 0.98,
      rationale: 'Critical failure rate detected',
      cohort_query: 'region:us-east',
      cohort_count: 5,
      suggested_messages: [],
      created_at: '2024-01-01T10:00:05Z',
      source: 'rule_based',
    }

    test('successfully calls reasoner and forwards to workflow', async () => {
      // Mock successful reasoner call
      mockedAxios.post
        .mockResolvedValueOnce({ data: mockDecision }) // Reasoner response
        .mockResolvedValueOnce({ data: { ok: true } }) // Workflow response

      const result = await callReasonerAndForward(mockIncidentPayload)

      expect(result).toEqual(mockDecision)
      expect(mockedAxios.post).toHaveBeenCalledTimes(2)

      // Check reasoner call
      expect(mockedAxios.post).toHaveBeenNthCalledWith(
        1,
        'http://localhost:5000/reason',
        mockIncidentPayload,
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Idempotency-Key': expect.stringMatching(/^idemp-INC_001$/),
          }),
          timeout: 2000,
        })
      )

      // Check workflow call
      expect(mockedAxios.post).toHaveBeenNthCalledWith(
        2,
        'http://localhost:3003/incidents',
        { decision: mockDecision, incident: mockIncidentPayload },
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/json',
            'Idempotency-Key': expect.stringMatching(/^idemp-INC_001$/),
          }),
          timeout: 2000,
        })
      )

      // Should not store in fallback for successful case
      expect(localFallback.all()).toHaveLength(0)
    })

    test('handles reasoner failure and stores in fallback', async () => {
      // Mock reasoner failure
      mockedAxios.post.mockRejectedValueOnce(new Error('Reasoner unavailable'))

      const result = await callReasonerAndForward(mockIncidentPayload)

      expect(result).toBeNull()
      expect(mockedAxios.post).toHaveBeenCalledTimes(1)

      // Should store in fallback
      const fallbackItems = localFallback.all()
      expect(fallbackItems).toHaveLength(1)
      expect(fallbackItems[0]).toMatchObject({
        incident: mockIncidentPayload,
        reasonerError: 'Reasoner unavailable',
      })
    })

    test('handles workflow failure and stores in fallback', async () => {
      // Mock successful reasoner, failed workflow
      mockedAxios.post
        .mockResolvedValueOnce({ data: mockDecision })
        .mockRejectedValueOnce(new Error('Workflow unavailable'))

      const result = await callReasonerAndForward(mockIncidentPayload)

      expect(result).toEqual(mockDecision)
      expect(mockedAxios.post).toHaveBeenCalledTimes(2)

      // Should store in fallback with workflow error
      const fallbackItems = localFallback.all()
      expect(fallbackItems).toHaveLength(1)
      expect(fallbackItems[0]).toMatchObject({
        decision: mockDecision,
        incident: mockIncidentPayload,
        forwarded: false,
        wfError: 'Workflow unavailable',
      })
    })

    test('stores ignore decisions in fallback without forwarding', async () => {
      const ignoreDecision = { ...mockDecision, action: 'ignore' }

      // Mock successful reasoner call
      mockedAxios.post.mockResolvedValueOnce({ data: ignoreDecision })

      const result = await callReasonerAndForward(mockIncidentPayload)

      expect(result).toEqual(ignoreDecision)
      expect(mockedAxios.post).toHaveBeenCalledTimes(1) // Only reasoner call

      // Should store in fallback
      const fallbackItems = localFallback.all()
      expect(fallbackItems).toHaveLength(1)
      expect(fallbackItems[0]).toMatchObject({
        decision: ignoreDecision,
        incident: mockIncidentPayload,
        forwarded: false,
      })
    })

    test('uses custom URLs when provided in options', async () => {
      const customOpts = {
        reasonerUrl: 'http://custom-reasoner:5000/reason',
        workflowUrl: 'http://custom-workflow:3003/incidents',
      }

      mockedAxios.post
        .mockResolvedValueOnce({ data: mockDecision })
        .mockResolvedValueOnce({ data: { ok: true } })

      await callReasonerAndForward(mockIncidentPayload, customOpts)

      expect(mockedAxios.post).toHaveBeenNthCalledWith(
        1,
        customOpts.reasonerUrl,
        expect.any(Object),
        expect.any(Object)
      )
      expect(mockedAxios.post).toHaveBeenNthCalledWith(
        2,
        customOpts.workflowUrl,
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('localFallback', () => {
    test('stores and retrieves items correctly', () => {
      const item1 = { id: '1', data: 'test1' }
      const item2 = { id: '2', data: 'test2' }

      localFallback.push(item1)
      localFallback.push(item2)

      const allItems = localFallback.all()
      expect(allItems).toHaveLength(2)
      expect(allItems[0]).toEqual(item2) // Most recent first
      expect(allItems[1]).toEqual(item1)
    })

    test('limits storage to 300 items', () => {
      // Add 301 items
      for (let i = 0; i < 301; i++) {
        localFallback.push({ id: i, data: `test${i}` })
      }

      const allItems = localFallback.all()
      expect(allItems).toHaveLength(300)
      expect(allItems[0].id).toBe(300) // Most recent item
      expect(allItems[299].id).toBe(1) // Oldest remaining item
    })
  })
})
