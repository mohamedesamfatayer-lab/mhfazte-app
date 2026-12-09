'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { printTransactionsReport } from '../lib/printStatement'

interface Tx {
  id: string; type: string; amount: number; currency: string;
  note: string | null; date: string | null; category: string | null;
}

type Filter = 'all' | 'deposit' | 'withdraw' | 'expense' | 'debt_payment' | 'debt_receive' | 'custody_in' | 'custody_expense'

const typeConfig: Record<string, { label: string; color: string; cls: string; icon: string }> = {
  deposit:         { label: 'إيداع',        color: '#059669', cls: 'income',  icon: 'fa-arrow-down' },
  withdraw:        { label: 'سحب',          color: '#dc2626', cls: 'expense', icon: 'fa-arrow-up' },
  expense:         { label: 'مصروف',        color: '#d97706', cls: 'warning', icon: 'fa-receipt' },
  debt_payment:    { label: 'سداد دين',     color: '#2563eb', cls: 'blue',    icon: 'fa-money-bill' },
  debt_receive:    { label: 'استلام دين',   color: '#7c3aed', cls: 'purple',  icon: 'fa-hand-holding-dollar' },
  custody_in:      { label: 'استلام عهدة',  color: '#f59e0b', cls: 'warning', icon: 'fa-briefcase' },
  custody_expense: { label: 'مصروف عهدة',  color: '#ea580c', cls: 'warning', icon: 'fa-briefcase' },
}

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'الكل' },
  { key: 'deposit', label: 'إيداع' },
  { key: 'withdraw', label: 'سحب' },
  { key: 'expense', label: 'مصروف' },
  { key: 'debt_payment', label: 'سداد دين' },
  { key: 'debt_receive', label: 'استلام دين' },
  { key: 'custody_in', label: 'عهدة وارد' },
  { key: 'custody_expense', label: 'مصروف عهدة' },
]

const CURRENCIES = ['EGP', 'SAR', 'USD']
const CUR_LABELS: Record<string, string> = { EGP: 'ج.م', SAR: 'ريال', USD: '$' }

const inSt: React.CSSProperties = {
  width: '100%', background: 'rgba(255,255,255,.06)', border: '1px solid rgba(255,255,255,.1)',
  borderRadius: 8, padding: '.4rem .7rem', color: '#fff',
  fontSize: '.8rem', fontFamily: 'Cairo, sans-serif', outline: 'none',
  boxSizing: 'border-box',
}

const dateIn: React.CSSProperties = {
  background: '#243044', border: '1px solid rgba(255,255,255,.1)',
  borderRadius: 8, padding: '.28rem .5rem', color: '#e2e8f0',
  fontSize: '.72rem', outline: 'none', direction: 'ltr',
  fontFamily: 'Cairo, sans-serif', flex: 1, minWidth: 0,
}

const chipBtn = (active: boolean, activeColor = '#2563eb'): React.CSSProperties => ({
  padding: '.22rem .5rem', borderRadius: 20, border: 'none', cursor: 'pointer',
  background: active ? activeColor : '#243044',
  color: active ? '#fff' : '#94a3b8',
  fontSize: '.68rem', fontWeight: 600, fontFamily: 'Cairo, sans-serif',
})

export default function HistorySection() {
  const [txs, setTxs] = useState<Tx[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [catF, setCatF] = useState('')
  const [curF, setCurF] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [editId, setEditId] = useState<string | null>(null)
  const [editData, setEditData] = useState<{ type: string; amount: string; currency: string; date: string; note: string }>({
    type: '', amount: '', currency: 'EGP', date: '', note: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data } = await supabase
        .from('mhfazte_transactions').select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(150)
      if (data) setTxs(data as Tx[])
      setLoading(false)
    }
    load()
  }, [])

  const availableCats = [...new Set(txs.map(t => t.category).filter(Boolean) as string[])]

  const filtered = txs
    .filter(t => filter === 'all' || t.type === filter)
    .filter(t => !catF || t.category === catF)
    .filter(t => !curF || t.currency === curF)
    .filter(t => !dateFrom || (t.date ?? '') >= dateFrom)
    .filter(t => !dateTo || (t.date ?? '') <= dateTo)

  const hasExtraFilter = !!(catF || curF || dateFrom || dateTo)

  const fmt = (n: number) => (() => { const v = Number(n) || 0; return v % 1 === 0 ? String(v) : String(parseFloat(v.toFixed(2))) })()
  const isIncome = (t: Tx) => t.type === 'deposit' || t.type === 'debt_receive'

  async function deleteTx(id: string) {
    await createClient().from('mhfazte_transactions').delete().eq('id', id)
    setTxs(prev => prev.filter(t => t.id !== id))
  }

  function openEdit(tx: Tx) {
    setEditId(tx.id)
    setEditData({
      type: tx.type,
      amount: String(tx.amount),
      currency: tx.currency,
      date: tx.date ?? '',
      note: tx.note ?? '',
    })
  }

  async function saveEdit() {
    if (!editId) return
    if (!editData.amount || isNaN(Number(editData.amount))) return
    setSaving(true)
    await createClient().from('mhfazte_transactions').update({
      type: editData.type,
      amount: Number(editData.amount),
      currency: editData.currency,
      date: editData.date || null,
      note: editData.note || null,
    }).eq('id', editId)
    setTxs(prev => prev.map(t => t.id === editId ? {
      ...t,
      type: editData.type,
      amount: Number(editData.amount),
      currency: editData.currency,
      date: editData.date || null,
      note: editData.note || null,
    } : t))
    setSaving(false)
    setEditId(null)
  }

  return (
    <div className="section-anim">
      <div className="page-header">
        <span className="page-header-title">سجل المعاملات</span>
        {hasExtraFilter && !loading && (
          <button onClick={() => printTransactionsReport(filtered, 'سجل المعاملات')} style={{
            display: 'flex', alignItems: 'center', gap: '.3rem',
            padding: '.3rem .7rem', borderRadius: 8, border: 'none',
            background: 'rgba(37,99,235,.4)', color: '#fff',
            fontSize: '.75rem', fontWeight: 700, cursor: 'pointer',
            fontFamily: 'Cairo, sans-serif',
          }}>
            <i className="fas fa-print" style={{ fontSize: '.7rem' }} />
            طباعة ({filtered.length})
          </button>
        )}
      </div>

      {/* Type filter chips */}
      <div className="filter-row">
        {FILTERS.map(f => (
          <button key={f.key} className={`filter-chip ${filter === f.key ? 'active' : ''}`}
            onClick={() => setFilter(f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {/* Advanced filters */}
      <div style={{ padding: '.1rem .75rem .5rem', display: 'flex', flexDirection: 'column', gap: '.4rem' }}>

        {/* Category filter */}
        {availableCats.length > 0 && (
          <div style={{ display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '.62rem', color: '#64748b', flexShrink: 0 }}>الفئة:</span>
            <button style={chipBtn(!catF)} onClick={() => setCatF('')}>الكل</button>
            {availableCats.map(c => (
              <button key={c} style={chipBtn(catF === c, '#d97706')} onClick={() => setCatF(c)}>{c}</button>
            ))}
          </div>
        )}

        {/* Currency filter */}
        <div style={{ display: 'flex', gap: '.3rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '.62rem', color: '#64748b', flexShrink: 0 }}>العملة:</span>
          <button style={chipBtn(!curF)} onClick={() => setCurF('')}>الكل</button>
          {CURRENCIES.map(c => (
            <button key={c} style={chipBtn(curF === c)} onClick={() => setCurF(c)}>
              {CUR_LABELS[c] ?? c}
            </button>
          ))}
        </div>

        {/* Date range */}
        <div style={{ display: 'flex', gap: '.4rem', alignItems: 'center' }}>
          <span style={{ fontSize: '.62rem', color: '#64748b', flexShrink: 0 }}>من:</span>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} style={dateIn} />
          <span style={{ fontSize: '.62rem', color: '#64748b', flexShrink: 0 }}>إلى:</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} style={dateIn} />
          {(dateFrom || dateTo) && (
            <button onClick={() => { setDateFrom(''); setDateTo('') }} style={{
              padding: '.22rem .45rem', borderRadius: 6, border: 'none', cursor: 'pointer',
              background: 'rgba(248,113,113,.15)', color: '#f87171',
              fontSize: '.65rem', flexShrink: 0,
            }}>✕</button>
          )}
        </div>
      </div>

      <div className="tx-list" style={{ paddingTop: '.2rem' }}>
        {loading ? (
          <div className="empty-state"><i className="fas fa-spinner fa-spin" /><p>جاري التحميل...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><i className="fas fa-history" /><p>لا توجد معاملات</p></div>
        ) : (
          filtered.map(tx => {
            const cfg = typeConfig[tx.type] ?? { label: tx.type, color: '#94a3b8', cls: 'blue', icon: 'fa-circle' }
            const isEditing = editId === tx.id
            return (
              <div key={tx.id}>
                {/* ── Transaction row ── */}
                <div className="tx-item">
                  <div className={`tx-icon ${cfg.cls}`}>
                    <i className={`fas ${cfg.icon}`} />
                  </div>
                  <div className="tx-info">
                    <div className="tx-name">{tx.note ?? tx.category ?? cfg.label}</div>
                    <div className="tx-date">
                      {cfg.label}{tx.category ? ` · ${tx.category}` : ''} · {tx.date ?? '—'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'left', flexShrink: 0 }}>
                    <div className={`tx-amount ${isIncome(tx) ? 'plus' : 'minus'}`}>
                      {isIncome(tx) ? '+' : '-'}{fmt(tx.amount)}
                    </div>
                    <div style={{ fontSize: '.65rem', color: '#64748b' }}>{tx.currency}</div>
                  </div>
                  <div className="tx-actions">
                    <button
                      className="tx-act-btn"
                      title="تعديل"
                      onClick={() => isEditing ? setEditId(null) : openEdit(tx)}
                      style={{
                        color: isEditing ? '#fbbf24' : '#60a5fa',
                        background: isEditing ? 'rgba(251,191,36,.15)' : 'rgba(96,165,250,.15)',
                      }}
                    >
                      <i className={`fas ${isEditing ? 'fa-xmark' : 'fa-pen'}`} />
                    </button>
                    <button className="tx-act-btn del" onClick={() => deleteTx(tx.id)}>
                      <i className="fas fa-trash-can" />
                    </button>
                  </div>
                </div>

                {/* ── Inline edit panel ── */}
                {isEditing && (
                  <div style={{
                    margin: '0 .9rem .5rem',
                    background: '#131f30',
                    border: '1px solid rgba(251,191,36,.25)',
                    borderRadius: 10, padding: '.85rem 1rem',
                    direction: 'rtl',
                  }}>
                    <div style={{ fontSize: '.72rem', color: '#fbbf24', fontWeight: 700, marginBottom: '.7rem' }}>
                      <i className="fas fa-pen" style={{ marginLeft: '.35rem' }} />
                      تعديل المعاملة
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem' }}>
                      {/* Type */}
                      <div style={{ flex: '1 1 140px' }}>
                        <div style={{ fontSize: '.65rem', color: '#8899aa', marginBottom: '.25rem' }}>النوع</div>
                        <select value={editData.type} onChange={e => setEditData(d => ({ ...d, type: e.target.value }))} style={inSt}>
                          {Object.entries(typeConfig).map(([k, v]) => (
                            <option key={k} value={k}>{v.label}</option>
                          ))}
                        </select>
                      </div>

                      {/* Amount */}
                      <div style={{ flex: '1 1 100px' }}>
                        <div style={{ fontSize: '.65rem', color: '#8899aa', marginBottom: '.25rem' }}>المبلغ</div>
                        <input
                          type="number" inputMode="decimal"
                          value={editData.amount}
                          onChange={e => setEditData(d => ({ ...d, amount: e.target.value }))}
                          style={inSt}
                        />
                      </div>

                      {/* Currency */}
                      <div style={{ flex: '1 1 120px' }}>
                        <div style={{ fontSize: '.65rem', color: '#8899aa', marginBottom: '.25rem' }}>العملة</div>
                        <div style={{ display: 'flex', gap: '.3rem' }}>
                          {CURRENCIES.map(c => (
                            <button key={c} onClick={() => setEditData(d => ({ ...d, currency: c }))} style={{
                              flex: 1, padding: '.38rem .3rem', borderRadius: 7, border: 'none', cursor: 'pointer',
                              background: editData.currency === c ? 'rgba(37,99,235,.5)' : 'rgba(255,255,255,.06)',
                              color: editData.currency === c ? '#fff' : '#8899aa',
                              fontSize: '.72rem', fontWeight: 700, fontFamily: 'Cairo, sans-serif',
                            }}>{CUR_LABELS[c]}</button>
                          ))}
                        </div>
                      </div>

                      {/* Date */}
                      <div style={{ flex: '1 1 140px' }}>
                        <div style={{ fontSize: '.65rem', color: '#8899aa', marginBottom: '.25rem' }}>التاريخ</div>
                        <input
                          type="date" value={editData.date}
                          onChange={e => setEditData(d => ({ ...d, date: e.target.value }))}
                          style={inSt}
                        />
                      </div>

                      {/* Note */}
                      <div style={{ flex: '2 1 200px' }}>
                        <div style={{ fontSize: '.65rem', color: '#8899aa', marginBottom: '.25rem' }}>ملاحظة</div>
                        <input
                          type="text" value={editData.note}
                          onChange={e => setEditData(d => ({ ...d, note: e.target.value }))}
                          placeholder="وصف اختياري"
                          style={inSt}
                        />
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: '.5rem', marginTop: '.8rem', justifyContent: 'flex-end' }}>
                      <button onClick={() => setEditId(null)} style={{
                        padding: '.4rem .9rem', borderRadius: 8, border: '1px solid rgba(255,255,255,.1)',
                        background: 'transparent', color: '#8899aa', fontSize: '.78rem', fontWeight: 600,
                        cursor: 'pointer', fontFamily: 'Cairo, sans-serif',
                      }}>إلغاء</button>
                      <button onClick={saveEdit} disabled={saving} style={{
                        padding: '.4rem 1.1rem', borderRadius: 8, border: 'none',
                        background: '#2563eb', color: '#fff', fontSize: '.78rem', fontWeight: 700,
                        cursor: 'pointer', fontFamily: 'Cairo, sans-serif',
                        opacity: saving ? .6 : 1,
                      }}>
                        {saving ? 'جاري الحفظ...' : 'حفظ التعديل'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
      <div style={{ height: '1.5rem' }} />
    </div>
  )
}
