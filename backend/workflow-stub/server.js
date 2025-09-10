// Simple Workflow stub: backend/workflow-stub/server.js
const express = require('express')
const cors = require('cors')
const bodyParser = require('body-parser')
const { v4: uuidv4 } = require('uuid')

const app = express()
app.use(cors())
app.use(bodyParser.json())

const PORT = process.env.PORT || 3003
const incidents = []

// In-memory notification store
const sentNotifications = [] // newest first
const NOTIF_LIMIT = 1000

app.post('/incidents', (req, res) => {
  try {
    const payload = req.body || {}
    const id = uuidv4()
    const ticket = {
      id,
      title: payload.title || `Auto-incident ${id.slice(0, 6)}`,
      severity: payload.severity || 'HIGH',
      service: payload.service || 'payments',
      state: 'OPEN',
      created_at: new Date().toISOString(),
      payload,
    }
    incidents.push(ticket)
    console.log('Workflow stub created ticket', ticket.id)

    // Create per-customer notifications from cohort
    const cohort =
      payload.features?.cohort_customers || payload.cohort_customers || []

    for (const customer of cohort) {
      const notificationId = `${ticket.id}_${customer}`

      // Check idempotency - don't create duplicate notifications
      if (!sentNotifications.find((n) => n.id === notificationId)) {
        const notification = {
          id: notificationId,
          incident_id: ticket.id,
          customer_id: customer,
          template_id: 'emi_incident_cover_call_v1',
          variables: {
            customer_id: customer,
            due_date: '2024-02-15',
            status_line: 'Payment gateway delay',
          },
          buttons: [
            {
              type: 'url',
              title: 'Retry Payment',
              url: `https://demo.pay/retry?txn=${ticket.id}`,
            },
            {
              type: 'url',
              title: 'Check Status',
              url: `https://dashboard/incidents/${ticket.id}`,
            },
          ],
          created_at: new Date().toISOString(),
          status: 'SENT',
        }

        sentNotifications.unshift(notification)
        console.log(
          `Created notification for customer ${customer} incident ${ticket.id}`
        )
      }
    }

    // Maintain max length
    if (sentNotifications.length > NOTIF_LIMIT) {
      sentNotifications.pop()
    }

    return res.status(201).json(ticket)
  } catch (err) {
    console.error('Workflow stub error', err)
    return res.status(500).json({ error: 'internal' })
  }
})

// Notification endpoints

/**
 * Get all notifications (latest first, limited to 200)
 */
app.get('/notifications', (req, res) => {
  res.json({
    notifications: sentNotifications.slice(0, 200),
    total: sentNotifications.length,
  })
})

/**
 * Get notifications for a specific customer
 */
app.get('/notifications/customer/:customer_id', (req, res) => {
  const customerId = req.params.customer_id
  const customerNotifications = sentNotifications.filter(
    (n) => n.customer_id === customerId
  )

  res.json({
    notifications: customerNotifications,
    total: customerNotifications.length,
    customer_id: customerId,
  })
})

/**
 * Mark a notification as acted upon
 */
app.post('/notifications/:id/action', (req, res) => {
  try {
    const notificationId = req.params.id
    const { action } = req.body || {}

    const notification = sentNotifications.find((n) => n.id === notificationId)

    if (!notification) {
      return res.status(404).json({ error: 'Notification not found' })
    }

    if (!action || !['retry', 'status'].includes(action)) {
      return res
        .status(400)
        .json({ error: 'Invalid action. Must be "retry" or "status"' })
    }

    // Update notification status
    notification.status = 'ACTIONED'
    notification.action_taken = action
    notification.actioned_at = new Date().toISOString()

    console.log(
      `Notification ${notificationId} marked as ${action} by customer ${notification.customer_id}`
    )

    res.json(notification)
  } catch (err) {
    console.error('Error updating notification:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

app.get('/incidents', (req, res) => {
  res.json({ incidents, total: incidents.length })
})

app.get('/health', (req, res) => {
  res.json({
    ok: true,
    service: 'workflow-stub',
    incidents_count: incidents.length,
    uptime: process.uptime(),
  })
})

app.listen(PORT, () => {
  console.log(`Workflow stub listening on http://localhost:${PORT}`)
  console.log(
    'POST /incidents to create tickets, GET /incidents to list, GET /health for status'
  )
  console.log(
    'GET /notifications to list notifications, GET /notifications/customer/:id for customer notifications'
  )
})
