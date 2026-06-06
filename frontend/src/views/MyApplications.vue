<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">我的申请</h2>
      <el-button type="primary" @click="goToApply">
        <el-icon><Plus /></el-icon>
        发起新申请
      </el-button>
    </div>

    <div class="search-bar">
      <el-select
        v-model="statusFilter"
        placeholder="申请状态"
        clearable
        style="width: 150px"
      >
        <el-option label="待审核" value="pending" />
        <el-option label="已通过" value="approved" />
        <el-option label="已拒绝" value="rejected" />
        <el-option label="已取消" value="cancelled" />
      </el-select>
      <el-button type="primary" @click="loadApplications">
        <el-icon><Search /></el-icon>
        搜索
      </el-button>
    </div>

    <div class="table-container">
      <el-table
        :data="applicationsList"
        v-loading="loading"
        style="width: 100%"
      >
        <el-table-column prop="routeName" label="线路" width="180" />
        <el-table-column prop="studentCount" label="学生人数" width="100" />
        <el-table-column label="学段" width="80">
          <template #default="{ row }">{{ getGradeText(row.grade) }}</template>
        </el-table-column>
        <el-table-column label="出行日期" width="120">
          <template #default="{ row }">{{
            formatDate(row.travelDate)
          }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <span :class="`status-badge status-${row.status}`">
              {{ getStatusText(row.status) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" width="160">
          <template #default="{ row }">{{
            formatDateTime(row.createdAt)
          }}</template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="viewDetail(row)"
              >详情</el-button
            >
            <el-button
              size="small"
              type="warning"
              link
              v-if="row.status === 'pending'"
              @click="cancelApplication(row)"
            >
              取消
            </el-button>
            <el-button
              size="small"
              type="success"
              link
              v-if="row.status === 'approved' && !row.itineraryId"
              @click="viewItinerary(row)"
            >
              查看行程
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="detailVisible" title="申请详情" width="700px">
      <div v-if="currentApp">
        <div
          v-if="currentApp.conflictInfo?.hasConflict"
          class="conflict-warning"
        >
          <el-icon><Warning /></el-icon>
          <strong>接待容量冲突警告：</strong>
          <ul style="margin-top: 8px">
            <li
              v-for="(conflict, index) in currentApp.conflictInfo
                .conflictPoints"
              :key="index"
            >
              {{ conflict.baseName }}：当日剩余{{
                conflict.available
              }}个名额，申请{{ conflict.requested }}人
            </li>
          </ul>
        </div>

        <el-descriptions :column="2" border style="margin-bottom: 20px">
          <el-descriptions-item label="线路">{{
            currentApp.routeName
          }}</el-descriptions-item>
          <el-descriptions-item label="学生人数"
            >{{ currentApp.studentCount }}人</el-descriptions-item
          >
          <el-descriptions-item label="学段">{{
            getGradeText(currentApp.grade)
          }}</el-descriptions-item>
          <el-descriptions-item label="随行老师"
            >{{ currentApp.teacherCount || 0 }}人</el-descriptions-item
          >
          <el-descriptions-item label="出行日期">{{
            formatDate(currentApp.travelDate)
          }}</el-descriptions-item>
          <el-descriptions-item label="申请状态">
            <span :class="`status-badge status-${currentApp.status}`">{{
              getStatusText(currentApp.status)
            }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="联系电话">{{
            currentApp.contactPhone
          }}</el-descriptions-item>
          <el-descriptions-item label="申请时间">{{
            formatDateTime(currentApp.createdAt)
          }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="currentApp.rejectionReason" style="margin-bottom: 20px">
          <h4 style="margin-bottom: 8px">拒绝原因：</h4>
          <p style="color: #f56c6c">{{ currentApp.rejectionReason }}</p>
        </div>

        <div v-if="currentApp.notes" style="margin-bottom: 20px">
          <h4 style="margin-bottom: 8px">备注：</h4>
          <p style="color: #606266">{{ currentApp.notes }}</p>
        </div>

        <h4 style="margin-bottom: 12px">线路行程：</h4>
        <div class="itinerary-timeline" v-if="currentApp.routeId?.points">
          <div
            v-for="(point, index) in currentApp.routeId.points"
            :key="index"
            class="timeline-item pending"
          >
            <div style="font-weight: bold; margin-bottom: 4px">
              第{{ index + 1 }}站: {{ point.baseId?.name || "未知基地" }}
            </div>
            <div style="color: #606266">主题: {{ point.theme }}</div>
            <div style="color: #909399; font-size: 13px">
              停留{{ point.duration }}分钟 | 单次上限{{ point.maxCapacity }}人
            </div>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
        <el-button
          type="warning"
          v-if="currentApp?.status === 'pending'"
          @click="cancelApplication(currentApp)"
        >
          取消申请
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { Search, Plus, Warning } from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { applications } from "@/api";
import { useFormat } from "@/composables/useFormat";
import { useRole } from "@/composables/useRole";

const router = useRouter();
const { getGradeText, getStatusText, formatDate, formatDateTime } = useFormat();
const { canCreateApplication } = useRole();

const loading = ref(false);
const applicationsList = ref([]);
const statusFilter = ref("");
const detailVisible = ref(false);
const currentApp = ref(null);

const loadApplications = async () => {
  loading.value = true;
  try {
    const res = await applications.getMyList({
      status: statusFilter.value || undefined,
    });
    applicationsList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const goToApply = () => {
  router.push("/apply");
};

const viewDetail = async (row) => {
  const res = await applications.getById(row._id);
  currentApp.value = res.data;
  detailVisible.value = true;
};

const viewItinerary = (row) => {
  router.push(`/itineraries/${row.itineraryId}`);
};

const cancelApplication = async (row) => {
  try {
    await ElMessageBox.confirm("确定取消该申请吗？", "提示", {
      type: "warning",
    });
    await applications.cancel(row._id);
    ElMessage.success("申请已取消");
    detailVisible.value = false;
    loadApplications();
  } catch {}
};

onMounted(loadApplications);
</script>
