'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'

export default function CategoriesSection({ showToast }: { showToast: (m: string) => void }) {
  const [cats, setCats]   = useState<any[]>([])
  const [name, setName]   = useState('')
  const [editing, setEditing] = useState<any>(null)
  const [saving, setSaving]   = useState(false)

  async function load() { const { data } = await createClient().from('maktaba_categories').select('*').order('name'); setCats(data ?? []) }
  useEffect(() => { load() }, [])

  async function save() {
    if (!name.trim()) return
    setSaving(true)
    const sb = createClient()
    if (editing) { await sb.from('maktaba_categories').update({ name }).eq('id', editing.id) }
    else { await sb.from('maktaba_categories').insert({ name }) }
    setSaving(false); setName(''); setEditing(null); showToast(editing ? '✅ تم التحديث' : '✅ تمت الإضافة'); load()
  }

  async function del(id: string) {
    if (!confirm('حذف الصنف؟')) return
    await createClient().from('maktaba_categories').delete().eq('id', id)
    showToast('🗑 تم الحذف'); load()
  }

  const inp = (style?: any) => ({ background: '#ffffff', border: '1px solid rgba(15,23,42,.22)', borderRadius: 8, padding: '.45rem .7rem', color: '#1e293b', fontSize: '.88rem', fontFamily: 'Cairo,sans-serif', direction: 'rtl' as const, ...style })

  return (
    <div style={{ padding: '.9rem', direction: 'rtl', maxWidth: 560 }}>
      <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid rgba(15,23,42,.1)', padding: '1rem', marginBottom: '1rem' }}>
        <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '.85rem', marginBottom: '.7rem' }}>{editing ? 'تعديل صنف' : 'إضافة صنف جديد'}</div>
        <div style={{ display: 'flex', gap: '.6rem' }}>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="اسم الصنف..." style={{ ...inp(), flex: 1 }} onKeyDown={e => e.key === 'Enter' && save()} />
          {editing && <button onClick={() => { setEditing(null); setName('') }} style={{ ...inp(), cursor: 'pointer', color: '#475569', padding: '.45rem .7rem' }}>إلغاء</button>}
          <button onClick={save} disabled={saving} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '.45rem 1rem', fontSize: '.88rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'Cairo,sans-serif' }}>
            {saving ? '...' : (editing ? 'تحديث' : 'إضافة')}
          </button>
        </div>
      </div>

      <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid rgba(15,23,42,.1)', overflow: 'hidden' }}>
        {cats.map((c, i) => (
          <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.65rem 1rem', borderTop: i > 0 ? '1px solid rgba(15,23,42,.06)' : 'none' }}>
            <div style={{ display: 'flex', gap: '.5rem' }}>
              <button onClick={() => { setEditing(c); setName(c.name) }} style={{ background: 'rgba(96,165,250,.2)', color: '#2563eb', border: 'none', borderRadius: 6, padding: '.22rem .5rem', cursor: 'pointer', fontFamily: 'Cairo,sans-serif', fontSize: '.78rem' }}>تعديل</button>
              <button onClick={() => del(c.id)} style={{ background: 'rgba(248,113,113,.2)', color: '#dc2626', border: 'none', borderRadius: 6, padding: '.22rem .5rem', cursor: 'pointer', fontFamily: 'Cairo,sans-serif', fontSize: '.78rem' }}>حذف</button>
            </div>
            <span style={{ fontSize: '.9rem', color: '#1e293b' }}>{c.name}</span>
          </div>
        ))}
        {cats.length === 0 && <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b', fontSize: '.88rem' }}>لا توجد أصناف بعد</div>}
      </div>
    </div>
  )
}

