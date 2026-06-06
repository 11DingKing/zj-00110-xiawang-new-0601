<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">基地接待管理</h2>
    </div>

    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6">
        <div class="stats-card">
          <div class="label">今日待接待</div>
          <div class="value" style="color: #409eff">{{ todayStats.pending || 0 }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stats-card">
          <div class="label">已签到</div>
          <div class="value" style="color: #67c23a">{{ todayStats.checkedIn || 0 }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stats-card">
          <div class="label">已完成</div>
          <div class="value" style="color: #e6a23c">{{ todayStats.completed || 0 }}</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stats-card">
          <div class="label">今日剩余容量</div>
          <div class="value" style="color: #909399">{{ todayStats.available || 0 }}</div>
        </div>
      </el-col>
    </el-row>

    <div class="content-card">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
        <h3 style="margin: 0">今日接待日程</h3>
        <el-date-picker
          v-model="selectedDate"
          type="date"
          placeholder="选择日期"
          @change="loadItineraries"
          style="width: 180px"
        />
      </div>

      <div v-if="todayItineraries.length === 0" style="text-align: center; padding: 40px; color: #909399">
        当日暂无接待安排
      </div>

      <div v-else class="itinerary-list">
        <div v-for="itinerary in todayItineraries" :key="itinerary._id" class="itinerary-card">
          <div class="itinerary-header">
            <div style="display: flex; align-items: center; gap: 12px">
              <span :class="`status-badge status-${itinerary.status}`">{{ getStatusText(itinerary.status) }}</span>
              <span style="font-weight: bold; font-size: 16px">{{ itinerary.schoolName }}</span>
              <span style="color: #909399">{{ itinerary.routeName }}</span>
            </div>
            <div style="display: flex; align-items: center; gap: 16px">
              <span style="color: #606266">
                <el-icon><User /></el-icon> 报名{{ itinerary.studentCount }}人
              </span>
              <span style="color: #606266" v-if="itinerary.actualStudentCount">
                <el-icon><Check /></el-icon> 实际{{ itinerary.actualStudentCount }}人
              </span>
            </div>
          </div>

          <div class="itinerary-points">
            <div
              v-for="(point, index) in getMyPoints(itinerary)"
              :key="point._id"
              :class="['point-item', point.checkInStatus]"
            >
              <div class="point-time">
                <div style="font-weight: bold">{{ point.startTime }}</div>
                <div style="font-size: 12px; color: #909399">{{ point.endTime }}</div>
              </div>
              <div class="point-info">
                <div style="font-weight: bold; margin-bottom: 4px">
                  第{{ index + 1 }}站: {{ point.baseName }}
                </div>
                <div style="color: #606266; font-size: 13px; margin-bottom: 4px">
                  主题: {{ point.theme }}
                </div>
                <div style="color: #909399; font-size: 12px">
                  停留{{ point.duration }}分钟 | 上限{{ point.maxCapacity }}人
                </div>
                <div style="color: #909399; font-size: 12px; margin-top: 4px" v-if="point.checkInTime">
                  签到时间: {{ formatDateTime(point.checkInTime) }}
                </div>
              </div>
              <div class="point-actions">
                <el-tag :type="getCheckInTagType(point.checkInStatus)" size="small">
                  {{ getCheckInText(point.checkInStatus) }}
                </el-tag>
                <el-button
                  v-if="canCheckIn(itinerary, point)"
                  type="success"
                  size="small"
                  style="margin-top: 8px"
                  @click="checkIn(itinerary, point)"
                >
                  <el-icon><LocationFilled /></el-icon>
                  签到
                </el-button>
                <el-button
                  v-if="canComplete(itinerary, point)"
                  type="primary"
                  size="small"
                  style="margin-top: 8px"
                  @click="complete(itinerary, point)"
                >
                  <el-icon><CircleCheck /></el-icon>
                  完成
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <el-dialog v-model="checkInVisible" title="签到确认" width="400px">
      <div v-if="currentPoint">
        <el-descriptions :column="1" border size="small" style="margin-bottom: 16px">
          <el-descriptions-item label="学校">{{ currentItinerary?.schoolName }}</el-descriptions-item>
          <el-descriptions-item label="基地">{{ currentPoint.baseName }}</el-descriptions-item>
          <el-descriptions-item label="计划时间">{{ currentPoint.startTime }} - {{ currentPoint.endTime }}</el-descriptions-item>
          <el-descriptions-item label="报名人数">{{ currentItinerary?.studentCount }}人</el-descriptions-item>
        </el-descriptions>
        <el-form label-width="100px">
          <el-form-item label="实际人数">
            <el-input-number v-model="actualCount" :min="1" :max="currentItinerary?.studentCount" style="width: 100%" />
          </el-form-item>
        </el-form>
      </div>
      <template #footer>
        <el-button @click="checkInVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="confirmCheckIn">确认签到</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { User, Check, LocationFilled, CircleCheck } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import api from '@/api'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const selectedDate = ref(new Date())
const todayItineraries = ref([])
const todayStats = ref({})
const checkInVisible = ref(false)
const submitting = ref(false)
const currentItinerary = ref(null)
const currentPoint = ref(null)
const actualCount = ref(0)

const myBaseId = computed(() => userStore.user?.baseId)

const getStatusText = (status) => {
  const map = { pending: '待出发', in_progress: '进行中', completed: '已完成', cancelled: '已取消' }
  return map[status] || status
}

const getCheckInText = (status) => {
  const map = { pending: '待签到', checked_in: '进行中', completed: '已完成' }
  return map[status] || status
}

const getCheckInTagType = (status) => {
  const map = { pending: 'info', checked_in: 'warning', completed: 'success' }
  return map[status] || 'info'
}

const formatDateTime = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

const getMyPoints = (itinerary) => {
  if (!itinerary.points) return []
  return itinerary.points
    .filter(p => p.baseId === myBaseId.value)
    .sort((a, b) => a.order - b.order)
}

const canCheckIn = (itinerary, point) => {
  if (point.checkInStatus !== 'pending') return false
  return itinerary.status !== 'cancelled'
}

const canComplete = (itinerary, point) => {
  if (point.checkInStatus !== 'checked_in') return false
  return itinerary.status !== 'cancelled'
}

const loadItineraries = async () => {
  try {
    const dateStr = dayjs(selectedDate.value).format('YYYY-MM-DD')
    const [itinRes, statsRes] = await Promise.all([
      api.get('/itineraries', { params: { date: dateStr } }),
      api.get('/stats/base-operator', { params: { date: dateStr } })
    ])
    
    todayItineraries.value = itinRes.data.filter(itin => 
      itin.points?.some(p => p.baseId === myBaseId.value)
    )
    todayStats.value = statsRes.data
  } catch (error) {
    console.error('Load error:', error)
  }
}

const checkIn = (itinerary, point) => {
  currentItinerary.value = itinerary
  currentPoint.value = point
  actualCount.value = itinerary.studentCount
  checkInVisible.value = true
}

const confirmCheckIn = async () => {
  submitting.value = true
  try {
    await api.put(`/itineraries/${currentItinerary.value._id}/checkin/${currentPoint.value._id}`, {
      actualStudentCount: actualCount.value
    })
    ElMessage.success('签到成功')
    checkInVisible.value = false
    loadItineraries()
  } finally {
    submitting.value = false
  }
}

const complete = async (itinerary, point) => {
  try {
    await ElMessageBox.confirm('确认该点位研学活动已完成？', '提示', { type: 'success' })
    await api.put(`/itineraries/${itinerary._id}/complete/${point._id}`)
    ElMessage.success('已完成')
    loadItineraries()
  } catch {}
}

onMounted(loadItineraries)
</script>
