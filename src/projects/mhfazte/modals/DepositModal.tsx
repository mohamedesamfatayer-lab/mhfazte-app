'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import ModalBase, { FormGroup, inputSt, CurrencyToggle, BtnPrimary, BtnOutline, type Currency } from './ModalBase'

type Source = 'personal' | 'custody'

interface Props { onClose: () => void; onSaved: () => void }

export default function DepositModal({ onClose, onSaved }: Props) {
  const [source, setSource] = useState<Source>('personal')
  const [currency, setCurrency] = useState<Currency>('EGP')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function save() {
    if (!amount || isNaN(Number(amount))) { setError('أدخل المبلغ'); return }
    setLoading(true); setError('')
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setError('غير مسجل'); setLoading(false); return }

    const amt = Number(amount)

    if (source === 'personal') {
      const { data: acc } = await supabase.from('mhfazte_account').select('balances').eq('user_id', user.id).single()
      const balances: Record<string, number> = (acc as any)?.balances ?? {}
      balances[currency] = (balances[currency] ?? 0) + amt
      const { error: e1 } = await supabase.from('mhfazte_account').upsert({ user_id: user.id, balances }, { onConflict: 'user_id' })
      if (e1) { setError('خطأ في الحفظ: ' + e1.message); setLoading(false); return }
      await supabase.from('mhfazte_transactions').insert({
        user_id: user.id, type: 'deposit', amount: amt, currency, note: note || null, date,
      })
    } else {
      const { data: acc } = await supabase.from('mhfazte_account').select('custody').eq('user_id', user.id).single()
      const custody: Record<string, number> = (acc as any)?.custody ?? {}
      custody[currency] = (custody[currency] ?? 0) + amt
      const { error: e2 } = await supabase.from('mhfazte_account').upsert({ user_id: user.id, custody }, { onConflict: 'user_id' })
      if (e2) { setError('خطأ في حفظ العهدة: ' + e2.message); setLoading(false); return }
      await supabase.from('mhfazte_transactions').insert({
        user_id: user.id, type: 'custody_in', amount: amt, currency, note: note || null, date,
      })
    }

    setLoading(false)
    onSaved()
    onClose()
  }

  return (
    <ModalBase title="إضافة رصيد" onClose={onClose}>

      {/* Source toggle */}
      <FormGroup label="نوع الرصيد">
        <div style={{ display: 'flex', gap: '.4rem' }}>
          <button onClick={() => { setSource('personal'); setCurrency('EGP') }} style={{
            flex: 1, padding: '.5rem', borderRadius: 9, cursor: 'pointer',
            background: source === 'personal' ? 'rgba(37,99,235,.4)' : 'rgba(255,255,255,.07)',
            color: source === 'personal' ? '#fff' : '#94a3b8',
            fontSize: '.82rem', fontWeight: 700, fontFamily: 'Cairo, sans-serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.4rem',
            border: source === 'personal' ? '1px solid rgba(37,99,235,.5)' : '1px solid rgba(255,255,255,.1)',
          }}>
            <i className="fas fa-wallet" style={{ fontSize: '.78rem' }} />
            رصيد شخصي
          </button>
          <button onClick={() => { setSource('custody'); setCurrency('SAR') }} style={{
            flex: 1, padding: '.5rem', borderRadius: 9, cursor: 'pointer',
            background: source === 'custody' ? 'rgba(245,158,11,.4)' : 'rgba(255,255,255,.07)',
            color: source === 'custody' ? '#fff' : '#94a3b8',
            fontSize: '.82rem', fontWeight: 700, fontFamily: 'Cairo, sans-serif',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '.4rem',
            border: source === 'custody' ? '1px solid rgba(245,158,11,.5)' : '1px solid rgba(255,255,255,.1)',
          }}>
            <i className="fas fa-briefcase" style={{ fontSize: '.78rem' }} />
            عهدة
          </button>
        </div>
      </FormGroup>

      <FormGroup label="العملة">
        <CurrencyToggle value={currency} onChange={setCurrency} />
      </FormGroup>

      <FormGroup label="المبلغ">
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
          placeholder="0.00" inputMode="decimal" style={inputSt} />
      </FormGroup>

      <FormGroup label="التاريخ">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputSt} />
      </FormGroup>

      <FormGroup label="ملاحظة (اختياري)">
        <input type="text" value={note} onChange={e => setNote(e.target.value)}
          placeholder="" style={inputSt} />
      </FormGroup>

      {error && <div style={{ color: '#f87171', fontSize: '.8rem', marginBottom: '.8rem' }}>{error}</div>}

      <BtnPrimary onClick={save} loading={loading}>
        {source === 'custody' ? 'إضافة للعهدة' : 'إضافة للرصيد'}
      </BtnPrimary>
      <BtnOutline onClick={onClose}>إلغاء</BtnOutline>
    </ModalBase>
  )
}
