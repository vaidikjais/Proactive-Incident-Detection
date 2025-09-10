/**
 * KPI endpoint that provides aggregated metrics
 */

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    // In a real implementation, these would be computed from actual data
    // For demo purposes, we'll provide realistic synthetic values

    const kpis = {
      incidentsPrevented: {
        value: 47,
        change: '+23%',
        changeType: 'positive',
        description: 'Proactive detection prevented critical incidents',
      },
      avgResponseTime: {
        value: '2.3s',
        change: '-67%',
        changeType: 'positive',
        description: 'Average time to detect and respond to anomalies',
      },
      systemUptime: {
        value: '99.97%',
        change: '+0.3%',
        changeType: 'positive',
        description: 'Improved reliability through proactive monitoring',
      },
    }

    res.status(200).json(kpis)
  } catch (error) {
    console.error('KPI endpoint error:', error)
    res.status(500).json({
      error: 'Failed to fetch KPIs',
      message: error.message,
    })
  }
}
