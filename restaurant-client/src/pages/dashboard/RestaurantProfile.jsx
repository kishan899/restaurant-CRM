import { useEffect, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { getMyRestaurant, updateMyRestaurant, uploadLogo, uploadCover } from '../../api/restaurant.api'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import Spinner from '../../components/ui/Spinner'
import StatusBanner from '../../components/restaurant/StatusBanner'
import toast from 'react-hot-toast'
import { Camera, Store, Clock, MapPin, Globe } from 'lucide-react'

const CUISINE_OPTIONS = ['Indian', 'Chinese', 'Italian', 'Mexican', 'Continental', 'Fast Food', 'Seafood', 'Desserts', 'Bakery', 'Other']

export default function RestaurantProfile() {
  const [restaurant, setRestaurant] = useState(null)
  const [loading, setLoading]       = useState(true)
  const [saving, setSaving]         = useState(false)
  const [logoLoading, setLogoLoading]   = useState(false)
  const [coverLoading, setCoverLoading] = useState(false)
  const [selectedCuisines, setSelectedCuisines] = useState([])
  const logoRef  = useRef()
  const coverRef = useRef()
  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  useEffect(() => {
    getMyRestaurant()
      .then((res) => {
        const r = res.data.data.restaurant
        setRestaurant(r)
        setSelectedCuisines(r.cuisineType || [])
        reset({
          name: r.name, description: r.description,
          address: { street: r.address?.street || '', area: r.address?.area || '', city: r.address?.city || '' },
          contact: r.contact,
          openingHours: { open: r.openingHours?.open || '', close: r.openingHours?.close || '' },
          socialLinks: { instagram: r.socialLinks?.instagram || '', facebook: r.socialLinks?.facebook || '', website: r.socialLinks?.website || '' },
        })
      })
      .catch(() => toast.error('Failed to load restaurant'))
      .finally(() => setLoading(false))
  }, [])

  const onSubmit = async (data) => {
    setSaving(true)
    try {
      const payload = {
        name: data.name, description: data.description, cuisineType: selectedCuisines,
        address: { street: data.address?.street || '', area: data.address?.area || '', city: data.address?.city || '' },
        contact: data.contact,
        openingHours: { open: data.openingHours?.open || '', close: data.openingHours?.close || '' },
        socialLinks: { instagram: data.socialLinks?.instagram || '', facebook: data.socialLinks?.facebook || '', website: data.socialLinks?.website || '' },
      }
      const res = await updateMyRestaurant(payload)
      setRestaurant(res.data.data.restaurant)
      toast.success('Profile saved!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed')
    } finally { setSaving(false) }
  }

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    setLogoLoading(true)
    try { const res = await uploadLogo(file); setRestaurant(p => ({ ...p, logo: res.data.data.logo })); toast.success('Logo updated!') }
    catch { toast.error('Logo upload failed') } finally { setLogoLoading(false) }
  }

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0]; if (!file) return
    setCoverLoading(true)
    try { const res = await uploadCover(file); setRestaurant(p => ({ ...p, coverImage: res.data.data.coverImage })); toast.success('Cover updated!') }
    catch { toast.error('Cover upload failed') } finally { setCoverLoading(false) }
  }

  const toggleCuisine = (c) =>
    setSelectedCuisines(prev => prev.includes(c) ? prev.filter(x => x !== c) : [...prev, c])

  if (loading) return <div className="flex items-center justify-center h-64"><Spinner size="lg" /></div>

  return (
    <div className="max-w-3xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>Restaurant Profile</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>Manage your restaurant's public information</p>
      </div>

      {restaurant && <StatusBanner status={restaurant.status} reason={restaurant.rejectionReason} />}

      {/* Images card */}
      <Card className="!p-0 overflow-hidden">
        {/* Cover */}
        <div
          className="relative h-36 flex items-center justify-center cursor-pointer group"
          style={{ backgroundColor: 'var(--color-surface-2)' }}
          onClick={() => coverRef.current?.click()}
        >
          {restaurant?.coverImage?.url
            ? <img src={restaurant.coverImage.url} alt="Cover" className="w-full h-full object-cover" />
            : <p className="text-sm" style={{ color: 'var(--color-muted)' }}>Click to upload cover image</p>
          }
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-t-xl" style={{ backgroundColor: 'rgba(0,0,0,0.35)' }}>
            {coverLoading ? <Spinner /> : <Camera size={22} color="white" />}
          </div>
          <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={handleCoverUpload} />
        </div>

        {/* Logo */}
        <div className="px-5 pb-4 flex items-end gap-3" style={{ marginTop: '-24px' }}>
          <div
            className="relative w-14 h-14 rounded-xl border-2 flex items-center justify-center cursor-pointer overflow-hidden shrink-0 group"
            style={{ borderColor: 'var(--color-surface)', backgroundColor: 'var(--color-bg)', boxShadow: 'var(--shadow-md)' }}
            onClick={() => logoRef.current?.click()}
          >
            {restaurant?.logo?.url
              ? <img src={restaurant.logo.url} alt="Logo" className="w-full h-full object-cover" />
              : <Store size={20} style={{ color: 'var(--color-muted)' }} />
            }
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
              {logoLoading ? <Spinner size="sm" /> : <Camera size={13} color="white" />}
            </div>
            <input ref={logoRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
          </div>
          <div className="pb-1">
            <p className="font-semibold text-sm" style={{ color: 'var(--color-text)' }}>{restaurant?.name}</p>
            <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Click images to upload</p>
          </div>
        </div>
      </Card>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {/* Basic */}
        <Card className="p-5 flex flex-col gap-4">
          <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--color-primary)' }}>
            <Store size={12} /> Basic Info
          </p>
          <Input label="Restaurant Name" error={errors.name?.message} {...register('name', { required: 'Name is required' })} />
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold" style={{ color: 'var(--color-text-2)' }}>Description</label>
            <textarea
              rows={3} placeholder="Tell customers about your restaurant..."
              className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none transition-all"
              style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border-2)', color: 'var(--color-text)', boxShadow: 'var(--shadow-sm)' }}
              onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.1)' }}
              onBlur={e =>  { e.target.style.borderColor = 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
              {...register('description')}
            />
          </div>
        </Card>

        {/* Cuisine */}
        <Card className="p-5">
          <p className="text-xs font-bold uppercase tracking-wider mb-3" style={{ color: 'var(--color-primary)' }}>Cuisine Types</p>
          <div className="flex flex-wrap gap-2">
            {CUISINE_OPTIONS.map(c => (
              <button
                key={c} type="button" onClick={() => toggleCuisine(c)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all border"
                style={{
                  backgroundColor: selectedCuisines.includes(c) ? 'var(--color-primary-bg)' : 'var(--color-surface-2)',
                  borderColor: selectedCuisines.includes(c) ? '#fed7aa' : 'var(--color-border)',
                  color: selectedCuisines.includes(c) ? 'var(--color-primary)' : 'var(--color-muted)',
                }}
              >{c}</button>
            ))}
          </div>
        </Card>

        {/* Address */}
        <Card className="p-5 flex flex-col gap-3">
          <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--color-primary)' }}>
            <MapPin size={12} /> Address
          </p>
          <Input label="Street" placeholder="123 Main Street" {...register('address.street')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Area / Locality" placeholder="Bandra West" {...register('address.area')} />
            <Input label="City" placeholder="Mumbai" {...register('address.city')} />
          </div>
        </Card>

        {/* Hours & Contact */}
        <Card className="p-5 flex flex-col gap-3">
          <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--color-primary)' }}>
            <Clock size={12} /> Hours & Contact
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Opening time" type="time" {...register('openingHours.open')} />
            <Input label="Closing time" type="time" {...register('openingHours.close')} />
          </div>
          <Input label="Contact number" type="tel" placeholder="+91 98765 43210" {...register('contact')} />
        </Card>

        {/* Social */}
        <Card className="p-5 flex flex-col gap-3">
          <p className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5" style={{ color: 'var(--color-primary)' }}>
            <Globe size={12} /> Social Links
          </p>
          <Input label="Instagram" placeholder="https://instagram.com/..." {...register('socialLinks.instagram')} />
          <Input label="Facebook" placeholder="https://facebook.com/..." {...register('socialLinks.facebook')} />
          <Input label="Website" placeholder="https://yourwebsite.com" {...register('socialLinks.website')} />
        </Card>

        <div className="flex justify-end">
          <Button type="submit" loading={saving} size="lg" className="px-8">Save Changes</Button>
        </div>
      </form>
    </div>
  )
}
