import { useCallback, useEffect, useMemo, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'
import { Check, Copy, Download, ExternalLink, Pencil, Plus, Printer, QrCode, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { getMyRestaurant } from '../../api/restaurant.api'
import { createTable, deleteTable, getTables, updateTable } from '../../api/table.api'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import './TablesPage.css'

const compactLegacyToken = (token) => {
  if (!/^[\da-f]{32}$/i.test(token)) return token
  return btoa(String.fromCharCode(...Uint8Array.from(token.match(/.{2}/g), (byte) => parseInt(byte, 16))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

const getTableUrl = (table, baseUrl) => {
  if (!baseUrl) return ''
  return new URL(`/menu/${compactLegacyToken(table.qrToken)}`, baseUrl).toString()
}

const getOnlineUrl = (restaurant, baseUrl) => restaurant && baseUrl ? new URL(`/online/${restaurant._id}`, baseUrl).toString() : ''

const fileName = (label) => label.trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'table'

const roundedRect = (context, x, y, width, height, radius) => {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
}

const fitFontSize = (context, text, maxWidth, startingSize) => {
  let size = startingSize
  context.font = `700 ${size}px Arial, sans-serif`
  while (context.measureText(text).width > maxWidth && size > 24) {
    size -= 2
    context.font = `700 ${size}px Arial, sans-serif`
  }
  return size
}

const loadLogo = (url) => new Promise((resolve) => {
  if (!url) return resolve(null)
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.onload = () => resolve(image)
  image.onerror = () => resolve(null)
  image.src = url
})

const downloadPoster = async (table, restaurant, qrCanvas, kind = 'TABLE QR') => {
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 1600
  const context = canvas.getContext('2d')
  const logo = await loadLogo(restaurant?.logo?.url)
  const name = restaurant?.name || 'Your Restaurant'
  const label = table.tableNumber

  context.fillStyle = '#edf2ed'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.shadowColor = 'rgba(20, 44, 35, 0.16)'
  context.shadowBlur = 34
  context.shadowOffsetY = 12
  roundedRect(context, 54, 42, 1092, 1516, 46)
  context.fillStyle = '#ffffff'
  context.fill()
  context.shadowColor = 'transparent'
  context.shadowBlur = 0
  context.shadowOffsetY = 0

  roundedRect(context, 54, 42, 1092, 540, 46)
  context.fillStyle = '#173d35'
  context.fill()
  context.fillRect(54, 250, 1092, 332)

  context.beginPath()
  context.arc(600, 198, 94, 0, Math.PI * 2)
  context.fillStyle = '#f4c56a'
  context.fill()
  if (logo) {
    context.save()
    context.beginPath()
    context.arc(600, 198, 84, 0, Math.PI * 2)
    context.clip()
    const scale = Math.max(168 / logo.width, 168 / logo.height)
    const width = logo.width * scale
    const height = logo.height * scale
    context.drawImage(logo, 600 - width / 2, 198 - height / 2, width, height)
    context.restore()
  } else {
    context.fillStyle = '#173d35'
    context.font = '700 76px Arial, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(name.trim().charAt(0).toUpperCase() || 'R', 600, 198)
  }

  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  const nameFont = fitFontSize(context, name, 940, 54)
  context.fillStyle = '#ffffff'
  context.font = `700 ${nameFont}px Arial, sans-serif`
  context.fillText(name, 600, 365, 940)

  context.font = '700 24px Arial, sans-serif'
  const badgeWidth = Math.min(850, Math.max(230, context.measureText(label).width + 72))
  roundedRect(context, (1200 - badgeWidth) / 2, 424, badgeWidth, 68, 34)
  context.fillStyle = '#f4c56a'
  context.fill()
  context.fillStyle = '#173d35'
  context.textBaseline = 'middle'
  context.fillText(label, 600, 458, badgeWidth - 44)

  context.textBaseline = 'alphabetic'
  context.fillStyle = '#173d35'
  context.font = '700 34px Arial, sans-serif'
  context.fillText('SCAN TO VIEW MENU', 600, 652)
  context.fillStyle = '#68766e'
  context.font = '400 24px Arial, sans-serif'
  context.fillText('Open your phone camera and point it here', 600, 694)

  if (qrCanvas) {
    context.imageSmoothingEnabled = false
    context.drawImage(qrCanvas, 300, 732, 600, 600)
  }

  context.fillStyle = '#e2e9e2'
  context.fillRect(190, 1394, 820, 2)
  context.fillStyle = '#173d35'
  context.font = '700 23px Arial, sans-serif'
  context.fillText('MADE FRESH, SERVED WITH CARE', 600, 1452)
  context.fillStyle = '#7a877f'
  context.font = '400 19px Arial, sans-serif'
  context.fillText(kind, 600, 1492)

  const anchor = document.createElement('a')
  anchor.href = canvas.toDataURL('image/png')
  anchor.download = `${fileName(label)}-menu-qr.png`
  anchor.click()
}

export default function TablesPage() {
  const [tables, setTables] = useState([])
  const [restaurant, setRestaurant] = useState(null)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const publicClientUrl = import.meta.env.VITE_PUBLIC_CLIENT_URL || ''
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [tableName, setTableName] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [downloadingId, setDownloadingId] = useState(null)

  const publicBaseUrl = useMemo(() => {
    try {
      const parsed = new URL(publicClientUrl.trim())
      return ['http:', 'https:'].includes(parsed.protocol) ? parsed.origin : ''
    } catch {
      return ''
    }
  }, [publicClientUrl])
  const onlineUrl = getOnlineUrl(restaurant, publicBaseUrl)

  const fetchTables = useCallback(async () => {
    setLoading(true)
    try {
      const response = await getTables()
      setTables(response.data.data.tables)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not load your table QR codes')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    Promise.allSettled([getTables(), getMyRestaurant()]).then(([tableResult, restaurantResult]) => {
      if (!mounted) return
      if (tableResult.status === 'fulfilled') setTables(tableResult.value.data.data.tables)
      else toast.error(tableResult.reason.response?.data?.message || 'Could not load your table QR codes')
      if (restaurantResult.status === 'fulfilled') setRestaurant(restaurantResult.value.data.data.restaurant)
      else toast.error(restaurantResult.reason.response?.data?.message || 'Could not load restaurant branding')
    }).finally(() => { if (mounted) setLoading(false) })
    return () => { mounted = false }
  }, [])

  const filteredTables = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return normalized ? tables.filter((table) => table.tableNumber.toLowerCase().includes(normalized)) : tables
  }, [query, tables])

  const openCreate = () => {
    setEditTarget(null)
    setTableName('')
    setModalOpen(true)
  }

  const openEdit = (table) => {
    setEditTarget(table)
    setTableName(table.tableNumber)
    setModalOpen(true)
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const name = tableName.trim()
    if (!name) return
    setSaving(true)
    try {
      if (editTarget) {
        await updateTable(editTarget._id, { tableNumber: name })
        toast.success('Table name updated')
      } else {
        await createTable({ tableNumber: name })
        toast.success('Table QR created')
      }
      setModalOpen(false)
      await fetchTables()
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save this table')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteTable(deleteTarget._id)
      setTables((current) => current.filter((table) => table._id !== deleteTarget._id))
      toast.success(`QR for ${deleteTarget.tableNumber} deleted`)
      setDeleteTarget(null)
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete this QR')
    } finally {
      setDeleting(false)
    }
  }

  const downloadQR = async (table) => {
    if (!publicBaseUrl) return toast.error('Set a valid public-client URL first')
    if (!restaurant) return toast.error('Restaurant branding is still loading')
    setDownloadingId(table._id)
    try {
      await downloadPoster(table, restaurant, document.getElementById(`qr-${table._id}`))
    } catch {
      toast.error('Could not create this print design')
    } finally {
      setDownloadingId(null)
    }
  }

  const copyLink = async (table) => {
    if (!publicBaseUrl) return toast.error('Set a valid public-client URL first')
    try {
      await navigator.clipboard.writeText(getTableUrl(table, publicBaseUrl))
      setCopiedId(table._id)
      window.setTimeout(() => setCopiedId((current) => current === table._id ? null : current), 1800)
      toast.success(`Link for ${table.tableNumber} copied`)
    } catch {
      toast.error('Could not copy the link. Check browser permissions.')
    }
  }

  const printAll = () => {
    if (query.trim()) {
      setQuery('')
      window.setTimeout(() => window.print(), 100)
      return
    }
    window.print()
  }

  const copyOnlineLink = async () => {
    try {
      await navigator.clipboard.writeText(onlineUrl)
      toast.success('Online ordering link copied')
    } catch { toast.error('Could not copy the link. Check browser permissions.') }
  }

  const downloadOnlineQR = async () => {
    if (!onlineUrl) return
    setDownloadingId('online')
    try {
      await downloadPoster({ tableNumber: 'ORDER ONLINE' }, restaurant, document.getElementById('qr-online'), 'ONLINE ORDER QR')
    } catch { toast.error('Could not create the online QR design') }
    finally { setDownloadingId(null) }
  }

  return (
    <main className="tables-page mx-auto flex max-w-6xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--color-primary)' }}>
            <QrCode size={15} /> Dine in
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Table QR codes</h1>
          <p className="mt-1 max-w-xl text-sm" style={{ color: 'var(--color-muted)' }}>
            Branded, table-specific QR cards ready to download and print.
          </p>
        </div>
        <div className="flex gap-2">
          {tables.length > 0 && <Button variant="secondary" disabled={!publicBaseUrl || !restaurant} onClick={printAll}><Printer size={15} /> Print all</Button>}
          <Button onClick={openCreate}><Plus size={16} /> Add table</Button>
        </div>
      </header>

      <section className="qr-destination">
        <div className="qr-destination-icon"><ExternalLink size={17} /></div>
        <div className="qr-destination-copy">
          <p>Public menu domain</p>
          <strong>{publicBaseUrl || 'Not configured'}</strong>
        </div>
        <span className={`qr-destination-status${publicBaseUrl ? ' is-ready' : ''}`}>{publicBaseUrl ? 'Ready' : 'Unavailable'}</span>
      </section>

      {!publicBaseUrl && <p className="qr-config-hint">QR download is unavailable until a public menu domain is configured.</p>}

      <section className="online-qr-section" aria-label="Online ordering QR">
        <div className="online-qr-copy"><span className="text-xs font-bold uppercase tracking-wider text-orange-600">Takeaway & delivery</span><h2 className="mt-1 text-lg font-semibold">Online ordering QR</h2><p className="mt-1 text-sm text-slate-500">Share this QR on social media, packaging or flyers. Guests choose takeaway or delivery at checkout.</p><div className="mt-4 flex flex-wrap gap-2"><Button variant="secondary" disabled={!onlineUrl} onClick={copyOnlineLink}><Copy size={15} /> Copy link</Button><Button disabled={!onlineUrl} loading={downloadingId === 'online'} onClick={downloadOnlineQR}><Download size={15} /> Download QR</Button></div></div>
        <div className="online-qr-code">{onlineUrl ? <QRCodeCanvas id="qr-online" value={onlineUrl} size={160} level="H" includeMargin /> : <span>Set the public menu domain to enable this QR.</span>}</div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-3 border-y py-3" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>{tables.length}</span>
          <span className="text-sm" style={{ color: 'var(--color-muted)' }}>{tables.length === 1 ? 'active table' : 'active tables'}</span>
        </div>
        {tables.length > 0 && (
          <label className="relative w-full sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--color-muted)' }} />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a table" className="w-full rounded-lg border bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-orange-400" style={{ borderColor: 'var(--color-border-2)' }} />
          </label>
        )}
      </section>

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : tables.length === 0 ? (
        <div className="flex min-h-72 flex-col items-center justify-center gap-3 border-y text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><QrCode size={25} /></div>
          <div><h2 className="font-semibold">Your tables start here</h2><p className="mt-1 text-sm text-slate-500">Create one QR for each dining table.</p></div>
          <Button onClick={openCreate} size="sm"><Plus size={15} /> Create first table</Button>
        </div>
      ) : filteredTables.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No tables match “{query}”.</p>
      ) : (
        <div className="qr-grid grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTables.map((table) => {
            const url = getTableUrl(table, publicBaseUrl)
            return (
              <Card key={table._id} className="qr-card flex flex-col p-4">
                <div className="mb-3 flex min-w-0 items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-base font-semibold" title={table.tableNumber}>{table.tableNumber}</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Unique table QR</p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <button type="button" onClick={() => openEdit(table)} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" title="Rename table" aria-label={`Rename ${table.tableNumber}`}><Pencil size={15} /></button>
                    <button type="button" onClick={() => setDeleteTarget(table)} className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" title="Delete table" aria-label={`Delete ${table.tableNumber}`}><Trash2 size={15} /></button>
                  </div>
                </div>

                <div className="qr-poster-preview">
                  <div className="qr-poster-brand">
                    <div className="qr-poster-logo">
                      {restaurant?.logo?.url ? <img src={restaurant.logo.url} alt="" /> : <span>{restaurant?.name?.charAt(0)?.toUpperCase() || 'R'}</span>}
                    </div>
                    <h3 title={restaurant?.name}>{restaurant?.name || 'Your Restaurant'}</h3>
                    <span className="qr-poster-table">{table.tableNumber}</span>
                  </div>
                  <p className="qr-poster-title">SCAN TO VIEW MENU</p>
                  <div className="qr-poster-code">
                    {url
                      ? <QRCodeCanvas id={`qr-${table._id}`} value={url} size={320} level="H" includeMargin />
                      : <div className="qr-poster-unconfigured"><QrCode size={35} /><span>Menu domain needed</span></div>}
                  </div>
                  <p className="qr-poster-foot">Open your phone camera and point it here</p>
                </div>

                <div className="qr-card-controls mt-3 grid grid-cols-2 gap-2">
                  <Button variant="secondary" disabled={!publicBaseUrl || !restaurant} loading={downloadingId === table._id} onClick={() => downloadQR(table)}><Download size={15} /> Print design</Button>
                  <Button variant="secondary" disabled={!publicBaseUrl} onClick={() => copyLink(table)}>{copiedId === table._id ? <Check size={15} /> : <Copy size={15} />}{copiedId === table._id ? 'Copied' : 'Copy link'}</Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editTarget ? 'Rename table' : 'Create a table QR'} maxWidth="max-w-sm">
        <form onSubmit={handleSave} className="flex flex-col gap-4">
          <Input label="Table name or number" placeholder="e.g. Table 01, Patio 2" value={tableName} onChange={(event) => setTableName(event.target.value)} maxLength={80} autoFocus />
          <p className="text-xs text-slate-500">A permanent, unique QR token is assigned to this table.</p>
          <div className="mt-2 flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving} disabled={!tableName.trim()}>{editTarget ? 'Save name' : 'Create QR'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete table QR" maxWidth="max-w-sm">
        <p className="mb-5 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          Delete <strong>{deleteTarget?.tableNumber}</strong>? Its printed QR will stop opening the menu.
        </p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setDeleteTarget(null)}>Keep table</Button>
          <Button type="button" variant="danger" loading={deleting} onClick={handleDelete}>Delete QR</Button>
        </div>
      </Modal>
    </main>
  )
}
