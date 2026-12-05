// Funciones para hablar con la API de Express (ver server/src/routes)
const TOKEN_KEY = 'epets_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, options = {}) {
  const token = tokenStore.get()
  const res = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })
  if (res.status === 401 && token) {
    // La sesión expiró: avisar a AuthContext para que mande al login
    tokenStore.clear()
    window.dispatchEvent(new Event('epets:logout'))
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `Error ${res.status}`)
  }
  return res.status === 204 ? null : res.json()
}

const send = (method) => (path, data) => request(path, { method, body: JSON.stringify(data) })
const post = send('POST')
const patch = send('PATCH')

export const api = {
  login: (data) => post('/auth/login', data),
  register: (data) => post('/auth/register', data),
  me: () => request('/auth/me'),
  updateProfile: (data) => request('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (data) => request('/auth/password', { method: 'PUT', body: JSON.stringify(data) }),

  getPets: () => request('/pets'),
  getPet: (id) => request(`/pets/${id}`),
  createPet: (data) => post('/pets', data),
  updatePet: (id, data) => request(`/pets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePet: (id) => request(`/pets/${id}`, { method: 'DELETE' }),
  addVisit: (id, data) => post(`/pets/${id}/visits`, data),
  addVaccine: (id, data) => post(`/pets/${id}/vaccines`, data),
  addWeight: (id, data) => post(`/pets/${id}/weights`, data),
  setPhoto: (id, photo) => request(`/pets/${id}/photo`, { method: 'PUT', body: JSON.stringify({ photo }) }),
  addMedication: (id, data) => post(`/pets/${id}/medications`, data),
  finishMedication: (id, medId) => post(`/pets/${id}/medications/${medId}/finish`, {}),
  deleteMedication: (id, medId) => request(`/pets/${id}/medications/${medId}`, { method: 'DELETE' }),
  sharePet: (id) => post(`/pets/${id}/share`, {}),
  unsharePet: (id) => request(`/pets/${id}/share`, { method: 'DELETE' }),
  getPublicPet: (publicId) => request(`/public/pets/${encodeURIComponent(publicId)}`),

  getAppointments: (petId) => request(`/appointments${petId ? `?pet=${petId}` : ''}`),
  createAppointment: (data) => post('/appointments', data),
  updateAppointment: (id, data) => patch(`/appointments/${id}`, data),
}
