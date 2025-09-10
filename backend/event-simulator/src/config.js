/**
 * Configuration for Event Simulator service
 */

// Server configuration
const PORT = process.env.PORT || 3001
const WS_PATH = '/ws'

// Event timing configuration
const normalEventInterval = 2000 // 2 seconds between normal events
const anomalyEventInterval = 500 // 0.5 seconds between anomaly events

// Demo configuration
const demo = {
  enabled: true,
  defaultDurationMs: 30000, // 30 seconds default anomaly duration
}

// Customer data for transaction generation
const customers = [
  {
    id: 'CUST001',
    name: 'Acme Corp',
    region: 'us-east',
    dueDate: '2024-02-15',
    payment_method: 'credit_card',
  },
  {
    id: 'CUST002',
    name: 'TechStart Inc',
    region: 'us-west',
    dueDate: '2024-02-20',
    payment_method: 'bank_transfer',
  },
  {
    id: 'CUST003',
    name: 'Global Solutions',
    region: 'eu-central',
    dueDate: '2024-02-18',
    payment_method: 'credit_card',
  },
  {
    id: 'CUST004',
    name: 'DataFlow Systems',
    region: 'us-east',
    dueDate: '2024-02-22',
    payment_method: 'paypal',
  },
  {
    id: 'CUST005',
    name: 'CloudTech Ltd',
    region: 'ap-southeast',
    dueDate: '2024-02-25',
    payment_method: 'bank_transfer',
  },
  {
    id: 'CUST006',
    name: 'Innovation Hub',
    region: 'eu-west',
    dueDate: '2024-02-28',
    payment_method: 'credit_card',
  },
  {
    id: 'CUST007',
    name: 'Future Dynamics',
    region: 'us-west',
    dueDate: '2024-03-01',
    payment_method: 'paypal',
  },
  {
    id: 'CUST008',
    name: 'NextGen Analytics',
    region: 'ap-northeast',
    dueDate: '2024-03-05',
    payment_method: 'bank_transfer',
  },
]

// Status distribution for normal operations (mostly successful)
const normalStatusDistribution = {
  success: 0.85, // 85% success rate
  pending: 0.1, // 10% pending
  failed: 0.05, // 5% failed
}

// Status distribution for anomaly conditions (more failures)
const anomalyStatusDistribution = {
  success: 0.4, // 40% success rate
  pending: 0.2, // 20% pending
  failed: 0.4, // 40% failed
}

// Latency ranges (in milliseconds)
const latencyRanges = {
  normal: { min: 50, max: 300 }, // Normal: 50-300ms
  anomaly: { min: 1000, max: 5000 }, // Anomaly: 1-5 seconds
}

// Error codes for failed transactions
const errorCodes = [
  'TIMEOUT',
  'INVALID_PAYMENT_METHOD',
  'INSUFFICIENT_FUNDS',
  'NETWORK_ERROR',
  'SERVICE_UNAVAILABLE',
  'AUTHENTICATION_FAILED',
  'RATE_LIMIT_EXCEEDED',
  'DATABASE_CONNECTION_ERROR',
]

module.exports = {
  PORT,
  WS_PATH,
  normalEventInterval,
  anomalyEventInterval,
  demo,
  customers,
  normalStatusDistribution,
  anomalyStatusDistribution,
  latencyRanges,
  errorCodes,
}
