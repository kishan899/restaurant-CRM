import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCategories, deleteCategory, reorderCategories } from '../../api/category.api'
import Button from '../../components/ui/Button'
import Spinner from '../../components/ui/Spinner'
import Modal from '../../components/ui/Modal'
import Badge from '../../components/ui/Badge'
import CategoryForm from '../../components/categories/CategoryForm'
import toast from 'react-hot-toast'
import {
  Plus, Pencil, Trash2, UtensilsCrossed,
  ChevronDown, ChevronRight, Tag, LayoutList, GripVertical, ArrowUp, ArrowDown,
} from 'lucide-react'

// ─── Single category row ──────────────────────────────────────────────────────
function CategoryRow({ cat, depth = 0, parentId = null, siblings = [], onEdit, onDelete, onAddSub, onViewItems, onReorder }) {
  const [expanded, setExpanded] = useState(true)
  const hasChildren = cat.children?.length > 0
  const siblingIndex = siblings.findIndex(item => item._id === cat._id)
  const indentPx = depth * 28

  return (
    <>
      <div
        className="category-row group flex items-center gap-3 py-3 pr-4 border-b transition-colors"
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault()
          const draggedId = event.dataTransfer.getData('text/plain')
          const sourceIndex = siblings.findIndex(item => item._id === draggedId)
          if (sourceIndex >= 0 && siblingIndex >= 0 && sourceIndex !== siblingIndex) onReorder(parentId, sourceIndex, siblingIndex)
        }}
        style={{
          paddingLeft: `${Math.min(16 + indentPx, 48)}px`,
          borderColor: 'var(--color-border)',
          backgroundColor: depth > 0 ? 'var(--color-surface-2)' : 'var(--color-surface)',
        }}
      >
        <div className="flex items-center gap-0.5 shrink-0" aria-label={`Reorder ${cat.name}`}>
          <button
            type="button"
            draggable
            onDragStart={event => {
              event.dataTransfer.setData('text/plain', cat._id)
              event.dataTransfer.effectAllowed = 'move'
            }}
            title="Drag to reorder"
            aria-label={`Drag ${cat.name} to reorder`}
            className="w-6 h-8 flex items-center justify-center rounded cursor-grab active:cursor-grabbing"
            style={{ color: 'var(--color-muted)', touchAction: 'none' }}
          >
            <GripVertical size={15} />
          </button>
          <div className="flex flex-col">
            <button type="button" onClick={() => onReorder(parentId, siblingIndex, siblingIndex - 1)} disabled={siblingIndex <= 0} title="Move up" aria-label={`Move ${cat.name} up`} className="category-order-button w-5 h-4 flex items-center justify-center rounded disabled:opacity-30" style={{ color: 'var(--color-muted)' }}><ArrowUp size={12} /></button>
            <button type="button" onClick={() => onReorder(parentId, siblingIndex, siblingIndex + 1)} disabled={siblingIndex < 0 || siblingIndex >= siblings.length - 1} title="Move down" aria-label={`Move ${cat.name} down`} className="category-order-button w-5 h-4 flex items-center justify-center rounded disabled:opacity-30" style={{ color: 'var(--color-muted)' }}><ArrowDown size={12} /></button>
          </div>
        </div>
        {/* Expand toggle or spacer */}
        <button
          onClick={() => setExpanded(p => !p)}
          className="shrink-0 w-5 h-5 flex items-center justify-center rounded transition-colors"
          style={{
            color: hasChildren ? 'var(--color-muted)' : 'transparent',
            pointerEvents: hasChildren ? 'auto' : 'none',
          }}
        >
          {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>

        {/* Colour dot or image */}
        {cat.image?.url ? (
          <img src={cat.image.url} alt="" className="w-8 h-8 rounded-lg object-cover shrink-0" />
        ) : (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
            style={{
              backgroundColor: depth === 0 ? 'var(--color-primary-bg)' : 'var(--color-bg)',
              border: '1px solid var(--color-border)',
            }}
          >
            <Tag size={13} style={{ color: depth === 0 ? 'var(--color-primary)' : 'var(--color-muted)' }} />
          </div>
        )}

        {/* Name + meta */}
        <div className="category-row-name flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-semibold truncate"
              style={{ color: 'var(--color-text)' }}
            >
              {cat.name}
            </span>
            {depth > 0 && (
              <span className="text-xs px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-muted)', border: '1px solid var(--color-border)' }}>
                sub-category
              </span>
            )}
            {!cat.isActive && <Badge variant="warning">Hidden</Badge>}
          </div>
          {cat.description && (
            <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--color-muted)' }}>
              {cat.description}
            </p>
          )}
        </div>

        {/* Sub count badge */}
        {hasChildren && (
          <span className="text-xs font-medium shrink-0" style={{ color: 'var(--color-muted)' }}>
            {cat.children.length} sub
          </span>
        )}

        {/* Action buttons — always visible */}
        <div className="category-row-actions flex items-center gap-1.5 shrink-0">
          {depth === 0 && (
            <button
              onClick={() => onAddSub(cat)}
              title="Add sub-category"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all"
              style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--color-border-2)'; e.currentTarget.style.color = 'var(--color-text-2)' }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--color-border)'; e.currentTarget.style.color = 'var(--color-muted)' }}
            >
              <Plus size={11} /> Sub
            </button>
          )}

          <button
            onClick={() => onViewItems(cat)}
            title="Manage items"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all"
            style={{ backgroundColor: 'var(--color-primary-bg)', borderColor: '#fed7aa', color: 'var(--color-primary)' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = '#ffedd5' }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'var(--color-primary-bg)' }}
          >
            <UtensilsCrossed size={11} /> Items
          </button>

          <button
            onClick={() => onEdit(cat)}
            title="Edit"
            className="w-7 h-7 flex items-center justify-center rounded-lg border transition-all"
            style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}
            onMouseEnter={e => { e.currentTarget.style.color = 'var(--color-text-2)'; e.currentTarget.style.borderColor = 'var(--color-border-2)' }}
            onMouseLeave={e => { e.currentTarget.style.color = 'var(--color-muted)'; e.currentTarget.style.borderColor = 'var(--color-border)' }}
          >
            <Pencil size={12} />
          </button>

          <button
            onClick={() => onDelete(cat)}
            title="Delete"
            className="w-7 h-7 flex items-center justify-center rounded-lg border transition-all"
            style={{ backgroundColor: 'var(--color-surface-2)', borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}
            onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--color-danger-bg)'; e.currentTarget.style.color = 'var(--color-danger)'; e.currentTarget.style.borderColor = '#fca5a5' }}
            onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'var(--color-surface-2)'; e.currentTarget.style.color = 'var(--color-muted)'; e.currentTarget.style.borderColor = 'var(--color-border)' }}
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>

      {/* Nested children */}
      {expanded && hasChildren && cat.children.map(child => (
        <CategoryRow
          key={child._id}
          cat={child}
          depth={depth + 1}
          parentId={cat._id}
          siblings={cat.children}
          onEdit={onEdit}
          onDelete={onDelete}
          onAddSub={onAddSub}
          onViewItems={onViewItems}
          onReorder={onReorder}
        />
      ))}
    </>
  )
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading]       = useState(true)
  const [formOpen, setFormOpen]     = useState(false)
  const [editTarget, setEditTarget]     = useState(null)
  const [parentTarget, setParentTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting]         = useState(false)
  const [savingOrder, setSavingOrder] = useState(false)
  const navigate = useNavigate()

  const fetchCategories = () => {
    setLoading(true)
    getCategories()
      .then(res => setCategories(res.data.data.categories))
      .catch(() => toast.error('Failed to load categories'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchCategories() }, [])

  const handleReorder = useCallback(async (parentId, fromIndex, toIndex) => {
    const findNode = (nodes, id) => {
      for (const node of nodes) {
        if (node._id === id) return node
        const found = findNode(node.children || [], id)
        if (found) return found
      }
      return null
    }
    const currentSiblings = parentId ? findNode(categories, parentId)?.children : categories
    if (!currentSiblings || fromIndex < 0 || toIndex < 0 || toIndex >= currentSiblings.length || fromIndex === toIndex || savingOrder) return

    const reordered = [...currentSiblings]
    const [moved] = reordered.splice(fromIndex, 1)
    reordered.splice(toIndex, 0, moved)
    const updateSiblings = (nodes) => {
      if (!parentId) return reordered
      return nodes.map(node => node._id === parentId
        ? { ...node, children: reordered }
        : { ...node, children: updateSiblings(node.children || []) })
    }

    setCategories(previous => updateSiblings(previous))
    setSavingOrder(true)
    try {
      await reorderCategories(reordered.map(item => item._id), parentId)
      toast.success('Menu category order saved')
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not save category order')
      getCategories().then(response => setCategories(response.data.data.categories)).catch(() => {})
    } finally {
      setSavingOrder(false)
    }
  }, [categories, savingOrder])

  const openCreate   = ()    => { setEditTarget(null); setParentTarget(null); setFormOpen(true) }
  const openEdit     = (cat) => { setEditTarget(cat);  setParentTarget(null); setFormOpen(true) }
  const openAddSub   = (cat) => { setEditTarget(null); setParentTarget(cat);  setFormOpen(true) }
  const viewItems    = (cat) => navigate(`/dashboard/menu/categories/${cat._id}/items`)
  const closeForm    = ()    => { setFormOpen(false); setEditTarget(null); setParentTarget(null) }

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await deleteCategory(deleteTarget._id)
      toast.success(`"${deleteTarget.name}" deleted`)
      setDeleteTarget(null)
      fetchCategories()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed')
    } finally { setDeleting(false) }
  }

  // Total count including nested
  const countAll = (nodes) => nodes.reduce((a, n) => a + 1 + countAll(n.children || []), 0)
  const total = countAll(categories)

  return (
    <div className="category-page max-w-3xl mx-auto flex flex-col gap-5">

      {/* Page header */}
      <div className="category-page-header flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--color-text)' }}>
            Menu Categories
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
            Organise your menu into categories, then add food items inside each one.
          </p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus size={15} /> New Category
        </Button>
      </div>

      {/* Stats strip */}
      {!loading && total > 0 && (
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--color-muted)' }}>
            <LayoutList size={14} />
            <span><strong style={{ color: 'var(--color-text)' }}>{categories.length}</strong> top-level</span>
          </div>
          {total > categories.length && (
            <div className="flex items-center gap-1.5 text-sm" style={{ color: 'var(--color-muted)' }}>
              <Tag size={14} />
              <span><strong style={{ color: 'var(--color-text)' }}>{total - categories.length}</strong> sub-categories</span>
            </div>
          )}
        </div>
      )}

      {/* Category list table */}
      <div
        className="rounded-xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        {/* Table header */}
        <div
          className="grid px-4 py-2.5 border-b text-xs font-semibold uppercase tracking-wide"
          style={{
            gridTemplateColumns: '1fr auto',
            backgroundColor: 'var(--color-surface-2)',
            borderColor: 'var(--color-border)',
            color: 'var(--color-muted)',
          }}
        >
          <span>{savingOrder ? 'Saving order…' : 'Category · drag or use arrows to arrange'}</span>
          <span>Actions</span>
        </div>

        {/* Rows */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Spinner size="lg" />
          </div>

        ) : categories.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--color-primary-bg)', border: '1px solid #fed7aa' }}
            >
              <Tag size={28} style={{ color: 'var(--color-primary)' }} />
            </div>
            <div className="text-center">
              <p className="font-semibold" style={{ color: 'var(--color-text)' }}>No categories yet</p>
              <p className="text-sm mt-1" style={{ color: 'var(--color-muted)' }}>
                Start by creating a category like "Veg" or "Beverages",<br />then add food items inside.
              </p>
            </div>
            <Button onClick={openCreate} size="sm">
              <Plus size={14} /> Create your first category
            </Button>
          </div>

        ) : (
          <>
            {categories.map(cat => (
              <CategoryRow
                key={cat._id}
                cat={cat}
                parentId={null}
                siblings={categories}
                onEdit={openEdit}
                onDelete={setDeleteTarget}
                onAddSub={openAddSub}
                onViewItems={viewItems}
                onReorder={handleReorder}
              />
            ))}
            {/* Add row at the bottom */}
            <button
              onClick={openCreate}
              className="w-full flex items-center gap-2 px-4 py-3 text-sm transition-colors"
              style={{ color: 'var(--color-muted)', borderTop: '1px solid var(--color-border)' }}
              onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--color-surface-2)'; e.currentTarget.style.color = 'var(--color-text-2)' }}
              onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = 'var(--color-muted)' }}
            >
              <Plus size={14} /> Add another category
            </button>
          </>
        )}
      </div>

      {/* ── Create / Edit Modal ── */}
      <Modal
        open={formOpen}
        onClose={closeForm}
        title={
          editTarget
            ? `Edit "${editTarget.name}"`
            : parentTarget
            ? `New sub-category under "${parentTarget.name}"`
            : 'New Category'
        }
      >
        <CategoryForm
          editData={editTarget}
          parentId={parentTarget?._id}
          onSuccess={() => { closeForm(); fetchCategories() }}
          onCancel={closeForm}
        />
      </Modal>

      {/* ── Delete Confirm ── */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Category"
        maxWidth="max-w-sm"
      >
        <div
          className="flex items-start gap-3 p-3 rounded-lg mb-5 border"
          style={{ backgroundColor: 'var(--color-danger-bg)', borderColor: '#fca5a5' }}
        >
          <Trash2 size={16} style={{ color: 'var(--color-danger)' }} className="shrink-0 mt-0.5" />
          <p className="text-sm" style={{ color: 'var(--color-danger)' }}>
            <strong>"{deleteTarget?.name}"</strong> and all its sub-categories and food items will be permanently deleted.
          </p>
        </div>
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" size="sm" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button variant="danger" size="sm" loading={deleting} onClick={handleDelete}>
            Yes, delete
          </Button>
        </div>
      </Modal>
    </div>
  )
}
