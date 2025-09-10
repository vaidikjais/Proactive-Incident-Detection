// In-memory simulation state
let simulationState = {
  isActive: false,
  startTime: null,
  anomalyCount: 0
}

export default function handler(req, res) {
  if (req.method === 'POST') {
    const { action } = req.body

    if (action === 'start') {
      simulationState = {
        isActive: true,
        startTime: new Date().toISOString(),
        anomalyCount: 0
      }
      res.status(200).json({
        success: true,
        message: 'Simulation started',
        state: simulationState
      })
    } else if (action === 'stop') {
      simulationState = {
        isActive: false,
        startTime: null,
        anomalyCount: simulationState.anomalyCount
      }
      res.status(200).json({
        success: true,
        message: 'Simulation stopped',
        state: simulationState
      })
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid action. Use "start" or "stop"'
      })
    }
  } else if (req.method === 'GET') {
    res.status(200).json({
      success: true,
      state: simulationState
    })
  } else {
    res.setHeader('Allow', ['GET', 'POST'])
    res.status(405).json({
      success: false,
      message: 'Method not allowed'
    })
  }
}

