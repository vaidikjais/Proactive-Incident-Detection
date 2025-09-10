import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Badge } from './ui/badge'
import { AlertTriangle, CheckCircle, Clock, Zap } from 'lucide-react'

const ReasonerDecisionCard = ({
  isSimulating,
  decisions = [],
  isLoading = false,
}) => {
  // Get the latest decision
  const decision = decisions.length > 0 ? decisions[0] : null

  const getStatusIcon = (status) => {
    switch (status) {
      case 'CRITICAL':
        return <AlertTriangle className="w-4 h-4 text-red-500" />
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />
      case 'RESOLVED':
        return <CheckCircle className="w-4 h-4 text-green-500" />
      default:
        return <Clock className="w-4 h-4 text-gray-500" />
    }
  }

  const getStatusColor = (status) => {
    switch (status) {
      case 'CRITICAL':
        return 'destructive'
      case 'WARNING':
        return 'secondary'
      case 'RESOLVED':
        return 'default'
      default:
        return 'outline'
    }
  }

  if (!isSimulating && !decision) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            AI Reasoner Decision
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-muted-foreground py-8">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>Start simulation to see AI reasoning</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="w-5 h-5" />
          AI Reasoner Decision
          {isLoading && (
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {decision ? (
          <div className="space-y-4">
            {/* Status */}
            <div className="flex items-center gap-2">
              {getStatusIcon(decision.status)}
              <Badge variant={getStatusColor(decision.status)}>
                {decision.status}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Confidence: {decision.confidence}%
              </span>
            </div>

            {/* Analysis */}
            <div>
              <h4 className="font-medium mb-2">Analysis</h4>
              <p className="text-sm text-muted-foreground bg-muted p-3 rounded-md">
                {decision.analysis}
              </p>
            </div>

            {/* Recommendations */}
            <div>
              <h4 className="font-medium mb-2">Recommendations</h4>
              <ul className="space-y-1">
                {decision.recommendations.map((rec, index) => (
                  <li
                    key={index}
                    className="text-sm text-muted-foreground flex items-start gap-2"
                  >
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2 flex-shrink-0" />
                    {rec}
                  </li>
                ))}
              </ul>
            </div>

            {/* Actions */}
            <div>
              <h4 className="font-medium mb-2">Actions</h4>
              <div className="space-y-2">
                {decision.actions.map((action, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 p-2 bg-muted rounded-md"
                  >
                    <Badge variant="outline" className="text-xs">
                      {action.type}
                    </Badge>
                    <span className="text-sm">{action.description}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Timestamp */}
            <div className="text-xs text-muted-foreground pt-2 border-t">
              Last updated: {new Date(decision.timestamp).toLocaleString()}
            </div>
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p>Analyzing anomaly...</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default ReasonerDecisionCard
