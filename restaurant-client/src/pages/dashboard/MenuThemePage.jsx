import { useEffect, useState } from 'react'
import { Check, Moon, Sun, SwatchBook } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMyRestaurant, updateMyRestaurant } from '../../api/restaurant.api'
import Spinner from '../../components/ui/Spinner'

const themes = [
  { id: 'bistro', name: 'Bistro', description: 'Warm, welcoming and made for neighbourhood favourites.', accent: '#b45335', bg: '#f8f7f4', card: '#fff', title: 'Sunday roast', type: 'Playfair Display' },
  { id: 'editorial', name: 'Editorial', description: 'Understated, refined styling for a considered menu.', accent: '#805744', bg: '#f5f1ed', card: '#fffdfa', title: 'Seasonal plate', type: 'serif' },
  { id: 'midnight', name: 'Midnight', description: 'A fresh, modern look with deep greens and crisp details.', accent: '#3d8b77', bg: '#edf3ef', card: '#fff', title: 'Garden bowl', type: 'sans-serif' },
]
export default function MenuThemePage() {
  const [restaurant, setRestaurant] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [mode, setMode] = useState('light')
  useEffect(() => { getMyRestaurant().then(({ data }) => setRestaurant(data.data.restaurant)).catch(error => toast.error(error.response?.data?.message || 'Could not load settings')).finally(() => setLoading(false)) }, [])
  const choose = async menuTheme => {
    setSaving(true)
    try { const { data } = await updateMyRestaurant({ menuTheme }); setRestaurant(data.data.restaurant); toast.success('Menu theme saved') }
    catch (error) { toast.error(error.response?.data?.message || 'Could not save theme') }
    finally { setSaving(false) }
  }
  if (loading || !restaurant) return <div className="flex h-64 items-center justify-center"><Spinner size="lg" /></div>
  return <div className="mx-auto flex max-w-5xl flex-col gap-6"><header><p className="text-xs font-bold uppercase tracking-widest text-orange-600">CUSTOMER EXPERIENCE</p><h1 className="mt-1 text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Menu appearance</h1><p className="mt-1 text-sm" style={{ color: 'var(--color-muted)' }}>Choose how your menu looks when a guest scans a table QR.</p></header><section className="grid gap-4 md:grid-cols-3">{themes.map(theme => <button key={theme.id} disabled={saving} onClick={() => choose(theme.id)} className="group overflow-hidden rounded-2xl border text-left transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-60" style={{ background: 'var(--color-surface)', borderColor: restaurant.menuTheme === theme.id ? 'var(--color-primary)' : 'var(--color-border)' }}><div className="relative p-4" style={{ background: theme.bg }}><div className="rounded-xl border p-3 shadow-sm" style={{ background: theme.card, borderColor: '#e7e1d8' }}><div className="mb-3 h-14 rounded-lg" style={{ background: `linear-gradient(120deg, ${theme.accent}66, ${theme.accent}22)` }} /><span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: theme.accent }}>THE MENU</span><div className="mt-1 text-sm font-bold" style={{ color: '#262a26', fontFamily: theme.type }}>{theme.title}</div><div className="mt-2 flex items-center justify-between border-t border-stone-100 pt-2"><span className="text-[8px] text-stone-500">Fresh and delicious</span><span className="rounded-md px-2 py-1 text-[8px] font-bold text-white" style={{ background: theme.accent }}>+ Add</span></div></div>{restaurant.menuTheme === theme.id && <span className="absolute right-6 top-6 grid h-7 w-7 place-items-center rounded-full bg-white text-emerald-600 shadow"><Check size={16} /></span>}</div><div className="p-4"><div className="flex items-center gap-2"><SwatchBook size={16} className="text-orange-600" /><h2 className="font-semibold" style={{ color: 'var(--color-text)' }}>{theme.name}</h2></div><p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--color-muted)' }}>{theme.description}</p></div></button>)}</section><section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}><div><h2 className="text-sm font-semibold" style={{ color: 'var(--color-text)' }}>Customer colour mode</h2><p className="mt-1 text-xs" style={{ color: 'var(--color-muted)' }}>Guests can switch between light and dark on their menu.</p></div><div className="flex rounded-lg border p-1" style={{ borderColor: 'var(--color-border)' }}><button onClick={() => setMode('light')} className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold" style={{ background: mode === 'light' ? 'var(--color-primary-bg)' : 'transparent', color: mode === 'light' ? 'var(--color-primary)' : 'var(--color-muted)' }}><Sun size={14} /> Light</button><button onClick={() => setMode('dark')} className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold" style={{ background: mode === 'dark' ? 'var(--color-primary-bg)' : 'transparent', color: mode === 'dark' ? 'var(--color-primary)' : 'var(--color-muted)' }}><Moon size={14} /> Dark</button></div></section></div>
}
