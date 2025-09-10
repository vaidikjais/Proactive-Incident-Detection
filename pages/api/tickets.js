// Sample tickets data
const sampleTickets = [
  {
    id: 'INC-001',
    title: 'High CPU Usage Alert',
    description: 'CPU usage spiked to 150% on production servers. Multiple services affected.',
    priority: 'HIGH',
    service: 'Production',
    status: 'OPEN',
    timestamp: new Date(Date.now() - 300000).toISOString(), // 5 minutes ago
    assignee: 'AI Bot'
  },
  {
    id: 'INC-002',
    title: 'Database Connection Pool Exhaustion',
    description: 'Database connection pool is at 95% capacity. Response times degrading.',
    priority: 'MEDIUM',
    service: 'Database',
    status: 'IN_PROGRESS',
    timestamp: new Date(Date.now() - 180000).toISOString(), // 3 minutes ago
    assignee: 'AI Bot'
  },
  {
    id: 'INC-003',
    title: 'Payment Gateway Timeout',
    description: 'Payment processing service experiencing timeouts. Error rate at 12%.',
    priority: 'HIGH',
    service: 'Payments',
    status: 'OPEN',
    timestamp: new Date(Date.now() - 120000).toISOString(), // 2 minutes ago
    assignee: 'AI Bot'
  },
  {
    id: 'INC-004',
    title: 'Memory Leak Detected',
    description: 'Memory usage increasing steadily in user service. Potential memory leak.',
    priority: 'MEDIUM',
    service: 'User Service',
    status: 'RESOLVED',
    timestamp: new Date(Date.now() - 600000).toISOString(), // 10 minutes ago
    assignee: 'AI Bot'
  }
]

export default function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    res.status(405).json({
      success: false,
      message: 'Method not allowed'
    })
    return
  }

  // Return a subset of tickets, simulating dynamic ticket creation
  const numTickets = Math.min(2 + Math.floor(Math.random() * 3), sampleTickets.length)
  const selectedTickets = sampleTickets.slice(0, numTickets)
  
  // Add some randomness to timestamps to make it feel more dynamic
  const tickets = selectedTickets.map(ticket => ({
    ...ticket,
    timestamp: new Date(Date.now() - Math.random() * 600000).toISOString()
  }))

  res.status(200).json(tickets)
}

