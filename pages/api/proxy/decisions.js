/**
 * Proxy for Reasoner decisions endpoint to handle CORS
 */

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const reasonerUrl =
      process.env.NEXT_PUBLIC_REASONER_BASE || 'http://localhost:5000'
    const response = await fetch(`${reasonerUrl}/decisions`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      throw new Error(`Reasoner responded with ${response.status}`)
    }

    const data = await response.json()
    res.status(200).json(data)
  } catch (error) {
    console.error('Proxy error for decisions:', error)
    res.status(500).json({
      error: 'Failed to fetch decisions',
      message: error.message,
    })
  }
}
