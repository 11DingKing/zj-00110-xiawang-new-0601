<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">
        <template v-if="isAdmin">数据概览</template>
        <template v-else-if="isTeacher">我的首页</template>
        <template v-else>基地运营首页</template>
      </h2>
    </div>

    <el-row :gutter="20" style="margin-bottom: 20px">
      <el-col :span="6" v-for="stat in statsCards" :key="stat.label">
        <div class="stats-card">
          <div class="label">{{ stat.label }}</div>
          <div class="value" :style="{ color: stat.color }">
            {{ stat.value }}
          </div>
          <div class="trend" v-if="stat.trend">
            <el-icon :color="stat.trendColor"><TrendCharts /></el-icon>
            {{ stat.trend }}
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12" v-if="isAdmin">
        <div class="chart-container">
          <h3 style="margin-bottom: 16px">线路报名热度</h3>
          <div ref="popularityChart" style="height: 300px"></div>
        </div>
      </el-col>
      <el-col :span="12" v-if="isAdmin">
        <div class="chart-container">
          <h3 style="margin-bottom: 16px">基地接待饱和度</h3>
          <div ref="saturationChart" style="height: 300px"></div>
        </div>
      </el-col>
      <el-col :span="12" v-if="isTeacher">
        <div class="chart-container">
          <h3 style="margin-bottom: 16px">我的申请统计</h3>
          <div ref="teacherChart" style="height: 300px"></div>
        </div>
      </el-col>
      <el-col :span="12" v-if="isBaseOperator">
        <div class="chart-container">
          <h3 style="margin-bottom: 16px">今日接待情况</h3>
          <div ref="baseChart" style="height: 300px"></div>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="table-container">
          <h3 style="margin-bottom: 16px">
            <template v-if="isAdmin">最近申请</template>
            <template v-else-if="isTeacher">我的行程</template>
            <template v-else>今日待接待</template>
          </h3>
          <el-table :data="recentData" style="width: 100%" size="small">
            <el-table-column prop="schoolName" label="学校" v-if="!isTeacher" />
            <el-table-column prop="routeName" label="线路" />
            <el-table-column prop="studentCount" label="人数" width="80" />
            <el-table-column label="日期" width="120">
              <template #default="{ row }">
                {{ formatDate(row.travelDate || row.createdAt) }}
              </template>
            </el-table-column>
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <span :class="`status-badge status-${row.status}`">
                  {{ getStatusText(row.status) }}
                </span>
              </template>
            </el-table-column>
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from "vue";
import * as echarts from "echarts";
import dayjs from "dayjs";
import { TrendCharts } from "@element-plus/icons-vue";
import { stats, itineraries } from "@/api";
import { useUserStore } from "@/store/user";
import { useRole } from "@/composables/useRole";
import { useFormat } from "@/composables/useFormat";

const userStore = useUserStore();
const { isAdmin, isTeacher, isBaseOperator } = useRole();
const { formatDate, getStatusText } = useFormat();
const popularityChart = ref(null);
const saturationChart = ref(null);
const teacherChart = ref(null);
const baseChart = ref(null);

const overview = ref({});
const recentData = ref([]);

const statsCards = computed(() => {
  if (isAdmin) {
    return [
      {
        label: "研学基地",
        value: overview.value.totalBases || 0,
        color: "#409eff",
        trend: "正常运营",
      },
      {
        label: "研学线路",
        value: overview.value.totalRoutes || 0,
        color: "#67c23a",
        trend: "5条热门线路",
      },
      {
        label: "待审核申请",
        value: overview.value.pendingApplications || 0,
        color: "#e6a23c",
        trend: "需及时处理",
      },
      {
        label: "今日行程",
        value: overview.value.todayItineraries || 0,
        color: "#f56c6c",
        trend: "进行中",
      },
    ];
  } else if (isTeacher) {
    return [
      {
        label: "我的申请",
        value: teacherStats.value.myApplications || 0,
        color: "#409eff",
      },
      {
        label: "已通过",
        value: teacherStats.value.myApprovedApplications || 0,
        color: "#67c23a",
      },
      {
        label: "已完成行程",
        value: teacherStats.value.myCompletedItineraries || 0,
        color: "#e6a23c",
      },
      {
        label: "待评价",
        value: teacherStats.value.myReviews || 0,
        color: "#f56c6c",
      },
    ];
  } else {
    return [
      {
        label: "今日接待团",
        value: baseStats.value.todayItineraries || 0,
        color: "#409eff",
      },
      {
        label: "已签到",
        value: baseStats.value.todayCheckedIn || 0,
        color: "#67c23a",
      },
      {
        label: "已完成",
        value: baseStats.value.todayCompleted || 0,
        color: "#e6a23c",
      },
      {
        label: "今日剩余容量",
        value: baseStats.value.todayAvailable || 0,
        color: "#909399",
      },
    ];
  }
});

const teacherStats = ref({});
const baseStats = ref({});

const loadData = async () => {
  try {
    if (isAdmin) {
      const res = await stats.getOverview();
      overview.value = res.data.stats;
      recentData.value = res.data.recentApplications;
    } else if (isTeacher) {
      const res = await stats.getTeacherStats();
      teacherStats.value = res.data;
      const itinRes = await itineraries.getList();
      recentData.value = itinRes.data.slice(0, 5);
    } else {
      const res = await stats.getBaseOperatorStats();
      baseStats.value = res.data;
      const itinRes = await itineraries.getList({
        date: dayjs().format("YYYY-MM-DD"),
      });
      recentData.value = itinRes.data;
    }
  } catch (error) {
    console.error("Load data error:", error);
  }
};

const initCharts = async () => {
  if (isAdmin) {
    const [popularityRes, saturationRes] = await Promise.all([
      stats.getRoutePopularity(),
      stats.getBaseSaturation(),
    ]);

    if (popularityChart.value) {
      const chart = echarts.init(popularityChart.value);
      chart.setOption({
        tooltip: { trigger: "axis" },
        xAxis: { type: "value" },
        yAxis: {
          type: "category",
          data: popularityRes.data.map((item) => item.routeName).reverse(),
        },
        series: [
          {
            type: "bar",
            data: popularityRes.data
              .map((item) => item.applicationCount)
              .reverse(),
            itemStyle: { color: "#409eff" },
          },
        ],
      });
    }

    if (saturationChart.value) {
      const chart = echarts.init(saturationChart.value);
      chart.setOption({
        tooltip: { trigger: "axis" },
        xAxis: {
          type: "category",
          data: saturationRes.data.slice(0, 6).map((item) => item.baseName),
          axisLabel: { rotate: 30 },
        },
        yAxis: { type: "value", max: 100, name: "饱和度(%)" },
        series: [
          {
            type: "bar",
            data: saturationRes.data
              .slice(0, 6)
              .map((item) => item.saturationRate),
            itemStyle: {
              color: (params) =>
                params.data >= 80
                  ? "#f56c6c"
                  : params.data >= 50
                    ? "#e6a23c"
                    : "#67c23a",
            },
          },
        ],
      });
    }
  } else if (isTeacher && teacherChart.value) {
    const chart = echarts.init(teacherChart.value);
    chart.setOption({
      tooltip: { trigger: "item" },
      series: [
        {
          type: "pie",
          radius: ["40%", "70%"],
          data: [
            {
              value: teacherStats.value.myApprovedApplications || 0,
              name: "已通过",
              itemStyle: { color: "#67c23a" },
            },
            {
              value:
                (teacherStats.value.myApplications || 0) -
                (teacherStats.value.myApprovedApplications || 0),
              name: "待审核/已拒绝",
              itemStyle: { color: "#e6a23c" },
            },
            {
              value: teacherStats.value.myCompletedItineraries || 0,
              name: "已完成",
              itemStyle: { color: "#409eff" },
            },
          ],
        },
      ],
    });
  } else if (isBaseOperator && baseChart.value) {
    const chart = echarts.init(baseChart.value);
    const total = baseStats.value.todayCapacity || 1;
    chart.setOption({
      tooltip: { trigger: "item" },
      series: [
        {
          type: "gauge",
          progress: { show: true, width: 18 },
          axisLine: { lineStyle: { width: 18 } },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          title: { show: false },
          detail: {
            valueAnimation: true,
            fontSize: 24,
            formatter: "{value}%",
            offsetCenter: [0, "70%"],
          },
          data: [
            {
              value: Math.round(
                ((baseStats.value.todayBooked || 0) / total) * 100,
              ),
              name: "接待率",
            },
          ],
        },
      ],
    });
  }
};

onMounted(() => {
  loadData().then(initCharts);
});
</script>
