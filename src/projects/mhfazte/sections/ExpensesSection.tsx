'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import ManageCategoriesModal from '../modals/ManageCategoriesModal'
import { printTransactionsReport } from '../lib/printStatement'

interface Expense {
  id: string; category: string; amount: number; currency: string;
  note: string | null; date: string | null;
}

const CAT_ICONS: Record<string, { icon: string; bg: string; color: string }> = {
  'طعام':      { icon: 'fa-utensils',       bg: '#fef2f2', color: '#dc2626' },
  'مواصلات':   { icon: 'fa-car',            bg: '#eff6ff', color: '#2563eb' },
  'تسوق':      { icon: 'fa-bag-shopping',   bg: '#fdf4ff', color: '#9333ea' },
  'صحة':       { icon: 'fa-heart-pulse',    bg: '#f0fdf4', color: '#16a34a' },
  'ترفيه':     { icon: 'fa-gamepad',        bg: '#fff7ed', color: '#ea580c' },
  'فواتير':    { icon: 'fa-file-invoice',   bg: '#fefce8', color: '#ca8a04' },
  'تعليم':     { icon: 'fa-graduation-cap', bg: '#eff6ff', color: '#3b82f6' },
  'إيجار':     { icon: 'fa-house',          bg: '#f0fdf4', color: '#059669' },
  'أخرى':      { icon: 'fa-ellipsis',       bg: '#f8fafc', color: '#64748b' },
}

const CURRENCIES = ['EGP', 'SAR', 'USD']
const CUR_LABELS: Record<string, string> = { EGP: 'ج.م', SAR: 'ريال', USD: '$' }

const chipBtn = (active: boolean, activeColor = '#2563eb'): React.CSSProperties => ({
  padding: '.22rem .5rem', borderRadius: 20, border: 'none', cursor: 'pointer',
  background: active ? activeColor : '#243044',
  color: active ? '#fff' : '#94a3b8',
  fontSize: '.68rem', fontWeight: 600, fontFamily: 'Cairo, sans-serif',
})

const dateIn: React.CSSProperties = {
  background: '#243044', border: '1px solid rgba(255,255,255,.1)',
  borderRadius: 8, padding: '.28rem .5rem', color: '#e2e8f0',
  fontSize: '.72rem', outline: 'none', direction: 'ltr',
  fontFamily: 'Cairo, sans-serif', flex: 1, minWidth: 0,
}

export default function ExpensesSection({ onAdd }: { onAdd?: () => void }) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [manageCats, setManageCats] = useState(false)
  const [catF, setCatF] = useState('')
  const [curF, setCurF] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const today = new Date().toISOString().slice(0, 10)
  const month = today.slice(0, 7)

  useEffect(() => {
    async function load() {
      const supabase = createClient()
      const { data } = await supabase
        .from('mhfazte_expenses').select('*')
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(200)
      if (data) setExpenses(data as Expense[])
      setLoading(false)
    }
    load()
  }, [])

  const availableCats = [...new Set(expenses.map(e => e.category).filter(Boolean) as string[])]

  const filtered = expenses
    .filter(e => !catF || e.category === catF)
    .filter(e => !curF || e.currency === curF)
    .filter(e => !dateFrom || (e.date ?? '') >= dateFrom)
    .filter(e => !dateTo || (e.date ?? '') <= dateTo)

  const hasFilter = !!(catF || curF || dateFrom || dateTo)

  const fmt = (n: number, cur: string) =>
    `${(() => { const v = Number(n) || 0; return v % 1 === 0 ? String(v) : String(parseFloat(v.toFixed(2))) })()} ${cur}`

  const todayByCur = expenses.filter(e => e.date === today)
    .reduce((acc, e) => { acc[e.currency] = (acc[e.currency] ?? 0) + Number(e.amount); return acc }, {} as Record<string, number>)

  const monthByCur = expenses.filter(e => e.date?.startsWith(month))
    .reduce((acc, e) => { acc[e.currency] = (acc[e.currency] ?? 0) + Number(e.amount); return acc }, {} as Record<string, number>)

  const statText = (obj: Record<string, number>) =>
    Object.entries(obj).map(([c, v]) => fmt(v, c)).join(' · ') || '0.00'

  async function deleteExpense(id: string) {
    await createClient().from('mhfazte_expenses').delete().eq('id', id)
    setExpenses(prev => prev.filter(e => e.id !== id))
  }

  function printFiltered() {
    const rows = filtered.map(e => ({
      type: 'expense' as const,
      amount: e.amount,
      currency: e.currency,
      note: e.note,
      date: e.date,
      category: e.category,
    }))
    printTransactionsReport(rows, 'تقرير المصروفات')
  }

  return (
    <div className="section-anim">
      <div className="page-header">
        <span className="page-header-title">المصروفات</span>
        <div style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          {hasFilter && !loading && (
            <button onClick={printFiltered} style={{
              display: 'flex', alignItems: 'center', gap: '.3rem',
              padding: '.3rem .6rem', borderRadius: 8, border: 'none',
              background: 'rgba(37,99,235,.4)', color: '#fff',
              fontSize: '.72rem', fontWeight: 700, cursor: 'pointer',
              fontFamily: 'Cairo, sans-serif',
            }}>
              <i className="fas fa-print" style={{ fontSize: '.65rem' }} />
              طباعة ({filtered.length})
            </button>
          )}
          <button onClick={() => setManageCats(true)} style={{
            display: 'flex', alignItems: 'center', gap: '.3rem',
            padding: '.3rem .7rem', borderRadius: 8, border: 'none',
            background: 'rgba(251,191,36,.15)', color: '#fbbf24',
            fontSize: '.75rem', fontWeight: 700, cursor: 'pointer',
            fontFamily: 'Cairo, sans-serif',
          }}>
            <i className="fas fa-tags" style={{ fontSize: '.7rem' }} />
            فئات
          </button>
          {onAdd && (
            <button className="page-header-btn" onClick={onAdd}>
              <i className="fas fa-plus" />
            </button>
          )}
        </div>
      </div>
      {manageCats && (
        <ManageCategoriesModal onClose={() => setManageCats(false)} onSaved={() => {}} />
      )}

      {/* Stats */}
      <div style={{ display: 'flex', gap: '.6rem', padding: '.7rem .8rem 0' }}>
        <div className="stat-mini" style={{ background: '#fffbeb' }}>
          <div className="stat-mini-label">مصروف اليوم</div>
          <div style={{ color: '#d97706', lineHeight: 1.5, fontSize: '.85rem', fontWeight: 800 }}>{statText(todayByCur)}</div>
        </div>
        <div className="stat-mini" style={{ background: '#fef2f2' }}>
          <div className="stat-mini-label">مصروف الشهر</div>
          <div style={{ color: '#dc2626', lineHeight: 1.5, fontSize: '.85rem', fontWeight: 800 }}>{statText(monthByCur)}</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ padding: '.5rem .8rem .2rem', display: 'flex', flexDirection: 'column', gap: '.35rem' }}>

        {/* Category filter */}
        {availableCats.length > 0 && (
          <div style={{ display: 'flex', gap: '.3rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '.62rem', color: '#64748b', flexShrink: 0 }}>الفئة:</span>
            <button style={chipBtn(!catF, '#d97706')} onClick={() => setCatF('')}>الكل</button>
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

      {/* Expense list */}
      <div style={{ padding: '.6rem .8rem' }}>
        {loading ? (
          <div className="empty-state"><i className="fas fa-spinner fa-spin" /><p>جاري التحميل...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><i className="fas fa-receipt" /><p>لا توجد مصروفات</p></div>
        ) : (
          filtered.map(e => {
            const ci = CAT_ICONS[e.category] ?? CAT_ICONS['أخرى']
            return (
              <div key={e.id} className="expense-item">
                <div className="expense-cat-icon" style={{ background: ci.bg }}>
                  <i className={`fas ${ci.icon}`} style={{ color: ci.color }} />
                </div>
                <div className="expense-info">
                  <div className="expense-note">{e.note || e.category}</div>
                  <div className="expense-cat">{e.category} · {e.date ?? '—'}</div>
                </div>
                <div style={{ textAlign: 'left' }}>
                  <div className="expense-amount">
                    {(() => { const v = Number(e.amount) || 0; return v % 1 === 0 ? String(v) : String(parseFloat(v.toFixed(2))) })()}
                  </div>
                  <div style={{ fontSize: '.65rem', color: '#64748b' }}>{e.currency}</div>
                </div>
                <button onClick={() => deleteExpense(e.id)} className="tx-act-btn del">
                  <i className="fas fa-trash-can" />
                </button>
              </div>
            )
          })
        )}
      </div>
      <div style={{ height: '1.5rem' }} />
    </div>
  )
}
