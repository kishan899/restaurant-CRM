import { useEffect, useRef, useState } from 'react'
import { useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { ArrowLeft, BriefcaseBusiness, House, LocateFixed, MapPin, Tag } from 'lucide-react'
import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'
import { createGuestAddress, getAddressForPin } from '../api/public.api'

const mapToken = import.meta.env.VITE_MAPBOX_TOKEN || ''
const initialCenter = [78.9629, 20.5937]
const addressFields = [
  { name: 'houseFlat', label: 'House / Flat number', placeholder: 'e.g. Flat 204', maxLength: 80, required: true },
  { name: 'floor', label: 'Floor', placeholder: 'e.g. 2nd', maxLength: 40 },
  { name: 'buildingStreet', label: 'Building / Street', placeholder: 'e.g. Rose Apartments, MG Road', maxLength: 120, required: true },
]
const labels = [{ name: 'Home', Icon: House }, { name: 'Work', Icon: BriefcaseBusiness }, { name: 'Other', Icon: Tag }]

export default function AddressPage() {
  const { restaurantId } = useParams()
  const navigate = useNavigate()
  const { onAddressSaved } = useOutletContext()
  const mapContainer = useRef(null)
  const map = useRef(null)
  const [pin, setPin] = useState(null)
  const [form, setForm] = useState({ label: 'Home', houseFlat: '', floor: '', buildingStreet: '' })
  const [resolvedLocation, setResolvedLocation] = useState(null)
  const [lookupError, setLookupError] = useState('')
  const [lookingUp, setLookingUp] = useState(false)
  const [lookupAttempt, setLookupAttempt] = useState(0)
  const [locating, setLocating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [mapError, setMapError] = useState('')
  const [mapReady, setMapReady] = useState(false)
  const [mapAttempt, setMapAttempt] = useState(0)
  const location = pin && resolvedLocation?.pin.latitude === pin.latitude && resolvedLocation?.pin.longitude === pin.longitude ? resolvedLocation.address : null

  useEffect(() => {
    if (!pin) return undefined
    const controller = new AbortController()
    setLookingUp(true)
    setLookupError('')
    const timer = window.setTimeout(async () => {
      try {
        const address = await getAddressForPin(restaurantId, pin, controller.signal)
        if (!controller.signal.aborted) setResolvedLocation({ pin, address })
      } catch (requestError) {
        if (!controller.signal.aborted) setLookupError(requestError.response?.data?.message || 'Could not find this address. Try the pin again.')
      } finally {
        if (!controller.signal.aborted) setLookingUp(false)
      }
    }, 700)
    return () => { window.clearTimeout(timer); controller.abort() }
  }, [pin, restaurantId, lookupAttempt])

  useEffect(() => {
    if (!mapToken || !mapContainer.current) return undefined
    if (!mapboxgl.supported()) {
      setMapError('This browser cannot display the interactive map. Use your current location or try another browser.')
      return undefined
    }
    setMapError('')
    setMapReady(false)
    mapboxgl.accessToken = mapToken
    let instance
    try {
      instance = new mapboxgl.Map({ container: mapContainer.current, style: 'mapbox://styles/mapbox/streets-v12', center: initialCenter, zoom: 4 })
    } catch {
      setMapError('Could not start the map on this device. Try another browser or use your current location.')
      return undefined
    }
    map.current = instance
    let loaded = false
    const timeout = window.setTimeout(() => {
      if (!loaded) setMapError('Map is taking too long to load. Check your connection and try again.')
    }, 15000)
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => instance.resize()) : null
    observer?.observe(mapContainer.current)
    instance.on('load', () => {
      loaded = true
      window.clearTimeout(timeout)
      instance.resize()
      setMapReady(true)
      setMapError('')
    })
    instance.on('error', () => {
      if (!loaded) setMapError('Map tiles could not load. Check the Mapbox token and your connection, then retry.')
    })
    instance.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right')
    const updatePin = () => {
      const center = instance.getCenter()
      setPin({ latitude: center.lat, longitude: center.lng })
    }
    instance.on('dragend', updatePin)
    instance.on('click', event => {
      instance.easeTo({ center: event.lngLat })
      setPin({ latitude: event.lngLat.lat, longitude: event.lngLat.lng })
    })
    return () => { window.clearTimeout(timeout); observer?.disconnect(); map.current = null; instance.remove() }
  }, [mapAttempt])

  const locate = () => {
    if (!navigator.geolocation) return setError('Location is unavailable on this device.')
    setLocating(true)
    setError('')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const next = { latitude: coords.latitude, longitude: coords.longitude }
      setPin(next)
      map.current?.flyTo({ center: [next.longitude, next.latitude], zoom: 16 })
      setLocating(false)
    }, () => {
      setError('Could not get your location. Allow location access or move the map to your address.')
      setLocating(false)
    }, { enableHighAccuracy: true, timeout: 12000 })
  }

  const save = async event => {
    event.preventDefault()
    if (saving) return
    if (!pin) return setError('Select your delivery location on the map first.')
    if (!location) return setError('Wait for the map address to load, then try again.')
    setSaving(true)
    setError('')
    try {
      const address = await createGuestAddress(restaurantId, { ...form, ...location, ...pin })
      onAddressSaved(address)
      navigate(`/online/${restaurantId}`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not save this address.')
    } finally { setSaving(false) }
  }

  return <div className="address-page" role="dialog" aria-modal="true" aria-label="Add delivery address">
    <div className="address-header"><button type="button" onClick={() => navigate(`/online/${restaurantId}`)} aria-label="Back to checkout"><ArrowLeft size={20} /></button><div><strong>Add delivery address</strong><span>Place the pin at your delivery entrance</span></div></div>
    <div className="address-map-area">
      {mapToken ? <><div className="address-map" ref={mapContainer} />{mapReady && <div className="address-center-pin"><MapPin size={36} fill="currentColor" /></div>}{!mapReady && !mapError && <div className="address-map-message">Loading map…</div>}{mapError && <div className="address-map-message" role="alert"><span>{mapError}</span><button type="button" onClick={() => setMapAttempt(value => value + 1)}>Retry map</button></div>}</> : <div className="address-map-unavailable">Mapbox token is missing. Add VITE_MAPBOX_TOKEN and restart the public client.</div>}
      <button type="button" className="address-locate" onClick={locate} disabled={locating}><LocateFixed size={17} />{locating ? 'Locating…' : 'Use my location'}</button>
    </div>
    <form className="address-form" onSubmit={save}>
      <div className="address-form-heading"><span className="address-form-handle" /><h1>Location details</h1><p>Set the pin above, then add your house details.</p></div>
      <div className="address-map-details"><MapPin size={18} /><div><strong>Area / Locality</strong><p>{location ? location.area : lookingUp ? 'Finding address for this pin…' : lookupError || 'Move the map or use your location to select a pin'}</p>{location && <small>{location.mapAddress}</small>}{lookupError && <button type="button" onClick={() => setLookupAttempt(value => value + 1)}>Retry address lookup</button>}</div></div>
      <small className="address-attribution">Address data © OpenStreetMap contributors</small>
      <div className="address-labels" role="group" aria-label="Address type">{labels.map(({ name, Icon }) => <button type="button" key={name} aria-pressed={form.label === name} className={form.label === name ? 'selected' : ''} onClick={() => setForm(current => ({ ...current, label: name }))}><Icon size={16} />{name}</button>)}</div>
      <div className="address-fields">{addressFields.map(field => <label className="address-field" key={field.name}><span>{field.label}{!field.required && <small>Optional</small>}</span><input required={field.required} maxLength={field.maxLength} pattern={field.pattern} inputMode={field.inputMode} value={form[field.name]} onChange={event => setForm(current => ({ ...current, [field.name]: event.target.value }))} placeholder={field.placeholder} /></label>)}</div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="checkout-button" type="submit" disabled={saving}>{saving ? 'Saving address…' : 'Save address'}</button>
    </form>
  </div>
}
