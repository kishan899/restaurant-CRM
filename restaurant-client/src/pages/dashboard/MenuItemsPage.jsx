import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getMenuItems, deleteMenuItem, toggleAvailability } from '../../api/menu.api'
import { getCategoriesFlat } from '../../api/category.api'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import Badge from '../../components/ui/Badge'
import MenuItemForm from '../../components/menu/MenuItemForm'
import toast from 'react-hot-toast'
import { Plus, Pencil, Trash2, ChevronLeft, Leaf, Drumstick, ToggleLeft, ToggleRight, Clock } from 'lucide-react'

export default function MenuItemsPage() {
  const { id: categoryId } = useParams()

  const [items, setItems]         = useState([])
  const [category, setCategory]   = useState(null)
  const [loading, setLoading]     = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editTarget, setEditTarget]   = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting]   = useState(false)

  const fetchItems = () => {
    setLoading(true)
    Promise.all([
      getMenuItems(categoryId),
      getCategoriesFlat(),
    ]).then(([itemsRes, catsRes]) => {
      setItems(itemsRes.data.data.items)
      const found = catsRes.data.data.categories.find(c => c._id === categoryId)
      setCategory(found)
    }).catch(() => toast.error('Failed to load items'))
    .finally(() => setLoading(false))
  }

  useEffect(() => { fetchItems() }, [categoryId])

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteMenuItem(deleteTarget._id)
      toast.success('Item deleted')
      setDeleteTarget(null)
      fetchItems()
    } catch { toast.error('Delete failed') }
    finally { setDeleting(false) }
  }

  const handleToggle = async (item) => {
    try {
      await toggleAvailability(item._id)
      setItems(prev => prev.map(i => i._id === item._id ? { ...i, isAvailable: !i.isAvailable } : i))
      toast.success(`Marked as ${item.isAvailable ? 'unavailable' : 'available'}`)
    } catch { toast.error('Failed to update') }
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-5">
      {/* Header */}
      <div className="menu-items-page-header flex items-center justify-between">
        <div>
          <Link to="/dashboard/menu/categories" className="inline-flex items-center gap-1 text-xs mb-2 transition-colors hover:opacity-70" style={{ color: 'var(--color-muted)' }}>
            <ChevronLeft size={14} /> Back to Categories
          </Link>
          <h1 className="text-2xl font-700" style={{ color: 'var(--color-text)' }}>
            {category?.name || 'Menu Items'}
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
            Manage food items in this category
          </p>
        </div>
        <Button onClick={() => { setEditTarget(null); setModalOpen(true) }}>
          <Plus size={16} /> Add Item
        </Button>
      </div>

      {/* Items grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48"><Spinner size="lg" /></div>
      ) : items.length === 0 ? (
        <div
          className="flex flex-col items-center justify-center py-16 gap-3 rounded-xl border"
          style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <p className="text-sm font-500" style={{ color: 'var(--color-muted-2)' }}>No items yet</p>
          <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Add your first food item to this category</p>
          <Button size="sm" variant="secondary" onClick={() => { setEditTarget(null); setModalOpen(true) }}>
            <Plus size={14} /> Add Item
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map(item => (
            <div
              key={item._id}
              className="rounded-xl border overflow-hidden flex flex-col group transition-all duration-150 hover:border-amber-500/20"
              style={{ backgroundColor: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
            >
              {/* Item image */}
              <div className="relative h-36" style={{ backgroundColor: 'var(--color-surface-2)' }}>
                {item.image?.url
                  ? <img src={item.image.url} alt={item.name} className="w-full h-full object-cover" />
                  : (
                    <div className="w-full h-full flex items-center justify-center">
                      <span className="text-3xl">🍽️</span>
                    </div>
                  )
                }
                {/* Veg badge */}
                <div className="absolute top-2 left-2">
                  <Badge variant={item.isVeg ? 'success' : 'danger'}>
                    {item.isVeg
                      ? <><Leaf size={10} className="mr-1" />Veg</>
                      : <><Drumstick size={10} className="mr-1" />Non-Veg</>
                    }
                  </Badge>
                </div>
              </div>

              {/* Info */}
              <div className="p-3 flex flex-col gap-2 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-600 truncate" style={{ color: 'var(--color-text)' }}>{item.name}</p>
                    {item.description && (
                      <p className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--color-muted)' }}>{item.description}</p>
                    )}
                  </div>
                  <p className="text-base font-700 shrink-0" style={{ color: 'var(--color-primary)' }}>
                    {item.portionPrices?.half != null && item.portionPrices?.full != null ? 'From ' : ''}₹{item.price}
                  </p>
                </div>

                {(item.portionPrices?.half != null || item.portionPrices?.full != null) && <p className="text-xs" style={{ color: 'var(--color-muted)' }}>{[item.portionPrices.half != null && `Half ₹${item.portionPrices.half}`, item.portionPrices.full != null && `Full ₹${item.portionPrices.full}`].filter(Boolean).join(' · ')}</p>}

                {item.prepTime && (
                  <p className="text-xs flex items-center gap-1" style={{ color: 'var(--color-muted)' }}>
                    <Clock size={11} /> {item.prepTime} min
                  </p>
                )}

                {/* Actions row */}
                <div className="flex items-center justify-between pt-2 border-t mt-auto" style={{ borderColor: 'var(--color-border)' }}>
                  <button
                    onClick={() => handleToggle(item)}
                    className="flex items-center gap-1.5 text-xs font-500 transition-colors"
                    style={{ color: item.isAvailable ? 'var(--color-success)' : 'var(--color-muted)' }}
                  >
                    {item.isAvailable
                      ? <ToggleRight size={16} />
                      : <ToggleLeft size={16} />
                    }
                    {item.isAvailable ? 'Available' : 'Unavailable'}
                  </button>

                  <div className="flex gap-1">
                    <button
                      onClick={() => { setEditTarget(item); setModalOpen(true) }}
                      className="p-1.5 rounded-md transition-colors hover:bg-white/5"
                      style={{ color: 'var(--color-muted)' }}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(item)}
                      className="p-1.5 rounded-md transition-colors hover:bg-white/5"
                      style={{ color: 'var(--color-danger)' }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editTarget ? 'Edit Menu Item' : 'Add Menu Item'}
        maxWidth="max-w-xl"
      >
        <MenuItemForm
          key={editTarget?._id || 'new'}
          editData={editTarget}
          categoryId={categoryId}
          onSuccess={() => { setModalOpen(false); fetchItems() }}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!deleteTarget} onClose={() => setDeleteTarget(null)} title="Delete Item" maxWidth="max-w-sm">
        <p className="text-sm mb-5" style={{ color: 'var(--color-muted-2)' }}>
          Delete <strong style={{ color: 'var(--color-text)' }}>"{deleteTarget?.name}"</strong> permanently?
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>
    </div>
  )
}
