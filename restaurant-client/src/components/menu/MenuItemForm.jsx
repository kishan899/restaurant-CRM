import { useEffect, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { createMenuItem, updateMenuItem } from '../../api/menu.api'
import Input from '../ui/Input'
import Button from '../ui/Button'
import toast from 'react-hot-toast'
import { ImagePlus, Leaf, Drumstick } from 'lucide-react'

export default function MenuItemForm({ editData, categoryId, onSuccess, onCancel }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [loading, setLoading]  = useState(false)
  const [isVeg, setIsVeg]      = useState(editData?.isVeg ?? true)
  const [preview, setPreview]  = useState(editData?.image?.url || null)
  const [imageFile, setImageFile] = useState(null)
  const fileRef = useRef()

  useEffect(() => {
    if (editData) {
      reset({ name: editData.name, description: editData.description, price: editData.price, prepTime: editData.prepTime || '' })
      setIsVeg(editData.isVeg ?? true)
      setPreview(editData.image?.url || null)
    } else {
      reset({ name: '', description: '', price: '', prepTime: '' })
      setIsVeg(true); setPreview(null)
    }
    setImageFile(null)
  }, [editData])

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]; if (!file) return
    setImageFile(file); setPreview(URL.createObjectURL(file))
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const payload = {
        name: data.name, description: data.description, price: parseFloat(data.price),
        isVeg, category: categoryId,
        ...(data.prepTime && { prepTime: parseInt(data.prepTime) }),
        ...(imageFile && { image: imageFile }),
      }
      if (editData) { await updateMenuItem(editData._id, payload); toast.success('Item updated!') }
      else          { await createMenuItem(payload);                toast.success('Item added!') }
      onSuccess()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save item')
    } finally { setLoading(false) }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      {/* Image */}
      <div
        className="relative h-32 rounded-xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer overflow-hidden transition-colors"
        style={{ borderColor: preview ? 'var(--color-primary)' : 'var(--color-border-2)', backgroundColor: 'var(--color-surface-2)' }}
        onClick={() => fileRef.current?.click()}
      >
        {preview
          ? <img src={preview} alt="" className="w-full h-full object-cover" />
          : <><ImagePlus size={22} style={{ color: 'var(--color-muted)' }} /><p className="text-xs mt-1.5" style={{ color: 'var(--color-muted)' }}>Upload food image (optional)</p></>
        }
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
      </div>

      {/* Veg toggle */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: 'Vegetarian', val: true,  Icon: Leaf,     active: 'var(--color-success-bg)', activeBorder: '#bbf7d0', activeColor: 'var(--color-success)' },
          { label: 'Non-Veg',    val: false, Icon: Drumstick, active: 'var(--color-danger-bg)',  activeBorder: '#fca5a5', activeColor: 'var(--color-danger)' },
        ].map(({ label, val, Icon, active, activeBorder, activeColor }) => (
          <button
            key={label} type="button" onClick={() => setIsVeg(val)}
            className="flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium border transition-all"
            style={{
              backgroundColor: isVeg === val ? active : 'var(--color-surface-2)',
              borderColor: isVeg === val ? activeBorder : 'var(--color-border)',
              color: isVeg === val ? activeColor : 'var(--color-muted)',
            }}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <Input label="Item Name" placeholder="e.g. Paneer Tikka" error={errors.name?.message}
        {...register('name', { required: 'Name is required' })} />

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-semibold" style={{ color: 'var(--color-text-2)' }}>Description (optional)</label>
        <textarea rows={2} placeholder="What's special about this dish?"
          className="w-full px-3 py-2 rounded-lg text-sm outline-none resize-none"
          style={{ backgroundColor: 'var(--color-surface)', border: '1px solid var(--color-border-2)', color: 'var(--color-text)', boxShadow: 'var(--shadow-sm)' }}
          onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.1)' }}
          onBlur={e =>  { e.target.style.borderColor = 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
          {...register('description')}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input label="Price (₹)" type="number" placeholder="0.00" step="0.01" min="0"
          error={errors.price?.message}
          {...register('price', { required: 'Price is required' })} />
        <Input label="Prep Time (mins)" type="number" placeholder="e.g. 15" min="1"
          {...register('prepTime')} />
      </div>

      <div className="flex gap-2 justify-end pt-1">
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>Cancel</Button>
        <Button type="submit" size="sm" loading={loading}>{editData ? 'Save Changes' : 'Add Item'}</Button>
      </div>
    </form>
  )
}
