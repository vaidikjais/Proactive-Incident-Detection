/**
 * Real-time Anomaly Chart Component
 * Connects to WebSocket and displays transaction metrics
 */

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { Activity, AlertTriangle, TrendingUp } from 'lucide-react'
import { createWebSocketConnection } from '../lib/backend'

const AnomalyChart = ({ isSimulating, onDataUpdate, className = '' }) => {
  const [chartData, setChartData] = useState([])
  const [isConnected, setIsConnected] = useState(false)
  const [connectionError, setConnectionError] = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)
  const [anomalyMode, setAnomalyMode] = useState(false)

  const wsRef = useRef(null)
  const dataBufferRef = useRef([])
  const updateIntervalRef = useRef(null)

  // Circular buffer to maintain last 60 data points
  const addToBuffer = useCallback((newData) => {
    dataBufferRef.current.push(newData)
    if (dataBufferRef.current.length > 60) {
      dataBufferRef.current.shift()
    }
  }, [])

  // Throttled chart update (max 1 update per second)
  const updateChart = useCallback(() => {
    setChartData([...dataBufferRef.current])
    setLastUpdate(new Date())
  }, [])

  // WebSocket message handler
  const handleWebSocketMessage = useCallback(
    (message) => {
      if (message.type === 'welcome') {
        console.log('WebSocket connected:', message.message)
        setIsConnected(true)
        setConnectionError(null)
        return
      }

      if (message.type === 'transaction') {
        const transaction = message.data
        const isAnomaly = message.mode === 'anomaly'

        setAnomalyMode(isAnomaly)

        // Create chart data point
        const dataPoint = {
          timestamp: new Date(transaction.timestamp).getTime(),
          time: new Date(transaction.timestamp).toLocaleTimeString(),
          latency: transaction.latency_ms,
          amount: transaction.amount,
          status: transaction.status,
          isAnomaly: isAnomaly,
          customer: transaction.customer_id,
          region: transaction.region,
        }

        addToBuffer(dataPoint)
        onDataUpdate?.(dataPoint)
      }
    },
    [addToBuffer, onDataUpdate]
  )

  // WebSocket error handler
  const handleWebSocketError = useCallback((error) => {
    console.error('WebSocket error:', error)
    setConnectionError('WebSocket connection failed')
    setIsConnected(false)
  }, [])

  // WebSocket open handler
  const handleWebSocketOpen = useCallback(() => {
    console.log('WebSocket connection opened')
    setIsConnected(true)
    setConnectionError(null)
  }, [])

  // Initialize WebSocket connection
  useEffect(() => {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001/ws'

    try {
      wsRef.current = createWebSocketConnection(
        wsUrl,
        handleWebSocketMessage,
        handleWebSocketError,
        handleWebSocketOpen
      )
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error)
      setConnectionError('Failed to connect to WebSocket')
    }

    // Set up throttled chart updates
    updateIntervalRef.current = setInterval(updateChart, 1000)

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current)
      }
    }
  }, [
    handleWebSocketMessage,
    handleWebSocketError,
    handleWebSocketOpen,
    updateChart,
  ])

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-gray-800 border border-gray-600 rounded-lg p-3 shadow-lg">
          <p className="text-white font-medium">{`Time: ${label}`}</p>
          <p className="text-blue-400">{`Latency: ${data.latency}ms`}</p>
          <p className="text-green-400">{`Amount: ₹${data.amount.toLocaleString()}`}</p>
          <p className="text-gray-300">{`Status: ${data.status}`}</p>
          <p className="text-gray-300">{`Customer: ${data.customer}`}</p>
          {data.isAnomaly && (
            <p className="text-red-400 font-medium">⚠️ Anomaly Detected</p>
          )}
        </div>
      )
    }
    return null
  }

  const getStatusColor = () => {
    if (anomalyMode) return 'bg-red-500'
    if (isConnected) return 'bg-green-500'
    return 'bg-gray-400'
  }

  const getStatusText = () => {
    if (anomalyMode) return 'Anomaly Mode'
    if (isConnected) return 'Connected'
    return 'Disconnected'
  }

  return (
    <Card className={`border-0 shadow-lg ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Real-time Anomaly Detection
          </div>
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${getStatusColor()} ${anomalyMode ? 'animate-pulse' : ''}`}
            />
            <Badge
              variant={
                anomalyMode
                  ? 'destructive'
                  : isConnected
                    ? 'default'
                    : 'outline'
              }
              className={
                anomalyMode
                  ? 'bg-red-600'
                  : isConnected
                    ? 'bg-green-600'
                    : 'border-gray-600 text-gray-400'
              }
            >
              {getStatusText()}
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Connection Status */}
        {connectionError && (
          <div className="mb-4 p-3 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Connection Issue</span>
            </div>
            <p className="text-sm text-yellow-300 mt-1">
              {connectionError} — Switching to polling mode
            </p>
          </div>
        )}

        {/* Chart */}
        <div className="h-80 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-400">
              <div className="text-center">
                <TrendingUp className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>Waiting for transaction data...</p>
                <p className="text-sm">
                  Start simulation to see real-time metrics
                </p>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis
                  dataKey="time"
                  stroke="#9CA3AF"
                  fontSize={12}
                  tick={{ fill: '#9CA3AF' }}
                />
                <YAxis
                  stroke="#9CA3AF"
                  fontSize={12}
                  tick={{ fill: '#9CA3AF' }}
                  label={{
                    value: 'Latency (ms)',
                    angle: -90,
                    position: 'insideLeft',
                    style: { textAnchor: 'middle', fill: '#9CA3AF' },
                  }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#2563EB"
                  strokeWidth={2}
                  dot={{ fill: '#2563EB', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, stroke: '#2563EB', strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Chart Info */}
        <div className="mt-4 flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-4">
            <span>Data Points: {chartData.length}</span>
            {lastUpdate && (
              <span>Last Update: {lastUpdate.toLocaleTimeString()}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-blue-500 rounded-full" />
            <span>Transaction Latency</span>
          </div>
        </div>

        {/* Anomaly Indicator */}
        {anomalyMode && (
          <div className="mt-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Anomaly Detected</span>
            </div>
            <p className="text-sm text-red-300 mt-1">
              System is experiencing unusual transaction patterns
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default AnomalyChart
