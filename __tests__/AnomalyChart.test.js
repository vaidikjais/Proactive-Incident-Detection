/**
 * Tests for AnomalyChart component
 */

import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import AnomalyChart from '../components/AnomalyChart'

// Mock WebSocket
const mockWebSocket = {
  close: jest.fn(),
  send: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
}

global.WebSocket = jest.fn(() => mockWebSocket)

// Mock the backend functions
jest.mock('../lib/backend', () => ({
  createWebSocketConnection: jest.fn((url, onMessage, onError, onOpen) => {
    // Simulate WebSocket connection
    setTimeout(() => {
      onOpen()
      onMessage({ type: 'welcome', message: 'Connected' })
    }, 100)
    return mockWebSocket
  }),
}))

describe('AnomalyChart', () => {
  const mockOnDataUpdate = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with waiting state initially', () => {
    render(
      <AnomalyChart isSimulating={false} onDataUpdate={mockOnDataUpdate} />
    )

    expect(screen.getByText('Real-time Anomaly Detection')).toBeInTheDocument()
    expect(
      screen.getByText('Waiting for transaction data...')
    ).toBeInTheDocument()
    expect(
      screen.getByText('Start simulation to see real-time metrics')
    ).toBeInTheDocument()
  })

  it('shows connected status after WebSocket connection', async () => {
    render(
      <AnomalyChart isSimulating={false} onDataUpdate={mockOnDataUpdate} />
    )

    await waitFor(() => {
      expect(screen.getByText('Connected')).toBeInTheDocument()
    })
  })

  it('processes transaction messages and updates chart data', async () => {
    render(<AnomalyChart isSimulating={true} onDataUpdate={mockOnDataUpdate} />)

    // Simulate receiving a transaction message
    const transactionMessage = {
      type: 'transaction',
      data: {
        timestamp: '2024-01-15T10:30:00.000Z',
        latency_ms: 150,
        amount: 1000,
        status: 'success',
        customer_id: 'CUST001',
        region: 'us-east',
      },
      mode: 'normal',
    }

    // Trigger the message handler
    const { createWebSocketConnection } = require('../lib/backend')
    const mockConnection = createWebSocketConnection.mock.calls[0]
    const onMessage = mockConnection[1]

    onMessage(transactionMessage)

    await waitFor(() => {
      expect(mockOnDataUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          latency: 150,
          amount: 1000,
          status: 'success',
          customer: 'CUST001',
          region: 'us-east',
          isAnomaly: false,
        })
      )
    })
  })

  it('shows anomaly mode when receiving anomaly transactions', async () => {
    render(<AnomalyChart isSimulating={true} onDataUpdate={mockOnDataUpdate} />)

    // Simulate receiving an anomaly transaction
    const anomalyMessage = {
      type: 'transaction',
      data: {
        timestamp: '2024-01-15T10:30:00.000Z',
        latency_ms: 3000,
        amount: 1000,
        status: 'failed',
        customer_id: 'CUST001',
        region: 'us-east',
      },
      mode: 'anomaly',
    }

    const { createWebSocketConnection } = require('../lib/backend')
    const mockConnection = createWebSocketConnection.mock.calls[0]
    const onMessage = mockConnection[1]

    onMessage(anomalyMessage)

    await waitFor(() => {
      expect(screen.getByText('Anomaly Mode')).toBeInTheDocument()
      expect(screen.getByText('Anomaly Detected')).toBeInTheDocument()
    })
  })

  it('handles WebSocket errors gracefully', async () => {
    const { createWebSocketConnection } = require('../lib/backend')
    createWebSocketConnection.mockImplementation(
      (url, onMessage, onError, onOpen) => {
        setTimeout(() => {
          onError(new Error('Connection failed'))
        }, 100)
        return mockWebSocket
      }
    )

    render(
      <AnomalyChart isSimulating={false} onDataUpdate={mockOnDataUpdate} />
    )

    await waitFor(() => {
      expect(screen.getByText('Connection Issue')).toBeInTheDocument()
      expect(
        screen.getByText(
          'WebSocket connection failed — Switching to polling mode'
        )
      ).toBeInTheDocument()
    })
  })
})
