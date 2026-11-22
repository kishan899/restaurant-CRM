import { useEffect, useState } from 'react'
import { Check, Moon, Sun } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMyRestaurant, updateMyRestaurant } from '../../api/restaurant.api'
import Spinner from '../../components/ui/Spinner'

const themes = [
  { id: 'bistro', name: 'Bistro', description: 'Warm and familiar, with gentle serif headings.', display: 'Playfair Display, Georgia, serif', light: { page: '#f7f5f0', surface: '#fffefa', ink: '#282722', muted: '#6f6d66', line: '#e5e0d7', accent: '#95543b' }, dark: { page: '#191a18', surface: '#242521', ink: '#f4f0e8', muted: '#b3afa5', line: '#3c3b34', accent: '#dea783' } },
  { id: 'editorial', name: 'Editorial', description: 'Quiet, refined and centred on the dishes.', display: 'Georgia, serif', light: { page: '#faf9f6', surface: '#fff', ink: '#272725', muted: '#6b6a66', line: '#e7e5e0', accent: '#66534a' }, dark: { page: '#1b1b1a', surface: '#252523', ink: '#f3f1eb', muted: '#b5b2ab', line: '#3d3d39', accent: '#d4b9a7' } },
  { id: 'midnight', name: 'Midnight', description: 'Clean modern type with a deep green accent.', display: 'DM Sans, sans-serif', light: { page: '#f5f7f4', surface: '#fff', ink: '#202c28', muted: '#68766f', line: '#dfe6e1', accent: '#276a55' }, dark: { page: '#121c19', surface: '#1c2a25', ink: '#eef5ef', muted: '#a6b9ac', line: '#34473d', accent: '#8acbad' } },
  { id: 'crave', name: 'Crave', description: 'Bright, image-led browsing for quick choices.', display: 'DM Sans, sans-serif', light: { page: '#f7f8fa', surface: '#fff', ink: '#26292c', muted: '#6a7077', line: '#e5e8ea', accent: '#e66a27', soft: '#fff0e6' }, dark: { page: '#15191d', surface: '#22282c', ink: '#f4f5f2', muted: '#afb8ba', line: '#394247', accent: '#ff995f', soft: '#392c26' } },
]

function ThemePreview({ theme, mode, restaurantName }) {
  const color = theme[mode]
  if (theme.id === 'crave') return <div className="p-4" style={{ background: color.page, color: color.ink }}>
    <div className="overflow-hidden rounded-lg border" style={{ background: color.surface, borderColor: color.line }}>
      <div className="flex items-center justify-between border-b px-3 py-2.5" style={{ borderColor: color.line }}><b className="max-w-[150px] truncate text-[10px]">{restaurantName}</b><span className="text-[8px]" style={{ color: color.muted }}>Table 04</span></div>
      <div className="m-2 rounded-lg px-3 py-3" style={{ background: color.soft }}><div className="text-[7px] font-bold uppercase tracking-widest" style={{ color: color.accent }}>OUR MENU</div><div className="mt-1 truncate text-base font-bold leading-none">{restaurantName}</div></div>
      <div className="mx-2 rounded-md border px-2 py-1.5 text-[8px]" style={{ borderColor: color.line, color: color.muted }}>⌕ &nbsp; Search dishes</div>
      <div className="flex gap-1 px-2 py-2"><span className="rounded-full px-2 py-1 text-[7px] font-bold" style={{ background: color.accent, color: '#202427' }}>All items</span><span className="rounded-full border px-2 py-1 text-[7px]" style={{ borderColor: color.line }}>Starters</span></div>
      <div className="px-2 pb-2"><b className="text-[10px]">Starters</b>{[['Paneer Tikka', '₹180'], ['Crispy Corn', '₹140']].map(([name, price]) => <div key={name} className="mt-1.5 flex items-center gap-2 rounded-lg border p-1.5" style={{ borderColor: color.line }}><div className="h-8 w-8 shrink-0 rounded-md" style={{ background: color.soft }} /><div className="min-w-0 flex-1"><div className="truncate text-[8px] font-bold">{name}</div><div className="text-[8px]">{price}</div></div><span className="rounded px-1.5 py-1 text-[7px] font-bold" style={{ background: color.accent, color: '#202427' }}>Add</span></div>)}</div>
    </div>
  </div>
  return <div className="p-4" style={{ background: color.page, color: color.ink }}>
    <div className="overflow-hidden rounded-lg border" style={{ background: color.surface, borderColor: color.line }}>
      <div className="flex items-center justify-between border-b px-3 py-2.5" style={{ borderColor: color.line }}><b className="max-w-[160px] truncate text-[10px]">{restaurantName}</b><span className="text-[8px]" style={{ color: color.muted }}>Table 04</span></div>
      <div className="px-3 py-3"><div className="text-[7px] font-bold uppercase tracking-widest" style={{ color: color.accent }}>OUR MENU</div><div className="mt-1 text-lg leading-none" style={{ fontFamily: theme.display }}>{restaurantName}</div></div>
      <div className="border-t px-3 py-2" style={{ borderColor: color.line }}><div className="flex items-center justify-between"><b className="text-[11px]" style={{ fontFamily: theme.display }}>Menu</b><span className="rounded border px-2 py-1 text-[8px]" style={{ borderColor: color.line, color: color.muted }}>Search dishes</span></div><div className="mt-2 flex gap-1"><span className="rounded border px-2 py-1 text-[7px]" style={{ borderColor: color.line }}>All items</span><span className="px-2 py-1 text-[7px]" style={{ color: color.muted }}>Starters</span><span className="px-2 py-1 text-[7px]" style={{ color: color.muted }}>Mains</span></div></div>
      <div className="px-3 pb-2"><div className="border-b py-2 text-xs" style={{ borderColor: color.line, fontFamily: theme.display }}>Starters</div>{[['Paneer Tikka', '₹180'], ['Crispy Corn', '₹140']].map(([name, price]) => <div key={name} className="flex items-center justify-between gap-2 border-b py-2" style={{ borderColor: color.line }}><span className="text-[9px] font-semibold">{name}</span><span className="ml-auto text-[9px] font-semibold">{price}</span><span className="rounded border px-1.5 py-0.5 text-[8px] font-bold" style={{ borderColor: color.accent, color: color.accent }}>Add</span></div>)}</div>
    </div>
  </div>
}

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

  return <div className="mx-auto flex max-w-6xl flex-col gap-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">CUSTOMER EXPERIENCE</p><h1 className="mt-1 text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Menu appearance</h1><p className="mt-1 text-sm" style={{ color: 'var(--color-muted)' }}>Pick a look for your table menu. Every theme keeps dishes easy to browse.</p></div><div className="flex rounded-lg border p-1" style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}><button onClick={() => setMode('light')} className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold" style={{ background: mode === 'light' ? 'var(--color-primary-bg)' : 'transparent', color: mode === 'light' ? 'var(--color-primary)' : 'var(--color-muted)' }}><Sun size={14} /> Light preview</button><button onClick={() => setMode('dark')} className="flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold" style={{ background: mode === 'dark' ? 'var(--color-primary-bg)' : 'transparent', color: mode === 'dark' ? 'var(--color-primary)' : 'var(--color-muted)' }}><Moon size={14} /> Dark preview</button></div></header>
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{themes.map(theme => <button key={theme.id} disabled={saving} onClick={() => choose(theme.id)} className="overflow-hidden rounded-xl border text-left transition hover:shadow-md disabled:opacity-60" style={{ background: 'var(--color-surface)', borderColor: restaurant.menuTheme === theme.id ? 'var(--color-primary)' : 'var(--color-border)' }}><ThemePreview theme={theme} mode={mode} restaurantName={restaurant.name} /><div className="flex items-start justify-between gap-3 border-t p-4" style={{ borderColor: 'var(--color-border)' }}><div><h2 className="font-semibold" style={{ color: 'var(--color-text)' }}>{theme.name}</h2><p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--color-muted)' }}>{theme.description}</p></div>{restaurant.menuTheme === theme.id && <span className="grid h-6 w-6 flex-none place-items-center rounded-full bg-emerald-100 text-emerald-700"><Check size={15} /></span>}</div></button>)}</section>
    <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Guests can switch between light and dark on their menu. This control changes the previews only.</p>
  </div>
}
