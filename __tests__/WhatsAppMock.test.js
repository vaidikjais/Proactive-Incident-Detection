/**
 * Tests for WhatsAppMock component
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import WhatsAppMock from '../components/WhatsAppMock'

describe('WhatsAppMock', () => {
  const mockOnAction = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with no messages initially', () => {
    render(<WhatsAppMock decisions={[]} onAction={mockOnAction} />)

    expect(screen.getByText('WhatsApp Advisory Preview')).toBeInTheDocument()
    expect(screen.getByText('Demo')).toBeInTheDocument()
    expect(screen.getByText('No advisories sent yet')).toBeInTheDocument()
    expect(
      screen.getByText('AI decisions will trigger proactive messages')
    ).toBeInTheDocument()
  })

  it('renders advisory message when decision with suggested_messages is provided', () => {
    const decisions = [
      {
        id: 'decision-1',
        action: 'notify',
        confidence: 0.85,
        rationale: 'High failure rate detected',
        suggested_messages: [
          {
            type: 'hsm',
            template_id: 'emi_incident_cover_call_v1',
            variables: ['Customer Name', 'Payment delayed', 'Check status'],
            buttons: [
              { type: 'reply', title: 'Check Status', payload: 'CHECK_STATUS' },
              {
                type: 'reply',
                title: 'Retry Payment',
                payload: 'RETRY_PAYMENT',
              },
            ],
          },
        ],
        created_at: '2024-01-15T10:30:00.000Z',
      },
    ]

    render(<WhatsAppMock decisions={decisions} onAction={mockOnAction} />)

    expect(screen.getByText('Proactive Advisory')).toBeInTheDocument()
    expect(
      screen.getByText('Customer Name Payment delayed Check status')
    ).toBeInTheDocument()
    expect(screen.getByText('Check Status')).toBeInTheDocument()
    expect(screen.getByText('Retry Payment')).toBeInTheDocument()
    expect(screen.getByText('Confidence: 85%')).toBeInTheDocument()
  })

  it('calls onAction when button is clicked', () => {
    const decisions = [
      {
        id: 'decision-1',
        action: 'notify',
        confidence: 0.85,
        suggested_messages: [
          {
            type: 'hsm',
            variables: ['Test message'],
            buttons: [
              { type: 'reply', title: 'Test Action', payload: 'TEST_ACTION' },
            ],
          },
        ],
        created_at: '2024-01-15T10:30:00.000Z',
      },
    ]

    render(<WhatsAppMock decisions={decisions} onAction={mockOnAction} />)

    const button = screen.getByText('Test Action')
    fireEvent.click(button)

    expect(mockOnAction).toHaveBeenCalledWith(
      { type: 'reply', title: 'Test Action', payload: 'TEST_ACTION' },
      expect.objectContaining({
        id: expect.any(String),
        type: 'advisory',
        decision: decisions[0],
      })
    )
  })

  it('adds user response message when button is clicked', () => {
    const decisions = [
      {
        id: 'decision-1',
        action: 'notify',
        confidence: 0.85,
        suggested_messages: [
          {
            type: 'hsm',
            variables: ['Test message'],
            buttons: [
              { type: 'reply', title: 'Test Action', payload: 'TEST_ACTION' },
            ],
          },
        ],
        created_at: '2024-01-15T10:30:00.000Z',
      },
    ]

    render(<WhatsAppMock decisions={decisions} onAction={mockOnAction} />)

    const button = screen.getByText('Test Action')
    fireEvent.click(button)

    expect(screen.getByText('Clicked: Test Action')).toBeInTheDocument()
  })

  it('shows demo notice', () => {
    render(<WhatsAppMock decisions={[]} onAction={mockOnAction} />)

    expect(screen.getByText('Demo Notice')).toBeInTheDocument()
    expect(
      screen.getByText(
        /This is a WhatsApp-style preview for demonstration purposes only/
      )
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Not an official WhatsApp interface/)
    ).toBeInTheDocument()
  })

  it('handles multiple decisions and shows latest one', () => {
    const decisions = [
      {
        id: 'decision-2',
        action: 'escalate',
        confidence: 0.95,
        suggested_messages: [
          {
            type: 'hsm',
            variables: ['Latest message'],
            buttons: [
              {
                type: 'reply',
                title: 'Latest Action',
                payload: 'LATEST_ACTION',
              },
            ],
          },
        ],
        created_at: '2024-01-15T10:35:00.000Z',
      },
      {
        id: 'decision-1',
        action: 'notify',
        confidence: 0.85,
        suggested_messages: [
          {
            type: 'hsm',
            variables: ['Older message'],
            buttons: [
              { type: 'reply', title: 'Older Action', payload: 'OLDER_ACTION' },
            ],
          },
        ],
        created_at: '2024-01-15T10:30:00.000Z',
      },
    ]

    render(<WhatsAppMock decisions={decisions} onAction={mockOnAction} />)

    // Should show the latest decision (decision-2)
    expect(screen.getByText('Latest message')).toBeInTheDocument()
    expect(screen.getByText('Latest Action')).toBeInTheDocument()
    expect(screen.getByText('Confidence: 95%')).toBeInTheDocument()

    // Should not show the older decision
    expect(screen.queryByText('Older message')).not.toBeInTheDocument()
    expect(screen.queryByText('Older Action')).not.toBeInTheDocument()
  })
})
