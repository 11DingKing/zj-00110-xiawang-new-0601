<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">研学心得</h2>
      <el-tabs v-model="activeTab" style="margin-top: 16px">
        <el-tab-pane label="提交心得" name="submit">
          <div class="content-card" v-loading="loadingAvailable">
            <div v-if="availableItineraries.length === 0" class="empty-state">
              <el-empty description="暂无可提交的行程" />
            </div>
            <el-row :gutter="20">
              <el-col :span="12" v-for="item in availableItineraries" :key="item.itineraryId">
                <div class="itinerary-card" :class="{ 'has-submitted': item.hasSubmitted }">
                  <div class="card-header">
                    <h4>{{ item.routeName }}</h4>
                    <el-tag :type="item.hasSubmitted ? 'success' : 'warning'" size="small">
                      {{ item.hasSubmitted ? '已提交' : '待提交' }}
                    </el-tag>
                  </div>
                  <div class="card-body">
                    <div class="card-meta">
                      <el-icon><Calendar /></el-icon>
                      {{ formatDate(item.travelDate) }}
                    </div>
                    <div class="card-bases">
                      <div class="base-tag" v-for="(base, idx) in item.bases" :key="idx">
                        <el-icon><Location /></el-icon>
                        {{ base.baseName }}
                      </div>
                    </div>
                  </div>
                  <div class="card-footer">
                    <el-button 
                      type="primary" 
                      size="small"
                    @click="openSubmitDialog(item)"
                    >
                      <el-icon><Edit /></el-icon>
                      {{ item.hasSubmitted ? '再次提交' : '提交心得' }}
                    </el-button>
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>

        <el-tab-pane label="我的心得" name="my">
          <div class="content-card" v-loading="loadingEssays">
            <div v-if="myEssays.length === 0" class="empty-state">
              <el-empty description="暂无提交的心得" />
            </div>
            <el-row :gutter="20">
              <el-col :span="12" v-for="essay in myEssays" :key="essay._id">
                <div class="essay-card">
                  <div class="essay-header">
                    <h4>{{ essay.title }}</h4>
                    <span class="essay-date">{{ formatDateTime(essay.createdAt) }}</span>
                  </div>
                  <div class="essay-meta">
                    <el-icon><Guide /></el-icon>
                    {{ essay.routeName }}
                  </div>
                  <div class="essay-content">
                    {{ essay.content }}
                  </div>
                </div>
              </el-col>
            </el-row>
          </div>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="submitDialogVisible" title="提交研学心得" width="600px">
      <div v-if="selectedItinerary">
        <el-alert 
          :title="selectedItinerary.routeName"
          type="info"
          :closable="false"
          style="margin-bottom: 16px"
        >
          <template #default>
            <div style="font-size: 13px; color: #909399">
              出行日期: {{ formatDate(selectedItinerary.travelDate) }}
            </div>
          </template>
        </el-alert>

        <el-form :model="essayForm" label-width="100px">
          <el-form-item label="姓名">
            <span style="color: #606266">{{ userStore.user?.name }}</span>
          </el-form-item>
          <el-form-item label="班级">
            <span style="color: #606266">{{ userStore.user?.className || '未填写' }}</span>
          </el-form-item>
          <el-form-item label="标题" required>
            <el-input 
              v-model="essayForm.title" 
              placeholder="请输入心得标题"
              maxlength="50"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="心得内容" required>
            <el-input
              v-model="essayForm.content"
              type="textarea"
              :rows="8"
              placeholder="请输入你的研学心得..."
              maxlength="2000"
              show-word-limit
            />
          </el-form-item>
        </el-form>

        <template #footer>
          <el-button @click="submitDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitEssay" :loading="submitting">
            提交心得
          </el-button>
        </template>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Calendar, Location, Edit, Guide } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import api from '@/api'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const activeTab = ref('submit')
const loadingAvailable = ref(false)
const loadingEssays = ref(false)
const submitting = ref(false)
const availableItineraries = ref([])
const myEssays = ref([])
const submitDialogVisible = ref(false)
const selectedItinerary = ref(null)

const essayForm = ref({
  title: '',
  content: ''
})

const formatDate = (date) => dayjs(date).format('YYYY-MM-DD')
const formatDateTime = (date) => dayjs(date).format('YYYY-MM-DD HH:mm')

const loadAvailableItineraries = async () => {
  loadingAvailable.value = true
  try {
    const res = await api.get('/reviews/student-available')
    availableItineraries.value = res.data
  } finally {
    loadingAvailable.value = false
  }
}

const loadMyEssays = async () => {
  loadingEssays.value = true
  try {
    const res = await api.get('/reviews/my-essays')
    myEssays.value = res.data
  } finally {
    loadingEssays.value = false
  }
}

const openSubmitDialog = (item) => {
  selectedItinerary.value = item
  essayForm.value = {
    title: '',
    content: ''
  }
  submitDialogVisible.value = true
}

const submitEssay = async () => {
  if (!essayForm.value.title.trim()) {
    ElMessage.warning('请输入标题')
    return
  }
  if (!essayForm.value.content.trim()) {
    ElMessage.warning('请输入心得内容')
    return
  }

  submitting.value = true
  try {
    await api.post(`/reviews/${selectedItinerary.value.reviewId}/essay`, {
      title: essayForm.value.title,
      content: essayForm.value.content
    })
    ElMessage.success('心得提交成功！')
    submitDialogVisible.value = false
    loadAvailableItineraries()
    loadMyEssays()
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadAvailableItineraries()
  loadMyEssays()
})
</script>

<style scoped>
.content-card {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
  margin-top: 16px;
}

.empty-state {
  padding: 40px 0;
}

.itinerary-card {
  background: #fafafa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 16px;
  transition: all 0.3s;
}

.itinerary-card:hover {
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  transform: translateY(-2px);
}

.itinerary-card.has-submitted {
  opacity: 0.8;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid #ebeef5;
}

.card-header h4 {
  margin: 0;
  font-size: 16px;
}

.card-body {
  padding: 16px;
}

.card-meta {
  color: #909399;
  font-size: 14px;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.card-bases {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.base-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 12px;
  background: #ecf5ff;
  color: #409eff;
  border-radius: 12px;
  font-size: 12px;
}

.card-footer {
  padding: 12px 16px;
  border-top: 1px solid #ebeef5;
  text-align: right;
}

.essay-card {
  background: linear-gradient(135deg, #fef9e7 0%, #fdf2e9 100%);
  border-left: 4px solid #e6a23c;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 16px;
  transition: all 0.3s;
}

.essay-card:hover {
  box-shadow: 0 4px 12px rgba(230, 162, 60, 0.2);
}

.essay-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.essay-header h4 {
  margin: 0;
  font-size: 18px;
  color: #b88230;
}

.essay-date {
  font-size: 13px;
  color: #909399;
}

.essay-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #909399;
  font-size: 14px;
  margin-bottom: 12px;
}

.essay-content {
  color: #606266;
  line-height: 1.8;
  font-size: 15px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
