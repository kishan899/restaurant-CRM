import api from './axios'

export const getCategories     = ()         => api.get('/categories')
export const getCategoriesFlat = ()         => api.get('/categories/flat')

export const createCategory = (data) => {
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, v) })
  return api.post('/categories', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

export const updateCategory = (id, data) => {
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, v) })
  return api.put(`/categories/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

export const deleteCategory   = (id)       => api.delete(`/categories/${id}`)
export const reorderCategory  = (id, sortOrder) => api.patch(`/categories/${id}/reorder`, { sortOrder })
export const reorderCategories = (categoryIds, parentId = null) =>
  api.patch('/categories/reorder', { categoryIds, parentId })
