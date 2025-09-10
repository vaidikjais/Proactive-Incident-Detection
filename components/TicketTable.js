/**
 * Ticket Table Component
 * Displays incidents with polling and actions
 */

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './ui/table'
import {
  AlertTriangle,
  Clock,
  CheckCircle,
  Eye,
  ExternalLink,
} from 'lucide-react'
import { getIncidents, formatCurrency, formatTimestamp } from '../lib/backend'

const TicketTable = ({ isSimulating, onIncidentSelect, className = '' }) => {
  const [incidents, setIncidents] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)

  // Poll for incidents when simulation is active
  useEffect(() => {
    if (!isSimulating) {
      setIncidents([])
      return
    }

    const fetchIncidents = async () => {
      setIsLoading(true)
      try {
        const data = await getIncidents()
        setIncidents(data.incidents || [])
        setError(null)
        setLastUpdate(new Date())
      } catch (error) {
        console.error('Failed to fetch incidents:', error)
        setError(error.message)
      } finally {
        setIsLoading(false)
      }
    }

    // Initial fetch
    fetchIncidents()

    // Poll every 4 seconds when simulating
    const interval = setInterval(fetchIncidents, 4000)
    return () => clearInterval(interval)
  }, [isSimulating])

  const getPriorityColor = (score) => {
    if (score >= 0.85) return 'destructive' // HIGH
    if (score >= 0.6) return 'secondary' // MEDIUM
    return 'outline' // LOW
  }

  const getPriorityText = (score) => {
    if (score >= 0.85) return 'HIGH'
    if (score >= 0.6) return 'MEDIUM'
    return 'LOW'
  }

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'open':
      case 'active':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'in_progress':
      case 'processing':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'resolved':
      case 'closed':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'open':
      case 'active':
        return 'text-red-400'
      case 'in_progress':
      case 'processing':
        return 'text-yellow-400'
      case 'resolved':
      case 'closed':
        return 'text-green-400'
      default:
        return 'text-gray-400'
    }
  }

  const handleViewIncident = (incident) => {
    onIncidentSelect?.(incident)
  }

  const handleGetStatus = (incident) => {
    // Mock deep link - in real implementation this would open customer portal
    const deepLink = `https://demo.tvscredit/pay/RETRY?txn=${incident.id}`
    console.log('Opening deep link:', deepLink)
    // For demo, just show an alert
    alert(`Demo: Would open customer portal at ${deepLink}`)
  }

  return (
    <Card className={`border-0 shadow-lg ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-white">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            Generated Tickets
            {isLoading && (
              <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
          {lastUpdate && (
            <span className="text-sm text-gray-400">
              Updated: {lastUpdate.toLocaleTimeString()}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {error && (
          <div className="mb-4 p-3 bg-red-900/20 border border-red-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-red-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">Error</span>
            </div>
            <p className="text-sm text-red-300 mt-1">{error}</p>
          </div>
        )}

        {incidents.length === 0 ? (
          <div className="text-center text-gray-400 py-8">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No tickets generated yet</p>
            <p className="text-sm">
              {isSimulating
                ? 'Incidents will appear here as anomalies are detected'
                : 'Start simulation to see incident tickets'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-gray-700">
                  <TableHead className="text-gray-300">ID</TableHead>
                  <TableHead className="text-gray-300">Customer</TableHead>
                  <TableHead className="text-gray-300">Issue</TableHead>
                  <TableHead className="text-gray-300">Priority</TableHead>
                  <TableHead className="text-gray-300">Status</TableHead>
                  <TableHead className="text-gray-300">Time</TableHead>
                  <TableHead className="text-gray-300">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {incidents.slice(0, 10).map((incident) => (
                  <TableRow
                    key={incident.id}
                    className="border-gray-700 hover:bg-gray-800/50"
                  >
                    <TableCell className="font-mono text-sm text-gray-300">
                      {incident.id?.substring(0, 12)}...
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-white">
                          {incident.customer_id || 'Unknown'}
                        </div>
                        <div className="text-sm text-gray-400">
                          {incident.region || 'N/A'}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium text-white">
                          {incident.reason || 'System Anomaly'}
                        </div>
                        {incident.score && (
                          <div className="text-sm text-gray-400">
                            Score: {(incident.score * 100).toFixed(1)}%
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={getPriorityColor(incident.score || 0.5)}
                        className={
                          getPriorityColor(incident.score || 0.5) ===
                          'destructive'
                            ? 'bg-red-600'
                            : getPriorityColor(incident.score || 0.5) ===
                                'secondary'
                              ? 'bg-yellow-600'
                              : 'bg-green-600'
                        }
                      >
                        {getPriorityText(incident.score || 0.5)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(incident.status)}
                        <span
                          className={`text-sm ${getStatusColor(incident.status)}`}
                        >
                          {incident.status || 'Active'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-gray-400">
                      {formatTimestamp(
                        incident.timestamp || incident.created_at
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleViewIncident(incident)}
                          className="h-8 px-2 text-xs border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleGetStatus(incident)}
                          className="h-8 px-2 text-xs border-gray-600 text-gray-300 hover:bg-gray-700"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Summary Stats */}
        {incidents.length > 0 && (
          <div className="mt-4 pt-4 border-t border-gray-700">
            <div className="flex items-center justify-between text-sm text-gray-400">
              <span>Total Incidents: {incidents.length}</span>
              <div className="flex gap-4">
                <span>
                  High Priority:{' '}
                  {incidents.filter((i) => (i.score || 0.5) >= 0.85).length}
                </span>
                <span>
                  Active:{' '}
                  {
                    incidents.filter(
                      (i) => (i.status || 'active').toLowerCase() === 'active'
                    ).length
                  }
                </span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default TicketTable
