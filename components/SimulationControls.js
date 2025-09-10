/**
 * Simulation Controls Component
 * Handles start/stop anomaly simulation with optimistic UI
 */

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Play, Square, Activity, AlertTriangle } from 'lucide-react'
import { startAnomaly, stopAnomaly } from '../lib/backend'

const SimulationControls = ({ onSimulationChange, className = '' }) => {
  const [isSimulating, setIsSimulating] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [lastAction, setLastAction] = useState(null)

  const handleStartSimulation = async () => {
    setIsLoading(true)
    setError(null)
    setLastAction('Starting simulation...')

    try {
      // Optimistic UI update
      setIsSimulating(true)
      onSimulationChange?.(true)

      // Call backend
      const result = await startAnomaly(20000) // 20 seconds default

      setLastAction(`Simulation started for ${result.duration_ms / 1000}s`)
      console.log('Simulation started:', result)
    } catch (error) {
      console.error('Failed to start simulation:', error)
      setError(error.message)
      setIsSimulating(false)
      onSimulationChange?.(false)
      setLastAction('Failed to start simulation')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStopSimulation = async () => {
    setIsLoading(true)
    setError(null)
    setLastAction('Stopping simulation...')

    try {
      // Optimistic UI update
      setIsSimulating(false)
      onSimulationChange?.(false)

      // Call backend
      const result = await stopAnomaly()

      setLastAction('Simulation stopped')
      console.log('Simulation stopped:', result)
    } catch (error) {
      console.error('Failed to stop simulation:', error)
      setError(error.message)
      setIsSimulating(true) // Revert optimistic update
      onSimulationChange?.(true)
      setLastAction('Failed to stop simulation')
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusColor = () => {
    if (isSimulating) return 'bg-green-500'
    if (error) return 'bg-red-500'
    return 'bg-gray-400'
  }

  const getStatusText = () => {
    if (isSimulating) return 'Simulation Active'
    if (error) return 'Error'
    return 'Idle'
  }

  return (
    <Card className={`border-0 shadow-lg ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Activity className="w-5 h-5" />
          Simulation Controls
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status Display */}
        <div className="flex items-center justify-between p-4 bg-gray-800 rounded-lg">
          <div className="flex items-center gap-3">
            <div
              className={`w-3 h-3 rounded-full ${getStatusColor()} ${isSimulating ? 'animate-pulse' : ''}`}
            />
            <div>
              <h4 className="font-medium text-white">{getStatusText()}</h4>
              <p className="text-sm text-gray-400">
                {isSimulating
                  ? 'Simulating system anomalies and AI responses'
                  : 'Click to start simulating system anomalies'}
              </p>
            </div>
          </div>
          <Badge
            variant={isSimulating ? 'default' : 'outline'}
            className={
              isSimulating
                ? 'bg-green-600 text-white'
                : 'border-gray-600 text-gray-400'
            }
          >
            {isSimulating ? 'Active' : 'Idle'}
          </Badge>
        </div>

        {/* Control Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={handleStartSimulation}
            disabled={isSimulating || isLoading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
          >
            <Play className="w-4 h-4 mr-2" />
            {isLoading && lastAction === 'Starting simulation...'
              ? 'Starting...'
              : 'Start Simulation'}
          </Button>

          <Button
            onClick={handleStopSimulation}
            disabled={!isSimulating || isLoading}
            variant="destructive"
            className="flex-1 disabled:opacity-50"
          >
            <Square className="w-4 h-4 mr-2" />
            {isLoading && lastAction === 'Stopping simulation...'
              ? 'Stopping...'
              : 'Stop Simulation'}
          </Button>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Error</span>
            </div>
            <p className="text-sm text-red-300 mt-1">{error}</p>
          </div>
        )}

        {/* Last Action Display */}
        {lastAction && !error && (
          <div className="p-3 bg-blue-900/20 border border-blue-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-blue-400">
              <Activity className="w-4 h-4" />
              <span className="text-sm font-medium">Status</span>
            </div>
            <p className="text-sm text-blue-300 mt-1">{lastAction}</p>
          </div>
        )}

        {/* Active Simulation Indicator */}
        {isSimulating && (
          <div className="p-4 bg-green-900/20 border border-green-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-green-400">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-sm font-medium">Simulation Active</span>
            </div>
            <p className="text-sm text-green-300 mt-1">
              AI agents are monitoring and responding to simulated anomalies
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default SimulationControls
