/**
 * WhatsApp Mock Component
 * Displays WhatsApp-style UI for proactive advisories
 */

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Badge } from './ui/badge'
import { Avatar, AvatarFallback } from './ui/avatar'
import {
  MessageCircle,
  Phone,
  Video,
  MoreVertical,
  CheckCircle,
  Clock,
} from 'lucide-react'

const WhatsAppMock = ({ decisions, onAction, className = '' }) => {
  const [messages, setMessages] = useState([])
  const [isTyping, setIsTyping] = useState(false)

  // Process decisions and create WhatsApp-style messages
  useEffect(() => {
    if (!decisions || decisions.length === 0) {
      setMessages([])
      return
    }

    const latestDecision = decisions[0]
    if (!latestDecision || !latestDecision.suggested_messages) return

    const suggestedMessage = latestDecision.suggested_messages[0]
    if (!suggestedMessage) return

    // Create WhatsApp-style message
    const newMessage = {
      id: `msg_${Date.now()}`,
      type: 'advisory',
      timestamp: new Date(),
      decision: latestDecision,
      template: suggestedMessage,
      status: 'sent',
    }

    setMessages((prev) => [newMessage, ...prev.slice(0, 4)]) // Keep last 5 messages
  }, [decisions])

  const handleButtonClick = (button, message) => {
    console.log('WhatsApp button clicked:', button)

    // Call the action handler
    onAction?.(button, message)

    // Add user response message
    const userMessage = {
      id: `user_${Date.now()}`,
      type: 'user_response',
      timestamp: new Date(),
      text: `Clicked: ${button.title}`,
      status: 'sent',
    }

    setMessages((prev) => [userMessage, ...prev])
  }

  const formatMessage = (template) => {
    if (!template || !template.variables) return 'No message content'

    // Join variables with spaces for demo-friendly display
    return template.variables.join(' ')
  }

  const getMessageStatusIcon = (status) => {
    switch (status) {
      case 'sent':
        return <CheckCircle className="w-3 h-3 text-gray-400" />
      case 'delivered':
        return <CheckCircle className="w-3 h-3 text-blue-400" />
      case 'read':
        return <CheckCircle className="w-3 h-3 text-green-400" />
      default:
        return <Clock className="w-3 h-3 text-gray-400" />
    }
  }

  return (
    <Card className={`border-0 shadow-lg ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <MessageCircle className="w-5 h-5" />
          WhatsApp Advisory Preview
          <Badge
            variant="outline"
            className="text-xs border-yellow-500 text-yellow-400"
          >
            Demo
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* WhatsApp Header */}
          <div className="bg-green-600 text-white p-4 rounded-t-lg">
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10">
                <AvatarFallback className="bg-green-700 text-white font-semibold">
                  AI
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <h3 className="font-semibold">Incident Response Bot</h3>
                <p className="text-sm opacity-90">Online</p>
              </div>
              <div className="flex gap-2">
                <Phone className="w-5 h-5 opacity-80" />
                <Video className="w-5 h-5 opacity-80" />
                <MoreVertical className="w-5 h-5 opacity-80" />
              </div>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="bg-gray-800 p-4 rounded-b-lg min-h-[400px] space-y-3">
            {messages.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No advisories sent yet</p>
                <p className="text-sm">
                  AI decisions will trigger proactive messages
                </p>
              </div>
            ) : (
              messages.map((message) => (
                <div key={message.id} className="space-y-2">
                  {message.type === 'advisory' ? (
                    // Bot Advisory Message
                    <div className="flex gap-2">
                      <Avatar className="w-6 h-6">
                        <AvatarFallback className="bg-green-600 text-white text-xs">
                          AI
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="bg-green-600 p-3 rounded-lg max-w-[80%] shadow-sm">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge
                              variant="outline"
                              className="text-xs border-white/30 text-white"
                            >
                              Proactive Advisory
                            </Badge>
                            {getMessageStatusIcon(message.status)}
                          </div>

                          <p className="text-sm text-white mb-3">
                            {formatMessage(message.template)}
                          </p>

                          {/* Action Buttons */}
                          {message.template.buttons &&
                            message.template.buttons.length > 0 && (
                              <div className="space-y-2">
                                {message.template.buttons.map((button, idx) => (
                                  <Button
                                    key={idx}
                                    size="sm"
                                    variant="outline"
                                    onClick={() =>
                                      handleButtonClick(button, message)
                                    }
                                    className="w-full bg-white/10 border-white/30 text-white hover:bg-white/20 text-xs"
                                  >
                                    {button.title}
                                  </Button>
                                ))}
                              </div>
                            )}

                          <div className="flex items-center justify-between mt-2">
                            <p className="text-xs text-white/70">
                              {message.timestamp.toLocaleTimeString()}
                            </p>
                            <div className="flex items-center gap-1">
                              <span className="text-xs text-white/70">
                                Confidence:{' '}
                                {Math.round(
                                  (message.decision.confidence || 0) * 100
                                )}
                                %
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // User Response Message
                    <div className="flex gap-2 justify-end">
                      <div className="bg-gray-600 p-3 rounded-lg max-w-[80%] shadow-sm">
                        <p className="text-sm text-white">{message.text}</p>
                        <p className="text-xs text-gray-300 mt-1">
                          {message.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                      <Avatar className="w-6 h-6">
                        <AvatarFallback className="bg-gray-500 text-white text-xs">
                          U
                        </AvatarFallback>
                      </Avatar>
                    </div>
                  )}
                </div>
              ))
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex gap-2">
                <Avatar className="w-6 h-6">
                  <AvatarFallback className="bg-green-600 text-white text-xs">
                    AI
                  </AvatarFallback>
                </Avatar>
                <div className="bg-green-600 p-3 rounded-lg">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-white rounded-full animate-bounce" />
                    <div
                      className="w-2 h-2 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: '0.1s' }}
                    />
                    <div
                      className="w-2 h-2 bg-white rounded-full animate-bounce"
                      style={{ animationDelay: '0.2s' }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input Area (Disabled for Demo) */}
          <div className="flex gap-2 p-3 bg-gray-700 border border-gray-600 rounded-lg">
            <input
              type="text"
              placeholder="Type a message... (Demo Mode)"
              className="flex-1 text-sm outline-none bg-transparent text-white placeholder-gray-400"
              disabled
            />
            <Button
              size="sm"
              className="bg-green-600 text-white p-2 rounded-full"
              disabled
            >
              <MessageCircle className="w-4 h-4" />
            </Button>
          </div>

          {/* Demo Notice */}
          <div className="p-3 bg-yellow-900/20 border border-yellow-500/30 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-400">
              <MessageCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Demo Notice</span>
            </div>
            <p className="text-sm text-yellow-300 mt-1">
              This is a WhatsApp-style preview for demonstration purposes only.
              Not an official WhatsApp interface.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export default WhatsAppMock
