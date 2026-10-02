import { useEffect, useState, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { createCategory, updateCategory, getCategoriesFlat } from '../../api/category.api'
import Button from '../ui/Button'
import toast from 'react-hot-toast'
import { ImagePlus, X, ChevronDown } from 'lucide-react'

// Styled field wrapper for consistency
function Field({ label, hint, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label className="text-sm font-medium" style={{ color: 'var(--color-text-2)' }}>{label}</label>
        {hint && <span className="text-xs" style={{ color: 'var(--color-muted)' }}>{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function StyledInput({ error, ...props }) {
  const base = {
    backgroundColor: 'var(--color-surface)',
    border: `1px solid ${error ? 'var(--color-danger)' : 'var(--color-border-2)'}`,
    color: 'var(--color-text)',
    borderRadius: '8px',
    padding: '8px 12px',
    fontSize: '14px',
    width: '100%',
    outline: 'none',
    boxShadow: 'var(--shadow-sm)',
    transition: 'border-color 0.15s, box-shadow 0.15s',
  }
  return (
    <div>
      <input
        style={base}
        onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.12)' }}
        onBlur={e =>  { e.target.style.borderColor = error ? 'var(--color-danger)' : 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
        {...props}
      />
      {error && <p className="text-xs mt-1" style={{ color: 'var(--color-danger)' }}>{error}</p>}
    </div>
  )
}

export default function CategoryForm({ editData, parentId, onSuccess, onCancel }) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm()
  const [loading, setLoading]       = useState(false)
  const [categories, setCategories] = useState([])
  const [preview, setPreview]       = useState(null)
  const [imageFile, setImageFile]   = useState(null)
  const fileRef = useRef()

  useEffect(() => {
    getCategoriesFlat().then(res => setCategories(res.data.data.categories)).catch(() => {})
    if (editData) {
      reset({ name: editData.name, description: editData.description || '', parent: editData.parent?._id || '' })
      setPreview(editData.image?.url || null)
    } else {
      reset({ name: '', description: '', parent: parentId || '' })
      setPreview(null)
    }
    setImageFile(null)
  }, [editData, parentId])

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImageFile(file)
    setPreview(URL.createObjectURL(file))
  }

  const clearImage = (e) => {
    e.stopPropagation()
    setImageFile(null)
    setPreview(null)
    if (fileRef.current) fileRef.current.value = ''
  }

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const payload = {
        name: data.name,
        ...(data.description && { description: data.description }),
        ...(data.parent && { parent: data.parent }),
        ...(imageFile && { image: imageFile }),
      }
      if (editData) {
        await updateCategory(editData._id, payload)
        toast.success('Category updated!')
      } else {
        await createCategory(payload)
        toast.success('Category created!')
      }
      onSuccess()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save category')
    } finally {
      setLoading(false)
    }
  }

  const availableParents = categories.filter(c => c._id !== editData?._id && !c.parent)

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">

      {/* ── Name ── */}
      <Field label="Category Name">
        <StyledInput
          placeholder="e.g. Veg, Non-Veg, Beverages…"
          error={errors.name?.message}
          {...register('name', { required: 'Category name is required' })}
        />
      </Field>

      {/* ── Description ── */}
      <Field label="Description" hint="Optional">
        <textarea
          rows={2}
          placeholder="Short description visible to customers…"
          className="w-full outline-none resize-none"
          style={{
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-border-2)',
            color: 'var(--color-text)',
            borderRadius: '8px',
            padding: '8px 12px',
            fontSize: '14px',
            boxShadow: 'var(--shadow-sm)',
          }}
          onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.12)' }}
          onBlur={e =>  { e.target.style.borderColor = 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
          {...register('description')}
        />
      </Field>

      {/* ── Parent Category ── */}
      {availableParents.length > 0 && (
        <Field label="Parent Category" hint="Optional">
          <div className="relative">
            <select
              className="w-full outline-none appearance-none pr-8"
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border-2)',
                color: 'var(--color-text)',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '14px',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
              }}
              onFocus={e => { e.target.style.borderColor = 'var(--color-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(249,115,22,0.12)' }}
              onBlur={e =>  { e.target.style.borderColor = 'var(--color-border-2)'; e.target.style.boxShadow = 'var(--shadow-sm)' }}
              {...register('parent')}
            >
              <option value="">Top-level category</option>
              {availableParents.map(c => (
                <option key={c._id} value={c._id}>
                  {c.parent ? `  ↳ ${c.name}` : c.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={14}
              className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--color-muted)' }}
            />
          </div>
          <p className="text-xs" style={{ color: 'var(--color-muted)' }}>
            Leave as "Top-level" to create a main category, or pick a parent to make it a sub-category.
          </p>
        </Field>
      )}

      {/* ── Image ── */}
      <Field label="Category Image" hint="Optional · Max 5MB">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />

        {preview ? (
          <div className="relative rounded-xl overflow-hidden border" style={{ borderColor: 'var(--color-border-2)', height: '120px' }}>
            <img src={preview} alt="" className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={clearImage}
              className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center transition-opacity"
              style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            >
              <X size={12} color="white" />
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg text-xs font-medium transition-opacity"
              style={{ backgroundColor: 'rgba(0,0,0,0.5)', color: 'white' }}
            >
              Change
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed transition-colors py-6"
            style={{ borderColor: 'var(--color-border-2)', backgroundColor: 'var(--color-surface-2)' }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-primary)'; e.currentTarget.style.backgroundColor = 'var(--color-primary-bg)' }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border-2)'; e.currentTarget.style.backgroundColor = 'var(--color-surface-2)' }}
          >
            <ImagePlus size={20} style={{ color: 'var(--color-muted)' }} />
            <span className="text-sm" style={{ color: 'var(--color-muted)' }}>Click to upload an image</span>
          </button>
        )}
      </Field>

      {/* ── Actions ── */}
      <div
        className="flex items-center justify-end gap-2 pt-2 border-t"
        style={{ borderColor: 'var(--color-border)' }}
      >
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={loading}>
          {editData ? 'Save Changes' : 'Create Category'}
        </Button>
      </div>
    </form>
  )
}
