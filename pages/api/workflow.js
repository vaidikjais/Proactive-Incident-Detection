const WORKFLOW_URL = process.env.WORKFLOW_URL || 'http://localhost:3003'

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
    // Get all workflow incidents from the workflow service
    const response = await fetch(`${WORKFLOW_URL}/incidents`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Add timeout to prevent hanging
      signal: AbortSignal.timeout(5000),
    })

    if (!response.ok) {
      throw new Error(
        `Workflow service responded with status: ${response.status}`
      )
    }

    const data = await response.json()

    // Transform the data to match the expected frontend format
    const transformedIncidents =
      data.incidents?.map((incident) => ({
        id: incident.id,
        decision_id: incident.decision_id,
        incident_id: incident.incident_id,
        action: incident.action,
        confidence: Math.round(incident.confidence * 100),
        rationale: incident.rationale,
        source: incident.source,
        status: incident.status,
        created_at: incident.created_at,
        processed_at: incident.processed_at,
        suggested_messages: incident.suggested_messages,
        tool_calls: incident.tool_calls,
      })) || []

    res.status(200).json({
      incidents: transformedIncidents,
      stats: data.stats,
      total: data.total || 0,
    })
  } catch (error) {
    console.error('Error fetching incidents from workflow:', error)

    // Return fallback data if workflow is unavailable
    res.status(200).json({
      incidents: [],
      stats: { total_received: 0 },
      total: 0,
      error: 'Workflow service unavailable',
      fallback: true,
    })
  }
}
