import React, { useState, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import AnomalyChart from '../components/AnomalyChart'
import SimulationControls from '../components/SimulationControls'
import TicketTable from '../components/TicketTable'
import WhatsAppMock from '../components/WhatsAppMock'
import { getDecisions, getIncidents } from '../lib/backend'
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  Activity,
  AlertTriangle,
  Clock,
  CheckCircle,
  Square,
  Play,
} from 'lucide-react'

export default function AgentDashboard() {
  const [isSimulating, setIsSimulating] = useState(false)
  const [decisions, setDecisions] = useState([])
  const [incidents, setIncidents] = useState([])
  const [isLoadingDecisions, setIsLoadingDecisions] = useState(false)
  const [selectedIncident, setSelectedIncident] = useState(null)
  const [chartData, setChartData] = useState([])

  // Poll decisions and incidents
  useEffect(() => {
    let mounted = true
    const POLL_MS = 3000

    async function poll() {
      try {
        const [decisionsData, incidentsData] = await Promise.allSettled([
          getDecisions(),
          getIncidents(),
        ])

        if (!mounted) return

        if (decisionsData.status === 'fulfilled') {
          setDecisions(decisionsData.value.decisions || [])
        }

        if (incidentsData.status === 'fulfilled') {
          setIncidents(incidentsData.value.incidents || [])
        }
      } catch (e) {
        console.error('Polling error:', e)
      }
    }

    // Initial fetch
    poll()

    // Poll every 3 seconds
    const interval = setInterval(poll, POLL_MS)
    return () => {
      mounted = false
      clearInterval(interval)
    }
  }, [])

  const handleSimulationChange = (simulating) => {
    setIsSimulating(simulating)
  }

  const handleChartDataUpdate = (data) => {
    setChartData((prev) => [data, ...prev.slice(0, 59)]) // Keep last 60 points
  }

  const handleIncidentSelect = (incident) => {
    setSelectedIncident(incident)
    console.log('Selected incident:', incident)
  }

  const handleWhatsAppAction = (button, message) => {
    console.log('WhatsApp action:', button, message)
    // In a real implementation, this would trigger the actual action
    alert(`Demo: ${button.title} action triggered for ${message.decision.id}`)
  }

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'HIGH':
        return 'destructive'
      case 'MEDIUM':
        return 'secondary'
      case 'LOW':
        return 'outline'
      default:
        return 'outline'
    }
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'OPEN':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'IN_PROGRESS':
        return <Clock className="w-4 h-4 text-yellow-500" />
      case 'RESOLVED':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  return (
    <>
      <Head>
        <title>Agent Dashboard - Proactive Incident Detection</title>
        <meta
          name="description"
          content="AI Agent Dashboard for proactive incident detection"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-black">
        {/* Navigation */}
        <nav className="border-b border-gray-800 bg-black/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-4">
                <Link href="/">
                  <Button variant="ghost" size="sm">
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Home
                  </Button>
                </Link>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                    <Shield className="w-5 h-5 text-black" />
                  </div>
                  <span className="text-xl font-bold text-white">
                    Agent Dashboard
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Badge
                  variant={isSimulating ? 'destructive' : 'outline'}
                  className={isSimulating ? 'animate-pulse' : ''}
                >
                  <div
                    className={`w-2 h-2 rounded-full mr-2 ${isSimulating ? 'bg-red-500' : 'bg-gray-400'}`}
                  />
                  {isSimulating ? 'Simulating' : 'Idle'}
                </Badge>
                <Link href="/agent">
                  <Button className="bg-primary hover:bg-primary/90 text-black">
                    Go to Live Demo
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Chart and Controls */}
            <div className="lg:col-span-2 space-y-6">
              {/* Anomaly Chart */}
              <AnomalyChart
                isSimulating={isSimulating}
                onDataUpdate={handleChartDataUpdate}
              />

              {/* Simulation Controls */}
              <SimulationControls onSimulationChange={handleSimulationChange} />

              {/* Tickets Table */}
              <TicketTable
                isSimulating={isSimulating}
                onIncidentSelect={handleIncidentSelect}
              />
            </div>

            {/* Right Column - Decisions and WhatsApp */}
            <div className="space-y-6">
              {/* Decisions Card */}
              <Card className="border-0 shadow-lg">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-white">
                    <Activity className="w-5 h-5" />
                    AI Decisions
                    {isLoadingDecisions && (
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {decisions.length === 0 ? (
                    <div className="text-center text-gray-400 py-8">
                      <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>No decisions yet</p>
                      <p className="text-sm">
                        Start simulation to see AI decisions
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {decisions.slice(0, 5).map((decision) => (
                        <div
                          key={decision.id}
                          className="p-3 border border-gray-700 rounded-lg bg-gray-800"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <Badge
                              variant={
                                decision.action === 'escalate'
                                  ? 'destructive'
                                  : decision.action === 'notify'
                                    ? 'secondary'
                                    : 'outline'
                              }
                              className={
                                decision.action === 'escalate'
                                  ? 'bg-red-600'
                                  : decision.action === 'notify'
                                    ? 'bg-yellow-600'
                                    : 'bg-green-600'
                              }
                            >
                              {decision.action.toUpperCase()}
                            </Badge>
                            <span className="text-sm text-gray-400">
                              {Math.round((decision.confidence || 0) * 100)}%
                            </span>
                          </div>
                          <p className="text-sm text-gray-300 mb-2">
                            {decision.rationale}
                          </p>
                          <div className="flex items-center justify-between text-xs text-gray-500">
                            <span>{decision.source || 'rule-based'}</span>
                            <span>
                              {new Date(
                                decision.created_at
                              ).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* WhatsApp Mock */}
              <WhatsAppMock
                decisions={decisions}
                onAction={handleWhatsAppAction}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
