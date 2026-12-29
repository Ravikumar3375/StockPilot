import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, Pencil, Trash2, RefreshCw, X, AlertCircle, FolderOpen } from 'lucide-react'
import api from '../services/api'

export default function ResourcePage({ title, subtitle, endpoint, fields, canCreate, canEdit, canDelete, updateMethod = 'put', emptyText, extraActions }) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true); setError('')
    try { const r = await api.get(endpoint); setRows(Array.isArray(r.data) ? r.data : []) }
    catch (e) { setError(e.response?.data?.detail || `Could not load ${title.toLowerCase()}.`) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [endpoint])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return rows
    return rows.filter(row => fields.some(f => String(row[f.key] ?? '').toLowerCase().includes(q)))
  }, [rows, search, fields])

  const open = row => {
    setEditing(row || null)
    const next = {}
    fields.forEach(f => { next[f.key] = row?.[f.key] ?? f.defaultValue ?? '' })
    setForm(next); setError(''); setModal(true)
  }
  const save = async e => {
    e.preventDefault(); setSaving(true); setError('')
    const data = {}
    fields.filter(f => f.editable !== false).forEach(f => {
      let value = form[f.key]
      if (f.type === 'number' && value !== '') value = Number(value)
      if (f.optional && value === '') value = null
      data[f.key] = value
    })
    try {
      if (editing) await api[updateMethod](`${endpoint}${editing.id}`, data)
      else await api.post(endpoint, data)
      setModal(false); await load()
    } catch (e2) { setError(e2.response?.data?.detail || 'Could not save this record.') }
    finally { setSaving(false) }
  }
  const remove = async row => {
    if (!window.confirm(`Delete ${row.name || `record #${row.id}`}?`)) return
    try { await api.delete(`${endpoint}${row.id}`); await load() }
    catch (e) { window.alert(e.response?.data?.detail || 'Could not delete this record.') }
  }

  return <div className="module-page">
    <div className="module-heading"><div><div className="module-eyebrow">STOCKPILOT MANAGEMENT</div><h1>{title}</h1><p>{subtitle}</p></div><div className="module-actions"><button className="secondary-button" onClick={load} disabled={loading}><RefreshCw size={15}/> Refresh</button>{canCreate && <button className="primary-button" onClick={() => open(null)}><Plus size={16}/> Add {title.replace(/s$/, '')}</button>}</div></div>
    <section className="module-panel"><div className="module-panel-head"><div><h2>{title} Directory</h2><p>{filtered.length} records</p></div><div className="module-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}...`}/></div></div>
      {error && <div className="module-error"><AlertCircle size={16}/>{error}</div>}
      {loading ? <div className="module-empty">Loading {title.toLowerCase()}...</div> : !filtered.length ? <div className="module-empty"><FolderOpen size={32}/><strong>{emptyText || `No ${title.toLowerCase()} found`}</strong><span>Try changing your search or add a new record.</span></div> : <div className="module-table-wrap"><table className="module-table"><thead><tr><th>ID</th>{fields.map(f => <th key={f.key}>{f.label.toUpperCase()}</th>)}{(canEdit || canDelete || extraActions) && <th>ACTIONS</th>}</tr></thead><tbody>{filtered.map(row => <tr key={row.id}><td>#{row.id}</td>{fields.map(f => <td key={f.key}>{f.render ? f.render(row[f.key], row) : (row[f.key] ?? '—')}</td>)}{(canEdit || canDelete || extraActions) && <td><div className="module-row-actions">{extraActions?.(row, load)}{canEdit && <button title="Edit" onClick={() => open(row)}><Pencil size={15}/></button>}{canDelete && <button className="danger-icon-button" title="Delete" onClick={() => remove(row)}><Trash2 size={15}/></button>}</div></td>}</tr>)}</tbody></table></div>}
    </section>
    {modal && <div className="module-modal-backdrop" onMouseDown={e => e.target === e.currentTarget && !saving && setModal(false)}><section className="module-modal"><header><div><h2>{editing ? `Edit ${title.replace(/s$/, '')}` : `Add ${title.replace(/s$/, '')}`}</h2><p>Enter the information below.</p></div><button className="icon-button" onClick={() => setModal(false)}><X size={19}/></button></header><form onSubmit={save}><div className="module-form-grid">{fields.filter(f => f.editable !== false).map(f => <label key={f.key} className={f.multiline ? 'wide-field' : ''}>{f.label}{f.type === 'select' ? <select required={!f.optional} value={form[f.key] ?? ''} onChange={e => setForm(p => ({...p,[f.key]:e.target.value}))}><option value="">Select {f.label.toLowerCase()}</option>{f.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : f.multiline ? <textarea rows="3" maxLength={f.maxLength} value={form[f.key] ?? ''} onChange={e => setForm(p => ({...p,[f.key]:e.target.value}))}/> : <input type={f.type || 'text'} required={!f.optional} minLength={f.minLength} maxLength={f.maxLength} min={f.min} step={f.step} value={form[f.key] ?? ''} onChange={e => setForm(p => ({...p,[f.key]:e.target.value}))}/>}</label>)}</div>{error && <div className="module-error">{error}</div>}<footer><button type="button" className="secondary-button" onClick={() => setModal(false)} disabled={saving}>Cancel</button><button className="primary-button" disabled={saving}>{saving ? 'Saving...' : editing ? 'Save changes' : 'Create'}</button></footer></form></section></div>}
  </div>
}
