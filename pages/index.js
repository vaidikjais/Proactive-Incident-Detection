import React, { useState, useEffect } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card'
import { Button } from '../components/ui/button'
import { Badge } from '../components/ui/badge'
import {
  Shield,
  Zap,
  TrendingUp,
  ArrowRight,
  CheckCircle,
  AlertTriangle,
  Clock,
  Users,
} from 'lucide-react'

export default function Home() {
  const [kpiMetrics, setKpiMetrics] = useState([
    {
      title: 'Incidents Prevented',
      value: '47',
      change: '+23%',
      changeType: 'positive',
      icon: Shield,
      description: 'Proactive detection prevented critical incidents',
    },
    {
      title: 'Response Time',
      value: '2.3s',
      change: '-67%',
      changeType: 'positive',
      icon: Zap,
      description: 'Average time to detect and respond to anomalies',
    },
    {
      title: 'System Uptime',
      value: '99.97%',
      change: '+0.3%',
      changeType: 'positive',
      icon: TrendingUp,
      description: 'Improved reliability through proactive monitoring',
    },
  ])

  // Fetch KPI data
  useEffect(() => {
    const fetchKPIs = async () => {
      try {
        const response = await fetch('/api/kpis')
        const data = await response.json()

        setKpiMetrics([
          {
            title: 'Incidents Prevented',
            value: data.incidentsPrevented.value.toString(),
            change: data.incidentsPrevented.change,
            changeType: data.incidentsPrevented.changeType,
            icon: Shield,
            description: data.incidentsPrevented.description,
          },
          {
            title: 'Response Time',
            value: data.avgResponseTime.value,
            change: data.avgResponseTime.change,
            changeType: data.avgResponseTime.changeType,
            icon: Zap,
            description: data.avgResponseTime.description,
          },
          {
            title: 'System Uptime',
            value: data.systemUptime.value,
            change: data.systemUptime.change,
            changeType: data.systemUptime.changeType,
            icon: TrendingUp,
            description: data.systemUptime.description,
          },
        ])
      } catch (error) {
        console.error('Failed to fetch KPIs:', error)
        // Keep default values on error
      }
    }

    fetchKPIs()
  }, [])

  const flowSteps = [
    {
      step: 1,
      title: 'Continuous Monitoring',
      description: 'AI agents monitor system metrics in real-time',
      icon: TrendingUp,
    },
    {
      step: 2,
      title: 'Anomaly Detection',
      description: 'Machine learning models identify unusual patterns',
      icon: AlertTriangle,
    },
    {
      step: 3,
      title: 'Intelligent Analysis',
      description: 'AI reasoner analyzes context and determines severity',
      icon: Zap,
    },
    {
      step: 4,
      title: 'Proactive Response',
      description: 'Automated actions and instant notifications',
      icon: CheckCircle,
    },
  ]

  return (
    <>
      <Head>
        <title>Proactive Incident Detection & Advisory</title>
        <meta
          name="description"
          content="AI-powered proactive incident detection and response system"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-black">
        {/* Navigation */}
        <nav className="border-b border-gray-800 bg-black/80 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <Shield className="w-5 h-5 text-black" />
                </div>
                <span className="text-xl font-bold text-white">IncidentAI</span>
              </div>
              <div className="flex items-center gap-4">
                <Badge
                  variant="outline"
                  className="text-yellow-400 border-yellow-400/30"
                >
                  <div className="w-2 h-2 bg-yellow-400 rounded-full mr-2" />
                  System Healthy
                </Badge>
                <Link href="/agent">
                  <Button className="bg-primary hover:bg-primary/90 text-black">
                    Live Demo
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Hero Section */}
        <section className="pt-20 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center">
              <Badge
                variant="secondary"
                className="mb-4 bg-yellow-400 text-black border-0"
              >
                <Zap className="w-3 h-3 mr-1" />
                AI-Powered Monitoring
              </Badge>
              <h1 className="text-5xl font-bold text-white mb-6">
                Proactive Incident Detection
                <span className="block text-primary">& Advisory</span>
              </h1>
              <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
                Transform your incident response with AI that detects anomalies
                before they become problems. Get instant insights, automated
                actions, and proactive notifications.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/agent">
                  <Button
                    size="lg"
                    className="bg-primary hover:bg-primary/90 text-black"
                  >
                    <Zap className="w-5 h-5 mr-2" />
                    Go to Live Demo (Agent Dashboard)
                  </Button>
                </Link>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-gray-600 text-white hover:bg-gray-800"
                >
                  <Users className="w-5 h-5 mr-2" />
                  Learn More
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* KPI Metrics */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {kpiMetrics.map((metric, index) => (
                <Card
                  key={index}
                  className="border-0 shadow-lg hover:shadow-xl transition-shadow"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="p-2 bg-yellow-400/20 rounded-lg">
                        <metric.icon className="w-6 h-6 text-yellow-400" />
                      </div>
                      <Badge
                        variant={
                          metric.changeType === 'positive'
                            ? 'default'
                            : 'destructive'
                        }
                        className="text-xs"
                      >
                        {metric.change}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <CardTitle className="text-3xl font-bold mb-2">
                      {metric.value}
                    </CardTitle>
                    <p className="text-sm font-medium text-white mb-1">
                      {metric.title}
                    </p>
                    <p className="text-sm text-gray-300">
                      {metric.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Flow Diagram */}
        <section className="py-16 bg-gray-900/50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-white mb-4">
                How It Works
              </h2>
              <p className="text-lg text-gray-300 max-w-2xl mx-auto">
                Our AI-powered system continuously monitors your infrastructure
                and takes proactive action
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {flowSteps.map((step, index) => (
                <div key={index} className="relative">
                  <Card className="h-full border-0 shadow-lg hover:shadow-xl transition-shadow">
                    <CardHeader className="text-center">
                      <div className="w-12 h-12 bg-yellow-400/20 rounded-full flex items-center justify-center mx-auto mb-4">
                        <step.icon className="w-6 h-6 text-yellow-400" />
                      </div>
                      <div className="w-8 h-8 bg-yellow-400 text-black rounded-full flex items-center justify-center text-sm font-bold mx-auto mb-3">
                        {step.step}
                      </div>
                      <CardTitle className="text-lg">{step.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-300 text-center">
                        {step.description}
                      </p>
                    </CardContent>
                  </Card>

                  {/* Arrow connector */}
                  {index < flowSteps.length - 1 && (
                    <div className="hidden lg:block absolute top-1/2 -right-3 transform -translate-y-1/2">
                      <ArrowRight className="w-6 h-6 text-gray-400" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-gray-900">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Ready to Transform Your Incident Response?
            </h2>
            <p className="text-xl text-gray-300 mb-8">
              Experience the power of proactive AI monitoring in action
            </p>
            <Link href="/agent">
              <Button
                size="lg"
                variant="secondary"
                className="bg-yellow-400 text-black hover:bg-yellow-500"
              >
                <Zap className="w-5 h-5 mr-2" />
                Launch Agent Dashboard
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-black text-white py-8 border-t border-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                  <Shield className="w-4 h-4 text-black" />
                </div>
                <span className="font-semibold">IncidentAI</span>
              </div>
              <div className="text-sm text-gray-500">
                © 2024 Proactive Incident Detection & Advisory
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  )
}
