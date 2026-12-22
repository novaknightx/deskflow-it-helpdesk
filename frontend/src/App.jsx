import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Inbox,
  LayoutGrid,
  List,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { api } from './api';

const STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const PRIORITIES = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
const CATEGORIES = ['ACCESS', 'NETWORK', 'HARDWARE', 'SOFTWARE_BUG', 'BILLING', 'GENERAL'];

const EMPTY_TICKET = {
  title: '',
  description: '',
  requesterName: '',
  requesterEmail: '',
  category: 'GENERAL',
  priority: 'MEDIUM',
  autoTriage: true,
};

function formatSlaRemaining(slaDueAt, status) {
  if (status === 'RESOLVED' || status === 'CLOSED') return 'Completed';
  const diffMs = new Date(slaDueAt).getTime() - Date.now();
  const hours = Math.round(diffMs / 36e5);
  if (hours < 0) return `Breached (${Math.abs(hours)}h ago)`;
  return `${hours}h SLA left`;
}

export default function App() {
  const initialView = new URLSearchParams(window.location.search).get('view') === 'list' ? 'list' : 'kanban';
  const [viewMode, setViewMode] = useState(initialView);
  const [tickets, setTickets] = useState([]);
  const [stats, setStats] = useState(null);

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_TICKET);
  const [triagePreview, setTriagePreview] = useState(null);

  const [selectedTicket, setSelectedTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [list, statsData] = await Promise.all([
        api.getTickets({ search, priority: priorityFilter, category: categoryFilter }),
        api.getStats(),
      ]);
      setTickets(list);
      setStats(statsData);
    } catch (err) {
      setError(err.message || 'Unable to connect to DeskFlow backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, priorityFilter, categoryFilter]);

  useEffect(() => {
    if (!createOpen || !form.autoTriage) {
      setTriagePreview(null);
      return;
    }
    if (!form.title.trim() && !form.description.trim()) {
      setTriagePreview(null);
      return;
    }
    const timer = setTimeout(() => {
      api.previewTriage(form.title, form.description).then(setTriagePreview).catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [createOpen, form.title, form.description, form.autoTriage]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openTicketModal = async (ticket) => {
    setSelectedTicket(ticket);
    try {
      const list = await api.getComments(ticket.id);
      setComments(list);
    } catch {
      setComments([]);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setError('');
      const created = await api.createTicket(
        {
          title: form.title,
          description: form.description,
          requesterName: form.requesterName,
          requesterEmail: form.requesterEmail,
          category: form.category,
          priority: form.priority,
        },
        form.autoTriage
      );
      setCreateOpen(false);
      setForm(EMPTY_TICKET);
      showToast(`Ticket ${created.ticketKey} created & routed to ${created.assignee}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateSelected = async (patch) => {
    if (!selectedTicket) return;
    try {
      const updated = await api.updateTicket(selectedTicket.id, patch);
      setSelectedTicket(updated);
      showToast(`Updated ${updated.ticketKey}.`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!selectedTicket || !commentText.trim()) return;
    try {
      const added = await api.addComment(selectedTicket.id, {
        author: 'Support Agent',
        message: commentText.trim(),
      });
      setComments([...comments, added]);
      setCommentText('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTicket = async () => {
    if (!selectedTicket) return;
    if (!window.confirm(`Delete ${selectedTicket.ticketKey}?`)) return;
    try {
      await api.deleteTicket(selectedTicket.id);
      showToast(`Deleted ${selectedTicket.ticketKey}.`);
      setSelectedTicket(null);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">D</div>
          <div>
            <h1>DeskFlow IT Helpdesk</h1>
            <span>Smart Ticket Triage, SLA &amp; Support Operations</span>
          </div>
        </div>
        <div className="view-switch">
          <button
            className={`nav-btn ${viewMode === 'kanban' ? 'active' : ''}`}
            onClick={() => setViewMode('kanban')}
          >
            <LayoutGrid size={15} />
            Kanban Board
          </button>
          <button
            className={`nav-btn ${viewMode === 'list' ? 'active' : ''}`}
            onClick={() => setViewMode('list')}
          >
            <List size={15} />
            Ticket List
          </button>
        </div>
      </header>

      <main className="container">
        {error && (
          <div className="alert alert-error" role="alert">
            <span>{error}</span>
            <button className="btn-icon" onClick={() => setError('')}>
              <X size={14} />
            </button>
          </div>
        )}
        {toast && <div className="alert alert-success">{toast}</div>}

        <section className="kpi-grid">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">Open Queue</div>
              <div className="kpi-value">{stats ? stats.openTickets : '—'}</div>
              <div className="kpi-sub">{stats ? `${stats.totalTickets} total tickets` : 'Loading...'}</div>
            </div>
            <div className="kpi-badge" style={{ background: '#e0f2fe', color: '#0284c7' }}>
              <Inbox size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">In Progress</div>
              <div className="kpi-value">{stats ? stats.inProgressTickets : '—'}</div>
              <div className="kpi-sub">Active agent work</div>
            </div>
            <div className="kpi-badge" style={{ background: '#ede9fe', color: '#7c3aed' }}>
              <Clock size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">High / Critical Open</div>
              <div className="kpi-value">{stats ? stats.highOrCriticalTickets : '—'}</div>
              <div className="kpi-sub">
                {stats ? `${stats.slaBreachedTickets} SLA breached` : 'Monitoring SLA'}
              </div>
            </div>
            <div className="kpi-badge" style={{ background: '#fef3c7', color: '#d97706' }}>
              <AlertTriangle size={20} />
            </div>
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Resolved &amp; Closed</div>
              <div className="kpi-value">{stats ? stats.resolvedOrClosedTickets : '—'}</div>
              <div className="kpi-sub">Completed requests</div>
            </div>
            <div className="kpi-badge" style={{ background: '#d1fae5', color: '#059669' }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
              Service Desk ({tickets.length})
            </h2>
            <div className="toolbar">
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 32, width: 220 }}
                  placeholder="Search key, title, assignee..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="select"
                aria-label="Filter by priority"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="ALL">All Priorities</option>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <select
                className="select"
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="ALL">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.replace('_', ' ')}</option>
                ))}
              </select>
              <a className="btn btn-secondary" href={api.exportCsvUrl()} download>
                <Download size={15} />
                Export CSV
              </a>
              <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
                <Plus size={16} />
                New Ticket
              </button>
            </div>
          </div>

          {loading && tickets.length === 0 ? (
            <p style={{ textAlign: 'center', padding: 32, color: 'var(--muted)' }}>Loading tickets...</p>
          ) : viewMode === 'kanban' ? (
            <div className="kanban-grid">
              {STATUSES.map((status) => {
                const colTickets = tickets.filter((t) => t.status === status);
                return (
                  <div key={status} className="kanban-col">
                    <div className="kanban-col-head">
                      <span>{status.replace('_', ' ')}</span>
                      <span className="count-chip">{colTickets.length}</span>
                    </div>
                    {colTickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="ticket-card"
                        onClick={() => openTicketModal(ticket)}
                      >
                        <div className="ticket-meta">
                          <strong>{ticket.ticketKey}</strong>
                          <span className={`pill prio-${ticket.priority}`}>{ticket.priority}</span>
                        </div>
                        <div className="ticket-title">{ticket.title}</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span className="pill cat-pill">{ticket.category.replace('_', ' ')}</span>
                        </div>
                        <div className="ticket-footer">
                          <span>{ticket.assignee}</span>
                          <span>{formatSlaRemaining(ticket.slaDueAt, ticket.status)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Key</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Requester</th>
                    <th>Assignee</th>
                    <th>SLA</th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map((t) => (
                    <tr key={t.id} onClick={() => openTicketModal(t)}>
                      <td><strong>{t.ticketKey}</strong></td>
                      <td>{t.title}</td>
                      <td><span className="pill cat-pill">{t.category.replace('_', ' ')}</span></td>
                      <td><span className={`pill prio-${t.priority}`}>{t.priority}</span></td>
                      <td>{t.status.replace('_', ' ')}</td>
                      <td>{t.requesterName}</td>
                      <td>{t.assignee}</td>
                      <td>{formatSlaRemaining(t.slaDueAt, t.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {createOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div>
                <h3>Submit Support Ticket</h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                  Smart Java triage automatically classifies priority, team &amp; SLA
                </span>
              </div>
              <button className="btn-icon" onClick={() => setCreateOpen(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>
            <form className="form-stack" onSubmit={handleCreate}>
              <div className="field">
                <label>Issue Title</label>
                <input
                  className="input"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. VPN disconnects when accessing production API"
                />
              </div>
              <div className="field">
                <label>Description</label>
                <textarea
                  className="textarea"
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe what happened, error messages, and impact..."
                />
              </div>
              <div className="form-row">
                <div className="field">
                  <label>Requester Name</label>
                  <input
                    className="input"
                    required
                    value={form.requesterName}
                    onChange={(e) => setForm({ ...form, requesterName: e.target.value })}
                    placeholder="e.g. Aravind"
                  />
                </div>
                <div className="field">
                  <label>Requester Email</label>
                  <input
                    className="input"
                    type="email"
                    required
                    value={form.requesterEmail}
                    onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })}
                    placeholder="aravind@company.com"
                  />
                </div>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', fontWeight: 600 }}>
                <input
                  type="checkbox"
                  checked={form.autoTriage}
                  onChange={(e) => setForm({ ...form, autoTriage: e.target.checked })}
                />
                Enable Smart Auto-Triage (Recommended)
              </label>

              {form.autoTriage && triagePreview && (
                <div className="triage-banner">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 4 }}>
                    <Sparkles size={15} color="#0284c7" />
                    Auto-Triage Suggestion: {triagePreview.category} · {triagePreview.priority} · {triagePreview.slaHours}h SLA
                  </div>
                  <div style={{ color: 'var(--muted)' }}>
                    Routes to <strong>{triagePreview.suggestedTeam}</strong> ({triagePreview.reason})
                  </div>
                </div>
              )}

              {!form.autoTriage && (
                <div className="form-row">
                  <div className="field">
                    <label>Category</label>
                    <select
                      className="select"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Priority</label>
                    <select
                      className="select"
                      value={form.priority}
                      onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    >
                      {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="modal-actions">
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedTicket && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}>
                  <strong>{selectedTicket.ticketKey}</strong>
                  <span className={`pill prio-${selectedTicket.priority}`}>{selectedTicket.priority}</span>
                  <span className="pill cat-pill">{selectedTicket.category}</span>
                </div>
                <h3>{selectedTicket.title}</h3>
              </div>
              <button className="btn-icon" onClick={() => setSelectedTicket(null)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <p style={{ fontSize: '0.9rem', color: '#334155', marginBottom: 14 }}>
              {selectedTicket.description}
            </p>

            <div className="form-row" style={{ marginBottom: 14 }}>
              <div className="field">
                <label>Status</label>
                <select
                  className="select"
                  value={selectedTicket.status}
                  onChange={(e) => handleUpdateSelected({ status: e.target.value })}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div className="field">
                <label>Assigned Team / Engineer</label>
                <input
                  className="input"
                  value={selectedTicket.assignee}
                  onChange={(e) => setSelectedTicket({ ...selectedTicket, assignee: e.target.value })}
                  onBlur={(e) => handleUpdateSelected({ assignee: e.target.value })}
                />
              </div>
            </div>

            <h4 style={{ fontSize: '0.88rem', marginBottom: 6 }}>Activity &amp; Audit Comments</h4>
            <div className="comment-list">
              {comments.map((c) => (
                <div key={c.id} className="comment-item">
                  <strong>{c.author}</strong>: {c.message}
                </div>
              ))}
            </div>

            <form onSubmit={handleAddComment} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                style={{ flex: 1 }}
                placeholder="Add resolution note or reply..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Send size={14} />
                Post
              </button>
            </form>

            <div className="modal-actions" style={{ justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" style={{ color: 'var(--red)' }} onClick={handleDeleteTicket}>
                <Trash2 size={14} />
                Delete Ticket
              </button>
              <button className="btn btn-primary" onClick={() => setSelectedTicket(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
