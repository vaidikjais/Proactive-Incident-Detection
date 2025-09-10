const REASONER_URL = process.env.REASONER_URL || 'http://localhost:5000'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET'])
    res.status(405).json({
      success: false,
      message: 'Method not allowed',
    })
    return
  }

  try {
    // Get all decisions from the reasoner service
    const response = await fetch(`${REASONER_URL}/decisions`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      throw new Error(
        `Reasoner service responded with status: ${response.status}`
      )
    }

    const data = await response.json()

    // Transform the data to match the expected frontend format
    const transformedDecisions =
      data.decisions?.map((decision) => ({
        id: decision.id,
        status:
          decision.action === 'escalate'
            ? 'CRITICAL'
            : decision.action === 'notify'
              ? 'WARNING'
              : 'RESOLVED',
        confidence: Math.round(decision.confidence * 100),
        analysis: decision.rationale,
        recommendations: decision.suggested_messages?.[0]?.variables || [],
        actions:
          decision.suggested_messages?.[0]?.buttons?.map((btn) => ({
            type: btn.type?.toUpperCase() || 'ACTION',
            description: btn.title || btn.payload || 'Action',
          })) || [],
        timestamp: decision.created_at,
        source: decision.source,
        cohort_query: decision.cohort_query,
        cohort_count: decision.cohort_count,
        tool_calls: decision.genai_metadata?.tool_calls || null,
      })) || []

    res.status(200).json({
      decisions: transformedDecisions,
      stats: data.stats,
      total: data.total || 0,
    })
  } catch (error) {
    console.error('Error fetching decisions from reasoner:', error)

    // Return fallback data if reasoner is unavailable
    res.status(200).json({
      decisions: [],
      stats: { total_decisions: 0 },
      total: 0,
      error: 'Reasoner service unavailable',
      fallback: true,
    })
  }
}
