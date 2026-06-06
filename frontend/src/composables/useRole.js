import { computed } from 'vue'
import { useUserStore } from '@/store/user'

export const useRole = () => {
  const userStore = useUserStore()

  const isAdmin = computed(() => userStore.role === 'admin')
  const isTeacher = computed(() => userStore.role === 'teacher')
  const isBaseOperator = computed(() => userStore.role === 'base_operator')
  const isStudent = computed(() => userStore.role === 'student')

  const roleText = computed(() => {
    const map = {
      admin: '管理员',
      teacher: '学校老师',
      base_operator: '基地运营',
      student: '学生'
    }
    return map[userStore.role] || userStore.role
  })

  const roleTagType = computed(() => {
    const map = {
      admin: 'danger',
      teacher: 'primary',
      base_operator: 'success',
      student: 'warning'
    }
    return map[userStore.role] || 'info'
  })

  const canManageBases = computed(() => isAdmin.value)
  const canManageRoutes = computed(() => isAdmin.value)
  const canReviewApplications = computed(() => isAdmin.value)
  const canCreateApplication = computed(() => isTeacher.value)
  const canViewAllApplications = computed(() => isAdmin.value)
  const canViewAllItineraries = computed(() => isAdmin.value)
  const canCheckIn = computed(() => isAdmin.value || isTeacher.value)
  const canSkipPoint = computed(() => isAdmin.value || isTeacher.value)
  const canUpdateStudentCount = computed(() => isAdmin.value || isTeacher.value)
  const canSubmitReview = computed(() => isTeacher.value)

  const isOwnBase = (baseId) => {
    if (!baseId || !userStore.user?.baseId) return false
    return userStore.user.baseId === baseId || userStore.user.baseId.toString() === baseId.toString()
  }

  const canManageBasePoint = (baseId) => {
    if (isAdmin.value || isTeacher.value) return true
    if (isBaseOperator.value) return isOwnBase(baseId)
    return false
  }

  const getRoleName = (role) => {
    const map = {
      admin: '管理员',
      teacher: '学校老师',
      base_operator: '基地运营',
      student: '学生'
    }
    return map[role] || role
  }

  return {
    isAdmin,
    isTeacher,
    isBaseOperator,
    isStudent,
    roleText,
    roleTagType,
    canManageBases,
    canManageRoutes,
    canReviewApplications,
    canCreateApplication,
    canViewAllApplications,
    canViewAllItineraries,
    canCheckIn,
    canSkipPoint,
    canUpdateStudentCount,
    canSubmitReview,
    isOwnBase,
    canManageBasePoint,
    getRoleName
  }
}
