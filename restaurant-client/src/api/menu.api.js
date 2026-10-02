import api from './axios'

export const getMenuItems = (categoryId) =>
  api.get('/menu', { params: categoryId ? { category: categoryId } : {} })

export const createMenuItem = (data) => {
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, v) })
  return api.post('/menu', form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

export const updateMenuItem = (id, data) => {
  const form = new FormData()
  Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== null) form.append(k, v) })
  return api.put(`/menu/${id}`, form, { headers: { 'Content-Type': 'multipart/form-data' } })
}

export const deleteMenuItem     = (id) => api.delete(`/menu/${id}`)
export const toggleAvailability = (id) => api.patch(`/menu/${id}/toggle`)
