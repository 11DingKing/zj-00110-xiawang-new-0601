import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const api = axios.create({
  baseURL: '/api',
  timeout: 10000
})

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.push('/login')
        ElMessage.error('登录已过期，请重新登录')
      } else if (error.response.data?.message) {
        ElMessage.error(error.response.data.message)
      } else {
        ElMessage.error('请求失败，请稍后重试')
      }
    } else {
      ElMessage.error('网络错误，请检查网络连接')
    }
    return Promise.reject(error)
  }
)

const auth = {
  login: (data) => api.post('/auth/login', data),
  getCurrentUser: () => api.get('/auth/me')
}

const bases = {
  getList: (params) => api.get('/bases', { params }),
  getById: (id) => api.get(`/bases/${id}`),
  create: (data) => api.post('/bases', data),
  update: (id, data) => api.put(`/bases/${id}`, data),
  delete: (id) => api.delete(`/bases/${id}`),
  getCapacity: (baseId, date) => api.get(`/bases/${baseId}/capacity/${date}`)
}

const routes = {
  getList: (params) => api.get('/routes', { params }),
  getById: (id) => api.get(`/routes/${id}`),
  create: (data) => api.post('/routes', data),
  update: (id, data) => api.put(`/routes/${id}`, data),
  delete: (id) => api.delete(`/routes/${id}`)
}

const applications = {
  getList: (params) => api.get('/applications', { params }),
  getMyList: (params) => api.get('/applications/my', { params }),
  getById: (id) => api.get(`/applications/${id}`),
  create: (data) => api.post('/applications', data),
  review: (id, data) => api.put(`/applications/${id}/review`, data),
  cancel: (id) => api.put(`/applications/${id}/cancel`),
  validateCapacity: (data) => api.post('/applications/validate-capacity', data)
}

const itineraries = {
  getList: (params) => api.get('/itineraries', { params }),
  getById: (id) => api.get(`/itineraries/${id}`),
  getCurrentPoint: (id) => api.get(`/itineraries/${id}/current-point`),
  checkIn: (id, pointId, data) => api.put(`/itineraries/${id}/checkin/${pointId}`, data),
  complete: (id, pointId, data) => api.put(`/itineraries/${id}/complete/${pointId}`, data || {}),
  updateStudentCount: (id, data) => api.put(`/itineraries/${id}/student-count`, data),
  skipPoint: (id, pointId, data) => api.put(`/itineraries/${id}/skip/${pointId}`, data),
  getAbsenceHistory: (id) => api.get(`/itineraries/${id}/absence-history`)
}

const reviews = {
  getList: (params) => api.get('/reviews', { params }),
  getMyList: (params) => api.get('/reviews/my', { params }),
  getById: (id) => api.get(`/reviews/${id}`),
  submitTeacherReview: (id, data) => api.put(`/reviews/${id}/teacher-review`, data),
  submitStudentEssay: (id, data) => api.post(`/reviews/${id}/student-essay`, data)
}

const stats = {
  getOverview: () => api.get('/stats/overview'),
  getBaseStats: (baseId) => api.get(`/stats/base/${baseId}`),
  getRanking: () => api.get('/stats/ranking')
}

export default api

export {
  auth,
  bases,
  routes,
  applications,
  itineraries,
  reviews,
  stats
}
