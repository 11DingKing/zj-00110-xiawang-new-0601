import dayjs from 'dayjs'

export const useFormat = () => {
  const getGradeText = (grade) => {
    const map = { primary: '小学', junior: '初中', senior: '高中', university: '大学' }
    return map[grade] || grade
  }

  const getStatusText = (status) => {
    const map = {
      pending: '待审核',
      approved: '已通过',
      rejected: '已拒绝',
      cancelled: '已取消'
    }
    return map[status] || status
  }

  const getItineraryStatusText = (status) => {
    const map = {
      pending: '待出发',
      in_progress: '进行中',
      completed: '已完成',
      cancelled: '已取消'
    }
    return map[status] || status
  }

  const getCheckInText = (status) => {
    const map = {
      pending: '待签到',
      checked_in: '进行中',
      completed: '已完成',
      skipped: '已跳过'
    }
    return map[status] || status
  }

  const getCheckInTagType = (status) => {
    const map = {
      pending: 'info',
      checked_in: 'warning',
      completed: 'success',
      skipped: 'info'
    }
    return map[status] || 'info'
  }

  const getItineraryStatusTagType = (status) => {
    const map = {
      pending: 'info',
      in_progress: 'warning',
      completed: 'success',
      cancelled: 'danger'
    }
    return map[status] || 'info'
  }

  const getStatusBadgeClass = (status) => {
    return `status-badge status-${status}`
  }

  const getBaseTypeText = (type) => {
    const map = {
      museum: '博物馆',
      revolutionary_site: '革命旧址',
      archaeological_site: '考古遗址',
      cultural_center: '文化中心',
      other: '其他'
    }
    return map[type] || type
  }

  const getRouteTypeText = (type) => {
    const map = {
      cultural: '文化研学',
      red: '红色教育',
      comprehensive: '综合研学'
    }
    return map[type] || type
  }

  const formatDate = (date) => dayjs(date).format('YYYY-MM-DD')
  const formatDateTime = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')
  const formatTime = (date) => dayjs(date).format('HH:mm')

  return {
    getGradeText,
    getStatusText,
    getItineraryStatusText,
    getCheckInText,
    getCheckInTagType,
    getItineraryStatusTagType,
    getStatusBadgeClass,
    getBaseTypeText,
    getRouteTypeText,
    formatDate,
    formatDateTime,
    formatTime
  }
}
