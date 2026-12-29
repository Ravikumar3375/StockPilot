import { useEffect, useState } from 'react'
import { Headset, Send, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react'
import api from '../services/api'

const initialForm = {
  subject: '',
  category: 'TECHNICAL ISSUE',
  description: '',
  priority: 'MEDIUM',
}

function StatusBadge({ status }) {
  const className = {
    PENDING: 'support-status pending',
    IN_PROGRESS: 'support-status progress',
    RESOLVED: 'support-status resolved',
  }[status] || 'support-status'

  return <span className={className}>{status?.replace('_', ' ') || 'UNKNOWN'}</span>
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

export default function ContactSupport({ currentUser }) {
  const isAdmin = currentUser?.role === 'ADMIN'
  const [form, setForm] = useState(initialForm)
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [updatingId, setUpdatingId] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function loadTickets() {
    if (!isAdmin) return
    setLoading(true)
    setError('')
    try {
      const response = await api.get('/support/')
      setTickets(response.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load support requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isAdmin) loadTickets()
  }, [isAdmin])

  function handleChange(event) {
    const { name, value } = event.target
    setForm(previous => ({ ...previous, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setMessage('')
    setError('')

    if (form.subject.trim().length < 3) {
      setError('Subject must contain at least 3 characters.')
      return
    }
    if (form.description.trim().length < 10) {
      setError('Please describe your issue in at least 10 characters.')
      return
    }

    setSubmitting(true)
    try {
      await api.post('/support/', {
        ...form,
        subject: form.subject.trim(),
        description: form.description.trim(),
      })
      setForm(initialForm)
      setMessage('Your support request has been submitted successfully.')
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to submit your support request.')
    } finally {
      setSubmitting(false)
    }
  }

  async function updateStatus(ticketId, status) {
    setError('')
    setMessage('')
    setUpdatingId(ticketId)
    try {
      await api.patch(`/support/${ticketId}`, { status })
      setMessage('Support request status updated successfully.')
      await loadTickets()
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to update support request.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="module-page support-page">
      <div className="module-heading">
        <div>
          <div className="module-eyebrow">STOCKPILOT MANAGEMENT</div>
          <h1>Contact Support</h1>
          <p>
            {isAdmin
              ? 'Review employee support requests and manage their status.'
              : 'Submit an issue and our admin team will assist you.'}
          </p>
        </div>
        {isAdmin && (
          <div className="module-actions">
            <button className="secondary-button" type="button" onClick={loadTickets} disabled={loading}>
              <RefreshCw size={15} /> Refresh
            </button>
          </div>
        )}
      </div>

      {message && <div className="support-message success"><CheckCircle size={17} />{message}</div>}
      {error && <div className="support-message error"><AlertCircle size={17} />{error}</div>}

      {!isAdmin ? (
        <section className="module-panel support-form-panel">
          <div className="module-panel-head">
            <div><h2>Submit a support request</h2><p>Tell us what you need help with.</p></div>
            <Headset size={23} />
          </div>
          <form className="support-form" onSubmit={handleSubmit}>
            <label>
              Subject
              <input name="subject" value={form.subject} onChange={handleChange} placeholder="Briefly describe your issue" maxLength={150} required />
            </label>
            <div className="support-form-grid">
              <label>
                Category
                <select name="category" value={form.category} onChange={handleChange}>
                  <option value="TECHNICAL ISSUE">Technical Issue</option>
                  <option value="ACCOUNT">Account</option>
                  <option value="INVENTORY">Inventory</option>
                  <option value="ORDERS">Orders</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label>
                Priority
                <select name="priority" value={form.priority} onChange={handleChange}>
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </label>
            </div>
            <label>
              Description
              <textarea name="description" value={form.description} onChange={handleChange} placeholder="Explain the issue in detail..." rows={5} maxLength={3000} required />
            </label>
            <button type="submit" className="primary-button" disabled={submitting}>
              <Send size={16} /> {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        </section>
      ) : (
        <section className="module-panel support-list-panel">
          <div className="module-panel-head">
            <div><h2>All Support Requests</h2><p>{tickets.length} request{tickets.length === 1 ? '' : 's'} found</p></div>
            <Headset size={22} />
          </div>
          {loading ? (
            <div className="module-empty">Loading support requests...</div>
          ) : tickets.length === 0 ? (
            <div className="module-empty"><Headset size={30} /><strong>No support requests yet</strong><span>Employee requests will appear here.</span></div>
          ) : (
            <div className="support-ticket-list">
              {tickets.map(ticket => (
                <article className="support-ticket" key={ticket.id}>
                  <div className="support-ticket-top">
                    <div>
                      <h3>{ticket.subject}</h3>
                      <span className="support-ticket-meta">#{ticket.id} · {ticket.category} · {formatDate(ticket.created_at)}</span>
                    </div>
                    <StatusBadge status={ticket.status} />
                  </div>
                  <p className="support-requester">Submitted by: {ticket.requester_name} ({ticket.requester_email})</p>
                  <p className="support-ticket-description">{ticket.description}</p>
                  <div className="support-ticket-bottom">
                    <span className={`support-priority ${(ticket.priority || 'MEDIUM').toLowerCase()}`}>{ticket.priority} PRIORITY</span>
                    <label className="support-status-control">
                      Update status
                      <select value={ticket.status} disabled={updatingId === ticket.id} onChange={event => updateStatus(ticket.id, event.target.value)}>
                        <option value="PENDING">Pending</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="RESOLVED">Resolved</option>
                      </select>
                    </label>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  )
}
