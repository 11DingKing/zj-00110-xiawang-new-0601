<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">申请审核</h2>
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
        <el-table-column prop="schoolName" label="学校" width="180" />
        <el-table-column prop="teacherName" label="申请人" width="100" />
        <el-table-column prop="routeName" label="线路" width="160" />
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
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="viewDetail(row)"
              >详情</el-button
            >
            <el-button
              size="small"
              type="success"
              link
              v-if="row.status === 'pending'"
              @click="approve(row)"
              >通过</el-button
            >
            <el-button
              size="small"
              type="danger"
              link
              v-if="row.status === 'pending'"
              @click="reject(row)"
              >拒绝</el-button
            >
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
          <p style="margin-top: 8px; color: #e6a23c">
            建议：更换出行日期或调整学生人数
          </p>
        </div>

        <el-descriptions :column="2" border style="margin-bottom: 20px">
          <el-descriptions-item label="学校">{{
            currentApp.schoolName
          }}</el-descriptions-item>
          <el-descriptions-item label="申请人">{{
            currentApp.teacherName
          }}</el-descriptions-item>
          <el-descriptions-item label="线路">{{
            currentApp.routeName
          }}</el-descriptions-item>
          <el-descriptions-item label="学生人数"
            >{{ currentApp.studentCount }}人</el-descriptions-item
          >
          <el-descriptions-item label="学段">{{
            getGradeText(currentApp.grade)
          }}</el-descriptions-item>
          <el-descriptions-item label="出行日期">{{
            formatDate(currentApp.travelDate)
          }}</el-descriptions-item>
          <el-descriptions-item label="申请状态">
            <span :class="`status-badge status-${currentApp.status}`">{{
              getStatusText(currentApp.status)
            }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="申请时间">{{
            formatDateTime(currentApp.createdAt)
          }}</el-descriptions-item>
        </el-descriptions>

        <div v-if="currentApp.rejectionReason" style="margin-bottom: 20px">
          <h4 style="margin-bottom: 8px">拒绝原因：</h4>
          <p style="color: #f56c6c">{{ currentApp.rejectionReason }}</p>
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
          type="success"
          v-if="currentApp?.status === 'pending'"
          @click="approve(currentApp)"
          >通过申请</el-button
        >
        <el-button
          type="danger"
          v-if="currentApp?.status === 'pending'"
          @click="showRejectDialog"
          >拒绝申请</el-button
        >
      </template>
    </el-dialog>

    <el-dialog v-model="rejectVisible" title="拒绝申请" width="400px">
      <el-form :model="rejectForm" label-width="80px">
        <el-form-item label="拒绝原因" prop="reason">
          <el-input
            v-model="rejectForm.reason"
            type="textarea"
            :rows="4"
            placeholder="请输入拒绝原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" @click="confirmReject">确认拒绝</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Search, Warning } from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { applications } from "@/api";
import { useFormat } from "@/composables/useFormat";
import { useRole } from "@/composables/useRole";

const { getGradeText, getStatusText, formatDate, formatDateTime } = useFormat();
const { canReviewApplications } = useRole();

const loading = ref(false);
const applicationsList = ref([]);
const statusFilter = ref("");
const detailVisible = ref(false);
const rejectVisible = ref(false);
const currentApp = ref(null);
const rejectForm = ref({ reason: "" });

const loadApplications = async () => {
  loading.value = true;
  try {
    const res = await applications.getList({
      status: statusFilter.value || undefined,
    });
    applicationsList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const viewDetail = async (row) => {
  const res = await applications.getById(row._id);
  currentApp.value = res.data;
  detailVisible.value = true;
};

const approve = async (row) => {
  try {
    if (row.conflictInfo?.hasConflict) {
      await ElMessageBox.confirm(
        "该申请存在接待容量冲突，确定仍要通过吗？",
        "容量冲突提醒",
        { type: "warning" },
      );
    } else {
      await ElMessageBox.confirm("确定通过该申请吗？", "提示", {
        type: "success",
      });
    }
    await applications.review(row._id, { status: "approved" });
    ElMessage.success("申请已通过");
    detailVisible.value = false;
    loadApplications();
  } catch {}
};

const reject = (row) => {
  currentApp.value = row;
  rejectForm.value.reason = "";
  rejectVisible.value = true;
};

const showRejectDialog = () => {
  rejectForm.value.reason = "";
  rejectVisible.value = true;
};

const confirmReject = async () => {
  if (!rejectForm.value.reason.trim()) {
    ElMessage.warning("请输入拒绝原因");
    return;
  }
  try {
    await applications.review(currentApp.value._id, {
      status: "rejected",
      rejectionReason: rejectForm.value.reason,
    });
    ElMessage.success("申请已拒绝");
    rejectVisible.value = false;
    detailVisible.value = false;
    loadApplications();
  } catch {}
};

onMounted(loadApplications);
</script>
