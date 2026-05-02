import ky from 'ky'

function getAccessToken() {
  return localStorage.getItem('access')
}

// Create a base instance
const baseApi = ky.create({
  timeout: 10000
})

// Create a wrapper that automatically adds the Authorization header
export const api = {
  get: (url, options = {}) => {
    const token = getAccessToken()
    const headers = { ...options.headers }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return baseApi.get(url, { ...options, headers })
  },
  post: (url, options = {}) => {
    const token = getAccessToken()
    const headers = { ...options.headers }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return baseApi.post(url, { ...options, headers })
  },
  put: (url, options = {}) => {
    const token = getAccessToken()
    const headers = { ...options.headers }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return baseApi.put(url, { ...options, headers })
  },
  delete: (url, options = {}) => {
    const token = getAccessToken()
    const headers = { ...options.headers }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }
    return baseApi.delete(url, { ...options, headers })
  }
}

export async function login(username, password) {
  const data = await baseApi
    .post('/api/token/', {
      json: { username, password },
    })
    .json()

  localStorage.setItem('access', data.access)
  localStorage.setItem('refresh', data.refresh)
  return data
}

export function logout() {
  localStorage.removeItem('access')
  localStorage.removeItem('refresh')
}