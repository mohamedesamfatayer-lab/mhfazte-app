'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { GRADES, NO_GRADE, matchesGrade, byNameThenGrade } from '../grades'

interface Product { id: string; sku: string; name: string; grade: string | null; barcode: string | null; author: string; qty: number; min_stock: number; cost: number; price: number; category_id: string; category_name?: string }
interface Category { id: string; name: string }

export default function ProductsSection({ showToast }: { showToast: (m: string) => void }) {
  const [products, setProducts]   = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [search, setSearch]       = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [gradeFilter, setGradeFilter] = useState('')
  const [showForm, setShowForm]   = useState(false)
  const [editing, setEditing]     = useState<Product | null>(null)
  const [form, setForm]           = useState({ sku: '', name: '', grade: '', barcode: '', author: '', category_id: '', qty: '0', min_stock: '5', cost: '0', price: '0', description: '' })
  const [saving, setSaving]       = useState(false)

  async function load() {
    const sb = createClient()
    const [pRes, cRes] = await Promise.all([
      sb.from('maktaba_products').select('*').order('name'),
      sb.from('maktaba_categories').select('*').order('name'),
    ])
    const cats: Category[] = cRes.data ?? []
    setCategories(cats)
    const catMap = Object.fromEntries(cats.map(c => [c.id, c.name]))
    setProducts((pRes.data ?? []).map((p: any) => ({ ...p, category_name: catMap[p.category_id] ?? '' })).sort(byNameThenGrade))
  }

  useEffect(() => { load() }, [])

  // الكود التالي بالتسلسل: 0001، 0002، ... (أكبر كود رقمي موجود + 1)
  function nextSku() {
    const max = products.reduce((m, p) => (/^\d+$/.test(p.sku ?? '') ? Math.max(m, Number(p.sku)) : m), 0)
    return String(max + 1).padStart(4, '0')
  }

  // باركود داخلي EAN-13 بالتسلسل يبدأ بـ 210: 210 + 9 أرقام تسلسل + رقم تحقق
  // (الكاشير يستخدم 200 لباركوداته الداخلية، فلا يتكرر الرقم بين البرنامجين)
  function nextBarcode() {
    const used = new Set(products.map(p => p.barcode).filter(Boolean))
    let seq = products.reduce((m, p) => (/^210\d{10}$/.test(p.barcode ?? '') ? Math.max(m, Number(p.barcode!.slice(3, 12))) : m), 0)
    for (;;) {
      seq++
      const d = '210' + String(seq).padStart(9, '0')
      const sum = [...d].reduce((a, c, i) => a + Number(c) * (i % 2 === 0 ? 1 : 3), 0)
      const code = d + ((10 - (sum % 10)) % 10)
      if (!used.has(code)) return code
    }
  }

  function openNew() { setEditing(null); setForm({ sku: nextSku(), name: '', grade: '', barcode: nextBarcode(), author: '', category_id: '', qty: '0', min_stock: '5', cost: '0', price: '0', description: '' }); setShowForm(true) }
  function openEdit(p: Product) { setEditing(p); setForm({ sku: p.sku ?? '', name: p.name, grade: p.grade ?? '', barcode: p.barcode ?? '', author: p.author ?? '', category_id: p.category_id ?? '', qty: String(p.qty), min_stock: String(p.min_stock), cost: String(p.cost), price: String(p.price), description: '' }); setShowForm(true) }

  async function save() {
    if (!form.name.trim()) return showToast('اسم المنتج مطلوب')
    setSaving(true)
    const sb = createClient()
    // المنتج بدون كود أو باركود يأخذهما تلقائياً بالتسلسل عند الحفظ
    const payload = { ...form, sku: form.sku.trim() || nextSku(), grade: form.grade || null, barcode: form.barcode.trim() || nextBarcode(), qty: Number(form.qty), min_stock: Number(form.min_stock), cost: Number(form.cost), price: Number(form.price) }
    const { error } = editing
      ? await sb.from('maktaba_products').update(payload).eq('id', editing.id)
      : await sb.from('maktaba_products').insert(payload)
    if (error) { setSaving(false); return showToast('❌ تعذر الحفظ: ' + error.message) }
    setSaving(false); setShowForm(false); showToast(editing ? '✅ تم التحديث' : '✅ تمت الإضافة'); load()
  }

  async function del(id: string) {
    if (!confirm('حذف المنتج؟')) return
    await createClient().from('maktaba_products').delete().eq('id', id)
    showToast('🗑 تم الحذف'); load()
  }

  const filtered = products.filter(p =>
    (!search || p.name.includes(search) || (p.grade ?? '').includes(search) || (p.sku ?? '').includes(search) || (p.barcode ?? '').includes(search)) &&
    (!catFilter || p.category_id === catFilter) &&
    matchesGrade(p.grade, gradeFilter)
  )

  const inp = (style?: any) => ({
    background: '#1a2535', border: '1px solid rgba(255,255,255,.12)', borderRadius: 8,
    padding: '.45rem .7rem', color: '#e2e8f0', fontSize: '.8rem',
    fontFamily: 'Cairo,sans-serif', direction: 'rtl' as const, ...style,
  })

  return (
    <div style={{ padding: '.9rem', direction: 'rtl' }}>
      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '.6rem', marginBottom: '.9rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <button onClick={openNew} style={{
          background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8,
          padding: '.45rem 1rem', fontSize: '.8rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'Cairo,sans-serif',
          display: 'flex', alignItems: 'center', gap: '.4rem',
        }}>
          <i className="fas fa-plus" /> إضافة منتج
        </button>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="بحث..." style={{ ...inp(), flex: 1, minWidth: 160 }} />
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} style={inp()}>
          <option value="">كل الأصناف</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={gradeFilter} onChange={e => setGradeFilter(e.target.value)} style={inp()}>
          <option value="">كل الصفوف</option>
          <option value={NO_GRADE}>بدون صف</option>
          {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>

      {/* Table */}
      <div style={{ background: '#1e2d42', borderRadius: 12, border: '1px solid rgba(255,255,255,.07)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.75rem' }}>
          <thead>
            <tr style={{ background: 'rgba(255,255,255,.04)' }}>
              {['الكود','الاسم','الصف','المؤلف','الصنف','المخزون','سعر التكلفة','سعر البيع','إجراءات'].map(h => (
                <th key={h} style={{ padding: '.6rem .8rem', color: '#475569', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((p, i) => (
              <tr key={p.id} style={{ borderTop: '1px solid rgba(255,255,255,.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,.02)' }}>
                <td style={{ padding: '.55rem .8rem', color: '#475569' }}>{p.sku || '—'}</td>
                <td style={{ padding: '.55rem .8rem', color: '#e2e8f0', fontWeight: 600 }}>{p.name}</td>
                <td style={{ padding: '.55rem .8rem', color: '#fcd34d', whiteSpace: 'nowrap' }}>{p.grade || '—'}</td>
                <td style={{ padding: '.55rem .8rem', color: '#94a3b8' }}>{p.author || '—'}</td>
                <td style={{ padding: '.55rem .8rem', color: '#a3e635' }}>{p.category_name || '—'}</td>
                <td style={{ padding: '.55rem .8rem' }}>
                  <span style={{ color: Number(p.qty) <= Number(p.min_stock) ? '#f87171' : '#22c55e', fontWeight: 700 }}>{p.qty}</span>
                </td>
                <td style={{ padding: '.55rem .8rem', color: '#94a3b8' }}>{Number(p.cost).toFixed(2)}</td>
                <td style={{ padding: '.55rem .8rem', color: '#bbf7d0', fontWeight: 700 }}>{Number(p.price).toFixed(2)}</td>
                <td style={{ padding: '.55rem .8rem' }}>
                  <div style={{ display: 'flex', gap: '.4rem' }}>
                    <button onClick={() => openEdit(p)} style={{ background: 'rgba(96,165,250,.2)', color: '#60a5fa', border: 'none', borderRadius: 6, padding: '.25rem .5rem', cursor: 'pointer', fontFamily: 'Cairo,sans-serif', fontSize: '.7rem' }}>تعديل</button>
                    <button onClick={() => del(p.id)} style={{ background: 'rgba(248,113,113,.2)', color: '#f87171', border: 'none', borderRadius: 6, padding: '.25rem .5rem', cursor: 'pointer', fontFamily: 'Cairo,sans-serif', fontSize: '.7rem' }}>حذف</button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={9} style={{ padding: '2.5rem', textAlign: 'center', color: '#374151' }}>لا توجد منتجات</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Form modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false) }}>
          <div style={{ background: '#1e2d42', borderRadius: 14, padding: '1.4rem', width: '100%', maxWidth: 520, border: '1px solid rgba(255,255,255,.1)', direction: 'rtl' }}>
            <div style={{ fontWeight: 800, fontSize: '1rem', color: '#fff', marginBottom: '1rem' }}>{editing ? 'تعديل منتج' : 'إضافة منتج جديد'}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem', marginBottom: '.6rem' }}>
              {[
                { label: 'الاسم *', key: 'name' }, { label: 'المؤلف', key: 'author' },
                { label: 'الكود SKU', key: 'sku' }, { label: 'الباركود', key: 'barcode' },
              ].map(f => (
                <div key={f.key}>
                  <div style={{ fontSize: '.7rem', color: '#6b7280', marginBottom: '.3rem' }}>{f.label}</div>
                  <input value={(form as any)[f.key] ?? ''} onFocus={e => { if (f.key === 'barcode') e.target.select() }} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} style={{ ...inp(), width: '100%', boxSizing: 'border-box' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.6rem', marginBottom: '.6rem' }}>
              <div>
                <div style={{ fontSize: '.7rem', color: '#6b7280', marginBottom: '.3rem' }}>الصنف</div>
                <select value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))} style={{ ...inp(), width: '100%' }}>
                  <option value="">— بدون صنف —</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <div style={{ fontSize: '.7rem', color: '#6b7280', marginBottom: '.3rem' }}>الصف الدراسي</div>
                <select value={form.grade} onChange={e => setForm(p => ({ ...p, grade: e.target.value }))} style={{ ...inp(), width: '100%' }}>
                  <option value="">— بدون صف —</option>
                  {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
                  {form.grade && !GRADES.includes(form.grade) && <option value={form.grade}>{form.grade}</option>}
                </select>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '.6rem', marginBottom: '1rem' }}>
              {[
                { label: 'الكمية', key: 'qty' }, { label: 'الحد الأدنى', key: 'min_stock' },
                { label: 'سعر التكلفة', key: 'cost' }, { label: 'سعر البيع', key: 'price' },
              ].map(f => (
                <div key={f.key}>
                  <div style={{ fontSize: '.7rem', color: '#6b7280', marginBottom: '.3rem' }}>{f.label}</div>
                  <input type="number" value={(form as any)[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} style={{ ...inp(), width: '100%', boxSizing: 'border-box' }} />
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: '.6rem', justifyContent: 'flex-start' }}>
              <button onClick={() => setShowForm(false)} style={{ ...inp(), cursor: 'pointer', padding: '.45rem 1rem' }}>إلغاء</button>
              <button onClick={save} disabled={saving} style={{ background: '#16a34a', color: '#fff', border: 'none', borderRadius: 8, padding: '.45rem 1.2rem', fontSize: '.8rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'Cairo,sans-serif' }}>
                {saving ? '...' : (editing ? 'تحديث' : 'حفظ')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

