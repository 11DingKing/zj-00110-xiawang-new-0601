<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">研学评价</h2>
    </div>

    <el-tabs v-model="activeTab">
      <el-tab-pane label="待评价行程" name="pending">
        <div class="table-container">
          <el-table :data="pendingItineraries" v-loading="loading" style="width: 100%">
            <el-table-column prop="routeName" label="线路" width="180" />
            <el-table-column prop="schoolName" label="学校" width="180" v-if="userStore.role === 'admin'" />
            <el-table-column label="出行日期" width="120">
              <template #default="{ row }">{{ formatDate(row.travelDate) }}</template>
            </el-table-column>
            <el-table-column prop="studentCount" label="学生人数" width="100" />
            <el-table-column label="完成时间" width="160">
              <template #default="{ row }">{{ formatDateTime(row.updatedAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" link @click="viewDetail(row)">评价</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>

      <el-tab-pane label="已评价" name="completed">
        <div class="table-container">
          <el-table :data="completedReviews" v-loading="loading" style="width: 100%">
            <el-table-column prop="routeName" label="线路" width="180" />
            <el-table-column prop="schoolName" label="学校" width="180" v-if="userStore.role === 'admin'" />
            <el-table-column label="出行日期" width="120">
              <template #default="{ row }">{{ formatDate(row.travelDate) }}</template>
            </el-table-column>
            <el-table-column label="平均评分" width="100">
              <template #default="{ row }">
                <el-rate :model-value="row.averageRating" disabled show-score text-color="#ff9900" />
              </template>
            </el-table-column>
            <el-table-column label="研学心得" width="100">
              <template #default="{ row }">{{ row.essayCount || 0 }}篇</template>
            </el-table-column>
            <el-table-column label="评价时间" width="160">
              <template #default="{ row }">{{ formatDateTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" link @click="viewReviewDetail(row)">查看</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="reviewVisible" :title="isViewing ? '评价详情' : '提交评价'" width="800px">
      <div v-if="currentItinerary">
        <el-descriptions :column="2" border size="small" style="margin-bottom: 20px">
          <el-descriptions-item label="线路">{{ currentItinerary.routeName }}</el-descriptions-item>
          <el-descriptions-item label="学校">{{ currentItinerary.schoolName }}</el-descriptions-item>
          <el-descriptions-item label="出行日期">{{ formatDate(currentItinerary.travelDate) }}</el-descriptions-item>
          <el-descriptions-item label="学生人数">{{ currentItinerary.studentCount }}人</el-descriptions-item>
        </el-descriptions>

        <h4 style="margin-bottom: 16px">基地评价</h4>
        <div v-for="(point, index) in sortedPoints" :key="point._id" class="review-point-card">
          <div style="font-weight: bold; margin-bottom: 12px">
            第{{ index + 1 }}站: {{ point.baseName }}
          </div>
          <el-form :model="reviewForm.points[point._id]" :label-width="100px">
            <el-form-item label="讲解质量">
              <el-rate v-model="reviewForm.points[point._id].qualityRating" show-text :texts="rateTexts" />
            </el-form-item>
            <el-form-item label="接待服务">
              <el-rate v-model="reviewForm.points[point._id].serviceRating" show-text :texts="rateTexts" />
            </el-form-item>
            <el-form-item label="讲解内容">
              <el-input
                v-model="reviewForm.points[point._id].feedback"
                type="textarea"
                :rows="2"
                placeholder="请输入对讲解内容的评价"
                :disabled="isViewing"
              />
            </el-form-item>
          </el-form>
        </div>

        <h4 style="margin: 20px 0 12px">研学心得（学生）</h4>
        <div v-if="!isViewing" class="essay-form">
          <el-form :model="essayForm" :label-width="100px">
            <el-form-item label="学生姓名">
              <el-input v-model="essayForm.studentName" placeholder="请输入学生姓名" />
            </el-form-item>
            <el-form-item label="所在班级">
              <el-input v-model="essayForm.className" placeholder="请输入班级" />
            </el-form-item>
            <el-form-item label="心得标题">
              <el-input v-model="essayForm.title" placeholder="请输入心得标题" />
            </el-form-item>
            <el-form-item label="心得内容">
              <el-input v-model="essayForm.content" type="textarea" :rows="5" placeholder="请输入研学心得" />
            </el-form-item>
            <el-form-item>
              <el-button type="success" :loading="submittingEssay" @click="submitEssay">
                添加心得
              </el-button>
            </el-form-item>
          </el-form>
        </div>

        <div v-if="currentEssays.length > 0" style="margin-top: 16px">
          <div v-for="essay in currentEssays" :key="essay._id" class="essay-card">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px">
              <div>
                <span style="font-weight: bold">{{ essay.studentName }}</span>
                <span style="color: #909399; margin-left: 8px">{{ essay.className }}</span>
              </div>
              <span style="color: #909399; font-size: 12px">{{ formatDateTime(essay.createdAt) }}</span>
            </div>
            <h5 style="margin-bottom: 8px; color: #303133">{{ essay.title }}</h5>
            <p style="color: #606266; white-space: pre-wrap">{{ essay.content }}</p>
          </div>
        </div>
        <div v-else-if="isViewing" style="color: #909399; text-align: center; padding: 20px">
          暂无研学心得
        </div>
      </div>
      <template #footer>
        <el-button @click="reviewVisible = false">关闭</el-button>
        <el-button type="primary" :loading="submitting" v-if="!isViewing" @click="submitReview">
          提交评价
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'
import api from '@/api'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const loading = ref(false)
const submitting = ref(false)
const submittingEssay = ref(false)
const activeTab = ref('pending')
const reviewVisible = ref(false)
const isViewing = ref(false)
const currentItinerary = ref(null)
const currentEssays = ref([])
const pendingItineraries = ref([])
const completedReviews = ref([])

const rateTexts = ['极差', '较差', '一般', '较好', '极好']

const reviewForm = reactive({
  points: {}
})

const essayForm = reactive({
  studentName: '',
  className: '',
  title: '',
  content: ''
})

const sortedPoints = computed(() => {
  if (!currentItinerary.value?.points) return []
  return [...currentItinerary.value.points].sort((a, b) => a.order - b.order)
})

const formatDate = (date) => dayjs(date).format('YYYY-MM-DD')
const formatDateTime = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

const loadData = async () => {
  loading.value = true
  try {
    const [pendingRes, completedRes] = await Promise.all([
      api.get('/itineraries', { params: { status: 'completed', noReview: true } }),
      api.get('/reviews/my')
    ])
    pendingItineraries.value = pendingRes.data
    completedReviews.value = completedRes.data
  } finally {
    loading.value = false
  }
}

const viewDetail = async (row) => {
  const res = await api.get(`/itineraries/${row._id}`)
  currentItinerary.value = res.data
  isViewing.value = false
  currentEssays.value = []
  
  reviewForm.points = {}
  sortedPoints.value.forEach(point => {
    reviewForm.points[point._id] = {
      qualityRating: 5,
      serviceRating: 5,
      feedback: ''
    }
  })
  
  reviewVisible.value = true
}

const viewReviewDetail = async (row) => {
  const res = await api.get(`/reviews/${row._id}`)
  currentItinerary.value = res.data.itineraryId
  currentEssays.value = res.data.essays || []
  isViewing.value = true
  
  reviewForm.points = {}
  res.data.pointReviews.forEach(pr => {
    reviewForm.points[pr.pointId] = {
      qualityRating: pr.qualityRating,
      serviceRating: pr.serviceRating,
      feedback: pr.feedback
    }
  })
  
  reviewVisible.value = true
}

const submitEssay = async () => {
  if (!essayForm.studentName.trim() || !essayForm.title.trim() || !essayForm.content.trim()) {
    ElMessage.warning('请填写完整的心得信息')
    return
  }
  
  submittingEssay.value = true
  try {
    currentEssays.value.push({
      _id: Date.now().toString(),
      ...essayForm,
      createdAt: new Date()
    })
    
    essayForm.studentName = ''
    essayForm.className = ''
    essayForm.title = ''
    essayForm.content = ''
    
    ElMessage.success('心得添加成功')
  } finally {
    submittingEssay.value = false
  }
}

const submitReview = async () => {
  const pointReviews = Object.entries(reviewForm.points).map(([pointId, ratings]) => ({
    pointId,
    qualityRating: ratings.qualityRating,
    serviceRating: ratings.serviceRating,
    feedback: ratings.feedback
  }))

  const hasValidEssay = currentEssays.value.some(e => e._id.length > 10)
  if (!hasValidEssay && currentEssays.value.length === 0) {
    ElMessage.warning('请至少添加一篇研学心得')
    return
  }

  submitting.value = true
  try {
    await api.post('/reviews', {
      itineraryId: currentItinerary.value._id,
      pointReviews,
      essays: currentEssays.value.filter(e => e._id.length > 10)
    })
    ElMessage.success('评价提交成功')
    reviewVisible.value = false
    loadData()
  } finally {
    submitting.value = false
  }
}

onMounted(loadData)
</script>
