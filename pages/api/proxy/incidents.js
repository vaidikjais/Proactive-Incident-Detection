/**
 * Proxy for incidents endpoint with fallback logic
 */

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const workflowUrl =
      process.env.NEXT_PUBLIC_WORKFLOW_BASE || 'http://localhost:3003'
    const streamAggregatorUrl =
      process.env.NEXT_PUBLIC_STREAM_AGGREGATOR_BASE || 'http://localhost:3002'

    // Try workflow first
    try {
      const response = await fetch(`${workflowUrl}/incidents`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(3000),
      })

      if (response.ok) {
        const data = await response.json()
        return res.status(200).json(data)
      }
    } catch (error) {
      console.log('Workflow unavailable, trying stream aggregator fallback')
    }

    // Fallback to stream aggregator
    const response = await fetch(`${streamAggregatorUrl}/incidents`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(3000),
    })

    if (!response.ok) {
      throw new Error(`Stream aggregator responded with ${response.status}`)
    }

    const data = await response.json()
    res.status(200).json(data)
  } catch (error) {
    console.error('Proxy error for incidents:', error)
    res.status(500).json({
      error: 'Failed to fetch incidents',
      message: error.message,
    })
  }
}
