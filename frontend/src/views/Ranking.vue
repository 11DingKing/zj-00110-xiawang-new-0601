<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">
        <template v-if="userStore.role === 'admin'">数据排行</template>
        <template v-else-if="userStore.role === 'teacher'">热门线路</template>
        <template v-else-if="userStore.role === 'base_operator'">基地口碑</template>
        <template v-else>热门线路</template>
      </h2>
      <div class="filter-bar">
        <el-select v-model="daysFilter" @change="loadRankings" style="width: 150px">
          <el-option label="近30天" :value="30" />
          <el-option label="近60天" :value="60" />
          <el-option label="近90天" :value="90" />
          <el-option label="近180天" :value="180" />
        </el-select>
      </div>
    </div>

    <el-row :gutter="20">
      <el-col :span="12" v-if="userStore.role !== 'base_operator'">
        <div class="content-card">
          <div class="card-header">
            <h3>
              <el-icon :size="20" color="#f56c6c"><Trophy /></el-icon>
              热门线路榜
            </h3>
            <el-tag type="danger" effect="plain">TOP {{ routeRankings.length }}</el-tag>
          </div>
          
          <div ref="popularityChart" style="height: 350px; margin-top: 16px"></div>
          
          <div class="ranking-table-container">
            <el-table :data="routeRankings" style="width: 100%" size="small">
              <el-table-column label="排名" width="70" align="center">
                <template #default="{ $index }">
                  <span :class="['rank-badge', $index < 3 ? 'top' : '']">
                    <template v-if="$index === 0">🥇</template>
                    <template v-else-if="$index === 1">🥈</template>
                    <template v-else-if="$index === 2">🥉</template>
                    <template v-else>{{ $index + 1 }}</template>
                  </span>
                </template>
              </el-table-column>
              <el-table-column label="线路名称" min-width="150">
                <template #default="{ row }">
                  <div class="route-name-cell">
                    <img v-if="row.image" :src="row.image" class="route-thumb" />
                    <span>{{ row.routeName }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="类型" width="80" align="center">
                <template #default="{ row }">
                  <el-tag size="small" :type="getRouteTypeTag(row.type)">
                    {{ getRouteTypeText(row.type) }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column label="出行次数" width="90" align="center">
                <template #default="{ row }">
                  <span class="stat-number">{{ row.reviewCount || 0 }}</span>
                </template>
              </el-table-column>
              <el-table-column label="心得数" width="80" align="center">
                <template #default="{ row }">
                  <span class="stat-number" style="color: #67c23a">{{ row.totalEssays || 0 }}</span>
                </template>
              </el-table-column>
              <el-table-column label="综合评分" width="140" align="center">
                <template #default="{ row }">
                  <div class="rating-cell">
                    <el-rate :model-value="row.avgRating || 0" disabled show-score text-color="#ff9900" size="small" />
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>

      <el-col :span="userStore.role === 'base_operator' ? 24 : 12">
        <div class="content-card">
          <div class="card-header">
            <h3>
              <el-icon :size="20" color="#e6a23c"><Star /></el-icon>
              基地口碑榜
            </h3>
            <el-tag type="warning" effect="plain">TOP {{ baseRankings.length }}</el-tag>
          </div>
          
          <div ref="reputationChart" style="height: 350px; margin-top: 16px"></div>
          
          <div class="ranking-table-container">
            <el-table :data="baseRankings" style="width: 100%" size="small">
              <el-table-column label="排名" width="70" align="center">
                <template #default="{ $index }">
                  <span :class="['rank-badge', $index < 3 ? 'top' : '']">
                    <template v-if="$index === 0">🥇</template>
                    <template v-else-if="$index === 1">🥈</template>
                    <template v-else-if="$index === 2">🥉</template>
                    <template v-else>{{ $index + 1 }}</template>
                  </span>
                </template>
              </el-table-column>
              <el-table-column prop="baseName" label="基地名称" min-width="150" />
              <el-table-column label="评价数" width="80" align="center">
                <template #default="{ row }">
                  <span class="stat-number">{{ row.reviewCount }}</span>
                </template>
              </el-table-column>
              <el-table-column label="讲解质量" width="110" align="center">
                <template #default="{ row }">
                  <div class="mini-rating">
                    <el-rate :model-value="row.avgGuideQuality || 0" disabled size="mini" />
                    <span class="rating-text">{{ row.avgGuideQuality || 0 }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="内容质量" width="110" align="center">
                <template #default="{ row }">
                  <div class="mini-rating">
                    <el-rate :model-value="row.avgContentQuality || 0" disabled size="mini" />
                    <span class="rating-text">{{ row.avgContentQuality || 0 }}</span>
                  </div>
                </template>
              </el-table-column>
              <el-table-column label="综合评分" width="140" align="center">
                <template #default="{ row }">
                  <div class="rating-cell">
                    <el-rate :model-value="row.averageRating || 0" disabled show-score text-color="#ff9900" size="small" />
                  </div>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px">
      <el-col :span="24">
        <div class="content-card">
          <div class="card-header">
            <h3>
              <el-icon :size="20" color="#67c23a"><Collection /></el-icon>
              精选研学心得
            </h3>
            <el-tag type="success" effect="plain">学生真情实感</el-tag>
          </div>
          
          <el-carousel height="220px" :interval="6000" arrow="always" style="margin-top: 16px">
            <el-carousel-item v-for="essay in featuredEssays" :key="essay._id">
              <div class="essay-feature">
                <div class="essay-quote">"</div>
                <p class="essay-content">{{ essay.content }}</p>
                <div class="essay-footer">
                  <div class="essay-author">
                    <el-avatar :size="32" style="margin-right: 12px">
                      {{ essay.studentName.charAt(0) }}
                    </el-avatar>
                    <div>
                      <span style="font-weight: bold; color: #303133">{{ essay.studentName }}</span>
                      <span style="color: #909399; margin-left: 8px; font-size: 13px">
                        {{ essay.className }} · {{ essay.schoolName }}
                      </span>
                    </div>
                  </div>
                  <div class="essay-meta">
                    <el-tag size="small" type="info">{{ essay.routeName }}</el-tag>
                    <span style="color: #c0c4cc; margin-left: 12px; font-size: 12px">
                      《{{ essay.title }}》
                    </span>
                  </div>
                </div>
              </div>
            </el-carousel-item>
          </el-carousel>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Trophy, Star, Collection } from '@element-plus/icons-vue'
import api from '@/api'
import { useUserStore } from '@/store/user'

const userStore = useUserStore()
const daysFilter = ref(90)
const popularityChart = ref(null)
const reputationChart = ref(null)
const routeRankings = ref([])
const baseRankings = ref([])
const featuredEssays = ref([])

const getRouteTypeText = (type) => {
  const map = { cultural: '文化', red: '红色', comprehensive: '综合' }
  return map[type] || type
}

const getRouteTypeTag = (type) => {
  const map = { cultural: '', red: 'danger', comprehensive: 'success' }
  return map[type] || ''
}

const loadRankings = async () => {
  try {
    const requests = [
      api.get('/reviews/base-reputation', { params: { days: daysFilter.value } }),
      api.get('/reviews/featured-essays', { params: { limit: 8 } })
    ]
    
    if (userStore.role !== 'base_operator') {
      requests.unshift(api.get('/reviews/hot-routes', { params: { days: daysFilter.value } }))
    } else {
      requests.unshift({ data: [] })
    }
    
    const [routeRes, baseRes, essayRes] = await Promise.all(requests)
    
    routeRankings.value = routeRes.data
    baseRankings.value = baseRes.data
    featuredEssays.value = essayRes.data
    
    await nextTick()
    initCharts()
  } catch (error) {
    console.error('Load rankings error:', error)
  }
}

const initCharts = () => {
  if (popularityChart.value && routeRankings.value.length > 0) {
    const chart = echarts.init(popularityChart.value)
    chart.setOption({
      tooltip: { 
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: {
        type: 'value',
        axisLabel: { formatter: '{value}次' }
      },
      yAxis: {
        type: 'category',
        data: routeRankings.value.slice(0, 5).map(item => item.routeName).reverse(),
        axisLabel: { width: 100, overflow: 'truncate' }
      },
      series: [{
        type: 'bar',
        data: routeRankings.value.slice(0, 5).map(item => item.reviewCount || 0).reverse(),
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#f56c6c' },
            { offset: 1, color: '#ff9900' }
          ]),
          borderRadius: [0, 6, 6, 0]
        },
        label: {
          show: true,
          position: 'right',
          formatter: '{c}次',
          fontWeight: 'bold'
        },
        barWidth: '50%'
      }]
    })
  }

  if (reputationChart.value && baseRankings.value.length > 0) {
    const chart = echarts.init(reputationChart.value)
    chart.setOption({
      tooltip: { 
        trigger: 'axis',
        axisPointer: { type: 'shadow' }
      },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      legend: {
        data: ['综合评分', '讲解质量', '内容质量'],
        bottom: 0
      },
      xAxis: {
        type: 'value',
        max: 5,
        axisLabel: { formatter: '{value}分' }
      },
      yAxis: {
        type: 'category',
        data: baseRankings.value.slice(0, 5).map(item => item.baseName).reverse(),
        axisLabel: { width: 100, overflow: 'truncate' }
      },
      series: [
        {
          name: '综合评分',
          type: 'bar',
          data: baseRankings.value.slice(0, 5).map(item => item.averageRating || 0).reverse(),
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#e6a23c' },
              { offset: 1, color: '#67c23a' }
            ]),
            borderRadius: [0, 4, 4, 0]
          },
          label: {
            show: true,
            position: 'right',
            formatter: '{c}分'
          }
        }
      ]
    })
  }
}

onMounted(loadRankings)
</script>

<style scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
}

.content-card {
  background: #fff;
  padding: 24px;
  border-radius: 8px;
}

.filter-bar {
  margin-top: 16px;
}

.ranking-table-container {
  margin-top: 20px;
}

.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #f0f2f5;
  font-weight: bold;
  font-size: 14px;
}

.rank-badge.top {
  background: linear-gradient(135deg, #f56c6c, #e6a23c);
  color: white;
  font-size: 18px;
}

.route-name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.route-thumb {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  object-fit: cover;
}

.stat-number {
  font-weight: bold;
  font-size: 15px;
  color: #303133;
}

.rating-cell {
  display: flex;
  align-items: center;
  justify-content: center;
}

.mini-rating {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: center;
}

.rating-text {
  font-size: 12px;
  color: #606266;
}

.essay-feature {
  position: relative;
  background: linear-gradient(135deg, #fef9e7 0%, #fdf2e9 50%, #fef0f0 100%);
  border-radius: 12px;
  padding: 30px 40px;
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.essay-quote {
  position: absolute;
  top: 10px;
  left: 20px;
  font-size: 60px;
  color: rgba(230, 162, 60, 0.2);
  font-family: Georgia, serif;
  line-height: 1;
}

.essay-content {
  font-size: 16px;
  line-height: 2;
  color: #606266;
  margin-bottom: 20px;
  padding: 0 20px;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.essay-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.essay-author {
  display: flex;
  align-items: center;
}

.essay-meta {
  display: flex;
  align-items: center;
}
</style>
