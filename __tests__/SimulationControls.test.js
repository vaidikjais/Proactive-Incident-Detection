/**
 * Tests for SimulationControls component
 */

import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import SimulationControls from '../components/SimulationControls'

// Mock the backend functions
jest.mock('../lib/backend', () => ({
  startAnomaly: jest.fn(),
  stopAnomaly: jest.fn(),
}))

import { startAnomaly, stopAnomaly } from '../lib/backend'

describe('SimulationControls', () => {
  const mockOnSimulationChange = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders with initial idle state', () => {
    render(<SimulationControls onSimulationChange={mockOnSimulationChange} />)

    expect(screen.getByText('Simulation Controls')).toBeInTheDocument()
    expect(screen.getAllByText('Idle')).toHaveLength(2) // Status text and badge
    expect(screen.getByText('Start Simulation')).toBeInTheDocument()
    expect(screen.getByText('Stop Simulation')).toBeInTheDocument()
  })

  it('calls startAnomaly when start button is clicked', async () => {
    startAnomaly.mockResolvedValue({
      ok: true,
      mode: 'anomaly',
      duration_ms: 20000,
    })

    render(<SimulationControls onSimulationChange={mockOnSimulationChange} />)

    const startButton = screen.getByText('Start Simulation')
    fireEvent.click(startButton)

    await waitFor(() => {
      expect(startAnomaly).toHaveBeenCalledWith(20000)
    })

    expect(mockOnSimulationChange).toHaveBeenCalledWith(true)
  })

  it('calls stopAnomaly when stop button is clicked', async () => {
    stopAnomaly.mockResolvedValue({ ok: true, mode: 'normal' })

    render(<SimulationControls onSimulationChange={mockOnSimulationChange} />)

    // First start simulation
    startAnomaly.mockResolvedValue({
      ok: true,
      mode: 'anomaly',
      duration_ms: 20000,
    })
    const startButton = screen.getByText('Start Simulation')
    fireEvent.click(startButton)

    await waitFor(() => {
      expect(screen.getAllByText('Simulation Active')).toHaveLength(2) // Status text and indicator
    })

    // Then stop simulation
    const stopButton = screen.getByText('Stop Simulation')
    fireEvent.click(stopButton)

    await waitFor(() => {
      expect(stopAnomaly).toHaveBeenCalled()
    })

    expect(mockOnSimulationChange).toHaveBeenCalledWith(false)
  })

  it('shows error when startAnomaly fails', async () => {
    startAnomaly.mockRejectedValue(new Error('Network error'))

    render(<SimulationControls onSimulationChange={mockOnSimulationChange} />)

    const startButton = screen.getByText('Start Simulation')
    fireEvent.click(startButton)

    await waitFor(() => {
      expect(screen.getAllByText('Error')).toHaveLength(2) // Status text and error indicator
      expect(screen.getByText('Network error')).toBeInTheDocument()
    })
  })

  it('disables buttons during loading', async () => {
    startAnomaly.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    )

    render(<SimulationControls onSimulationChange={mockOnSimulationChange} />)

    const startButton = screen.getByText('Start Simulation')
    fireEvent.click(startButton)

    expect(screen.getByText('Starting...')).toBeInTheDocument()
    expect(startButton).toBeDisabled()
  })
})
