'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase'
import ModalBase, { FormGroup, inputSt, CurrencyToggle, BtnPrimary, BtnOutline, type Currency } from './ModalBase'

interface Props { onClose: () => void; onSaved: () => void }

export default function CustodyDepositModal({ onClose, onSaved }: Props) {
  const [currency, setCurrency] = useState<Currency>('SAR')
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

    const { data: acc } = await supabase.from('mhfazte_account').select('custody').eq('user_id', user.id).single()
    const custody: Record<string, number> = (acc as any)?.custody ?? {}
    custody[currency] = (custody[currency] ?? 0) + amt

    await supabase.from('mhfazte_account').upsert({ user_id: user.id, custody }, { onConflict: 'user_id' })

    await supabase.from('mhfazte_transactions').insert({
      user_id: user.id,
      type: 'custody_in',
      amount: amt,
      currency,
      note: note || null,
      date,
    })

    setLoading(false)
    onSaved()
    onClose()
  }

  return (
    <ModalBase title="استلام عهدة" onClose={onClose}>

      <div style={{
        background: 'rgba(245,158,11,.12)', border: '1px solid rgba(245,158,11,.3)',
        borderRadius: 10, padding: '.55rem .8rem', marginBottom: '1rem',
        fontSize: '.78rem', color: '#fbbf24', lineHeight: 1.5,
      }}>
        <i className="fas fa-briefcase" style={{ marginLeft: '.4rem' }} />
        العهدة رصيد منفصل عن رصيدك الشخصي — الصرف منها لا يأثر على رصيدك الشخصي
      </div>

      <FormGroup label="العملة">
        <CurrencyToggle value={currency} onChange={setCurrency} />
      </FormGroup>

      <FormGroup label="مبلغ العهدة">
        <input type="number" value={amount} onChange={e => setAmount(e.target.value)}
          placeholder="0.00" inputMode="decimal" style={inputSt} />
      </FormGroup>

      <FormGroup label="التاريخ">
        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={inputSt} />
      </FormGroup>

      <FormGroup label="ملاحظة (اختياري)">
        <input type="text" value={note} onChange={e => setNote(e.target.value)}
          placeholder="مثال: عهدة السفر" style={inputSt} />
      </FormGroup>

      {error && <div style={{ color: '#f87171', fontSize: '.8rem', marginBottom: '.8rem' }}>{error}</div>}

      <BtnPrimary onClick={save} loading={loading}>استلام العهدة</BtnPrimary>
      <BtnOutline onClick={onClose}>إلغاء</BtnOutline>
    </ModalBase>
  )
}
