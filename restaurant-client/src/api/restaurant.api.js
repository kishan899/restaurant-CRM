import api from './axios'

export const getMyRestaurant    = ()     => api.get('/restaurant/me')
export const updateMyRestaurant = (data) => api.put('/restaurant/me', data)
export const setOrderAvailability = (isAcceptingOrders) => api.patch('/restaurant/me/availability', { isAcceptingOrders })

export const uploadLogo = (file) => {
  const form = new FormData()
  form.append('logo', file)
  return api.post('/restaurant/me/logo', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export const uploadCover = (file) => {
  const form = new FormData()
  form.append('cover', file)
  return api.post('/restaurant/me/cover', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}
