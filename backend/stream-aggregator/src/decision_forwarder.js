// decision_forwarder.js
const axios = require('axios')

const REASONER_URL = process.env.REASONER_URL || 'http://localhost:5000/reason'
const WORKFLOW_URL =
  process.env.WORKFLOW_URL || 'http://localhost:3003/incidents'
const SHORT_TIMEOUT = parseInt(process.env.SHORT_TIMEOUT_MS || '2000', 10)

// small in-memory fallback store (demo only)
const localFallback = {
  incidents: [],
  push(item) {
    this.incidents.push(item)
    if (this.incidents.length > 300) this.incidents.shift()
  },
  all() {
    return this.incidents.slice().reverse()
  },
}

function makeIdempotencyKey(incident) {
  if (incident && incident.id) return `idemp-${incident.id}`
  return `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Send incident payload to Reasoner and forward Decision to Workflow.
 * Reasoner may return `decision.tool_calls` array for agentic actions (optional).
 */
async function callReasonerAndForward(incidentPayload, opts = {}) {
  const reasonerUrl = opts.reasonerUrl || REASONER_URL
  const workflowUrl = opts.workflowUrl || WORKFLOW_URL
  const idempotencyKey = makeIdempotencyKey(incidentPayload)

  try {
    const res = await axios.post(reasonerUrl, incidentPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      timeout: SHORT_TIMEOUT,
    })

    const decision = res.data

    // If decision.action requires forward or has tool_calls, forward to workflow
    if (decision && decision.action && decision.action !== 'ignore') {
      try {
        await axios.post(
          workflowUrl,
          { decision, incident: incidentPayload },
          {
            headers: {
              'Content-Type': 'application/json',
              'Idempotency-Key': idempotencyKey,
            },
            timeout: SHORT_TIMEOUT,
          }
        )
      } catch (wfErr) {
        // fallback: store locally with error
        localFallback.push({
          decision,
          incident: incidentPayload,
          forwarded: false,
          wfError: wfErr.message,
          ts: Date.now(),
        })
      }
    } else {
      // still keep an audit entry locally
      localFallback.push({
        decision,
        incident: incidentPayload,
        forwarded: false,
        ts: Date.now(),
      })
    }

    return decision
  } catch (err) {
    // Reasoner unreachable or error -> store fallback incident
    localFallback.push({
      incident: incidentPayload,
      reasonerError: err.message,
      ts: Date.now(),
    })
    return null
  }
}

module.exports = { callReasonerAndForward, localFallback }
