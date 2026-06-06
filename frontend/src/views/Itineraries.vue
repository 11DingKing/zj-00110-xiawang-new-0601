<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">
        <template v-if="isAdmin">行程管理</template>
        <template v-else-if="isTeacher">我的行程</template>
        <template v-else>接待行程</template>
      </h2>
      <div class="filter-bar">
        <el-select
          v-model="statusFilter"
          placeholder="全部状态"
          style="width: 150px"
          clearable
          @change="loadItineraries"
        >
          <el-option label="待出发" value="pending" />
          <el-option label="进行中" value="in_progress" />
          <el-option label="已完成" value="completed" />
          <el-option label="已取消" value="cancelled" />
        </el-select>
        <el-date-picker
          v-model="dateFilter"
          type="date"
          placeholder="选择日期"
          style="width: 200px"
          @change="loadItineraries"
        />
        <el-button type="primary" @click="loadItineraries">
          <el-icon><Search /></el-icon>
          查询
        </el-button>
      </div>
    </div>

    <div class="content-card" v-loading="loading">
      <el-table :data="itinerariesList" style="width: 100%">
        <el-table-column label="线路名称" min-width="150" prop="routeName" />
        <el-table-column label="学校" min-width="150" prop="schoolName" />
        <el-table-column label="出行日期" width="120" align="center">
          <template #default="{ row }">{{
            formatDate(row.travelDate)
          }}</template>
        </el-table-column>
        <el-table-column label="人数" width="80" align="center">
          <template #default="{ row }">{{ row.studentCount }}</template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag
              :type="
                row.status === 'completed'
                  ? 'success'
                  : row.status === 'in_progress'
                    ? 'warning'
                    : row.status === 'cancelled'
                      ? 'danger'
                      : 'info'
              "
              size="small"
            >
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="120" align="center">
          <template #default="{ row }">
            <div style="display: flex; align-items: center; gap: 8px">
              <el-progress
                :percentage="row.progress || 0"
                :stroke-width="8"
                :show-text="false"
              />
              <span style="font-size: 12px">{{ row.progress || 0 }}%</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              link
              size="small"
              @click="viewDetail(row)"
            >
              <el-icon><Edit /></el-icon>
              详情
            </el-button>
            <el-button
              v-if="canQuickCheckIn(row)"
              type="success"
              link
              size="small"
              @click="quickCheckIn(row)"
            >
              <el-icon><Pointer /></el-icon>
              打卡
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="detailVisible" title="行程详情" width="800px">
      <div v-if="currentItinerary">
        <el-descriptions
          :column="2"
          border
          size="small"
          style="margin-bottom: 20px"
        >
          <el-descriptions-item label="线路">{{
            currentItinerary.routeName
          }}</el-descriptions-item>
          <el-descriptions-item label="学校">{{
            currentItinerary.schoolName
          }}</el-descriptions-item>
          <el-descriptions-item label="日期">{{
            formatDate(currentItinerary.travelDate)
          }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag
              :type="
                currentItinerary.status === 'completed'
                  ? 'success'
                  : currentItinerary.status === 'in_progress'
                    ? 'warning'
                    : currentItinerary.status === 'cancelled'
                      ? 'danger'
                      : 'info'
              "
              size="small"
            >
              {{ getStatusText(currentItinerary.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="报名人数"
            >{{ currentItinerary.studentCount }}人</el-descriptions-item
          >
          <el-descriptions-item label="缺勤人数">
            <span style="color: #f56c6c"
              >{{ currentItinerary.totalAbsentCount || 0 }}人</span
            >
          </el-descriptions-item>
        </el-descriptions>

        <div class="action-bar" style="margin-bottom: 16px">
          <el-button
            v-if="canUpdateCount"
            type="warning"
            size="small"
            @click="showUpdateCountDialog"
          >
            <el-icon><Edit /></el-icon>
            调整人数
          </el-button>
          <el-button
            v-if="canUpdateCount"
            type="info"
            size="small"
            @click="showAbsenceHistory = true"
          >
            <el-icon><History /></el-icon>
            缺勤记录
          </el-button>
          <el-button
            v-if="canGoToReview"
            type="success"
            size="small"
            @click="goToReview"
          >
            <el-icon><Star /></el-icon>
            去评价
          </el-button>
        </div>

        <h4 style="margin-bottom: 16px; color: #303133">行程点位进度</h4>
        <div class="itinerary-timeline">
          <div
            v-for="(point, index) in sortedPoints"
            :key="point._id"
            class="timeline-item"
            :class="{ 'is-current': isCurrentPoint(index) }"
          >
            <div class="timeline-dot">
              <el-icon
                v-if="point.checkInStatus === 'completed'"
                size="20"
                color="#67c23a"
                ><CircleCheck
              /></el-icon>
              <el-icon
                v-else-if="point.checkInStatus === 'checked_in'"
                size="20"
                color="#e6a23c"
                ><Loading
              /></el-icon>
              <el-icon
                v-else-if="point.checkInStatus === 'skipped'"
                size="20"
                color="#909399"
                ><CircleClose
              /></el-icon>
              <el-icon v-else size="20" color="#c0c4cc"><Pointer /></el-icon>
            </div>
            <div class="timeline-content">
              <div
                style="
                  display: flex;
                  justify-content: space-between;
                  align-items: flex-start;
                "
              >
                <div style="flex: 1">
                  <div
                    style="
                      font-weight: bold;
                      font-size: 15px;
                      margin-bottom: 6px;
                    "
                  >
                    <span style="margin-right: 8px">第{{ point.order }}站</span>
                    <el-icon><Location /></el-icon>
                    {{ point.baseName }}
                  </div>
                  <div style="color: #606266; margin-bottom: 4px">
                    <el-icon><Clock /></el-icon> {{ point.startTime }} -
                    {{ point.endTime }}
                  </div>
                  <div style="color: #606266; margin-bottom: 4px">
                    <el-icon><Collection /></el-icon> 主题: {{ point.theme }}
                  </div>
                  <div style="color: #909399; font-size: 13px">
                    报名{{ currentItinerary.studentCount }}人 | 实际{{
                      point.actualStudentCount || "未签到"
                    }}人
                    <span
                      v-if="point.absentCount > 0"
                      style="color: #f56c6c; margin-left: 8px"
                    >
                      (缺勤{{ point.absentCount }}人)
                    </span>
                  </div>
                  <div
                    style="color: #909399; font-size: 12px; margin-top: 4px"
                    v-if="point.checkInTime"
                  >
                    签到时间: {{ formatDateTime(point.checkInTime) }}
                  </div>
                </div>
                <div
                  style="
                    margin-left: 16px;
                    display: flex;
                    flex-direction: column;
                    gap: 8px;
                  "
                >
                  <el-tag
                    :type="getCheckInTagType(point.checkInStatus)"
                    size="small"
                  >
                    {{ getCheckInText(point.checkInStatus) }}
                  </el-tag>
                  <div style="display: flex; gap: 4px">
                    <el-button
                      v-if="canCheckInPoint(point, index)"
                      type="primary"
                      size="small"
                      @click="checkIn(point)"
                    >
                      签到
                    </el-button>
                    <el-button
                      v-if="canCompletePoint(point, index)"
                      type="success"
                      size="small"
                      @click="complete(point)"
                    >
                      完成
                    </el-button>
                    <el-button
                      v-if="canSkipPointAction(point, index)"
                      type="info"
                      size="small"
                      @click="skipPoint(point)"
                    >
                      跳过
                    </el-button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>

    <el-dialog v-model="checkInDialogVisible" title="签到确认" width="450px">
      <div v-if="checkInPoint">
        <el-alert
          :title="checkInPoint.baseName"
          type="info"
          :closable="false"
          style="margin-bottom: 16px"
        >
          <template #default>
            <div style="font-size: 13px; color: #909399">
              第{{ checkInPoint.order }}站 · {{ checkInPoint.theme }}
            </div>
          </template>
        </el-alert>
        <el-form :model="checkInForm" label-width="100px">
          <el-form-item label="实际人数">
            <el-input-number
              v-model="checkInForm.actualStudentCount"
              :min="1"
              :max="currentItinerary?.studentCount"
              style="width: 100%"
            />
            <div style="color: #909399; font-size: 12px; margin-top: 4px">
              报名人数: {{ currentItinerary?.studentCount }}人
            </div>
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="checkInForm.notes"
              type="textarea"
              :rows="2"
              placeholder="请输入备注（可选）"
            />
          </el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="checkInDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="confirmCheckIn">确认签到</el-button>
        </template>
      </div>
    </el-dialog>

    <el-dialog v-model="updateCountVisible" title="缺勤人数调整" width="500px">
      <el-form :model="updateCountForm" label-width="120px">
        <el-form-item label="当前人数">
          <span style="font-size: 15px; font-weight: bold; color: #409eff">
            {{ currentItinerary?.studentCount }}人
          </span>
        </el-form-item>
        <el-form-item label="调整后人数" required>
          <el-input-number
            v-model="updateCountForm.newCount"
            :min="1"
            :max="currentItinerary?.studentCount"
            style="width: 100%"
          />
          <div
            style="color: #f56c6c; font-size: 12px; margin-top: 4px"
            v-if="currentItinerary"
          >
            将缺勤
            {{ currentItinerary.studentCount - updateCountForm.newCount }} 人
          </div>
        </el-form-item>
        <el-form-item label="从哪个点位开始">
          <el-select
            v-model="updateCountForm.pointId"
            style="width: 100%"
            placeholder="默认从第一个待签到点位开始"
          >
            <el-option
              v-for="point in pendingPoints"
              :key="point._id"
              :label="`${point.baseName} (第${point.order}站)`"
              :value="point._id"
            />
          </el-select>
          <div style="color: #909399; font-size: 12px; margin-top: 4px">
            选择后将联动调整该点位及后续所有点位的接待容量
          </div>
        </el-form-item>
        <el-form-item label="缺勤原因">
          <el-input
            v-model="updateCountForm.reason"
            type="textarea"
            :rows="2"
            placeholder="请输入缺勤原因（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="updateCountVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmUpdateCount"
          >确认调整</el-button
        >
      </template>
    </el-dialog>

    <el-dialog v-model="showAbsenceHistory" title="缺勤调整记录" width="700px">
      <el-table :data="absenceHistory" v-loading="loadingHistory" size="small">
        <el-table-column label="调整时间" width="160">
          <template #default="{ row }">{{
            formatDateTime(row.createdAt)
          }}</template>
        </el-table-column>
        <el-table-column label="调整人" width="120" prop="adjustedByName" />
        <el-table-column label="原有人数" width="80" align="center">
          <template #default="{ row }">{{ row.originalCount }}人</template>
        </el-table-column>
        <el-table-column label="调整后" width="80" align="center">
          <template #default="{ row }">{{ row.newCount }}人</template>
        </el-table-column>
        <el-table-column label="缺勤" width="80" align="center">
          <template #default="{ row }">
            <span style="color: #f56c6c">{{ row.absentCount }}人</span>
          </template>
        </el-table-column>
        <el-table-column label="原因" prop="reason" />
        <el-table-column label="影响点位">
          <template #default="{ row }">
            <span v-if="row.affectedPoints?.length > 0">
              {{ row.affectedPoints.map((p) => p.baseName).join("、") }}
            </span>
            <span v-else>-</span>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Search,
  Edit,
  Clock,
  Collection,
  Location,
  Pointer,
  CircleCheck,
  CircleClose,
  Loading,
  History,
  Star,
} from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { itineraries } from "@/api";
import { useUserStore } from "@/store/user";
import { useFormat } from "@/composables/useFormat";
import { useRole } from "@/composables/useRole";

const router = useRouter();
const userStore = useUserStore();
const {
  getItineraryStatusText,
  getCheckInText,
  getCheckInTagType,
  formatDate,
  formatDateTime,
} = useFormat();
const {
  isAdmin,
  isTeacher,
  isBaseOperator,
  canCheckIn,
  canSkipPoint,
  canUpdateStudentCount,
  canSubmitReview,
  isOwnBase,
} = useRole();

const loading = ref(false);
const loadingHistory = ref(false);
const itinerariesList = ref([]);
const statusFilter = ref("");
const dateFilter = ref(null);
const detailVisible = ref(false);
const checkInDialogVisible = ref(false);
const updateCountVisible = ref(false);
const showAbsenceHistory = ref(false);
const currentItinerary = ref(null);
const checkInPoint = ref(null);
const absenceHistory = ref([]);

const checkInForm = ref({
  actualStudentCount: 0,
  notes: "",
});

const updateCountForm = ref({
  newCount: 0,
  pointId: "",
  reason: "",
});

const sortedPoints = computed(() => {
  if (!currentItinerary.value?.points) return [];
  return [...currentItinerary.value.points].sort((a, b) => a.order - b.order);
});

const pendingPoints = computed(() => {
  return sortedPoints.value.filter((p) => p.checkInStatus === "pending");
});

const canUpdateCount = computed(() => {
  return (
    currentItinerary.value &&
    canUpdateStudentCount.value &&
    currentItinerary.value.status !== "cancelled" &&
    currentItinerary.value.status !== "completed"
  );
});

const canGoToReview = computed(() => {
  return (
    currentItinerary.value?.status === "completed" && canSubmitReview.value
  );
});

const getStatusText = getItineraryStatusText;

const isCurrentPoint = (index) => {
  return currentItinerary.value?.currentPointIndex === index;
};

const canQuickCheckIn = (row) => {
  if (row.status !== "pending" && row.status !== "in_progress") return false;
  if (isBaseOperator.value) return false;
  return canCheckIn.value;
};

const canCheckInPoint = (point, index) => {
  if (point.checkInStatus !== "pending") return false;
  if (!isCurrentPoint(index)) return false;
  if (isBaseOperator.value) {
    return isOwnBase(point.baseId);
  }
  return canCheckIn.value;
};

const canCompletePoint = (point, index) => {
  if (point.checkInStatus !== "checked_in") return false;
  if (!isCurrentPoint(index)) return false;
  if (isBaseOperator.value) {
    return isOwnBase(point.baseId);
  }
  return canCheckIn.value;
};

const canSkipPointAction = (point, index) => {
  if (point.checkInStatus !== "pending") return false;
  if (!isCurrentPoint(index)) return false;
  return canSkipPoint.value;
};

const loadItineraries = async () => {
  loading.value = true;
  try {
    const params = {};
    if (statusFilter.value) params.status = statusFilter.value;
    if (dateFilter.value)
      params.date = dayjs(dateFilter.value).format("YYYY-MM-DD");
    const res = await itineraries.getList(params);
    itinerariesList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const viewDetail = async (row) => {
  const res = await itineraries.getById(row._id);
  currentItinerary.value = res.data;
  detailVisible.value = true;
};

const quickCheckIn = async (row) => {
  await viewDetail(row);
};

const checkIn = (point) => {
  checkInPoint.value = point;
  checkInForm.value.actualStudentCount = currentItinerary.value.studentCount;
  checkInForm.value.notes = "";
  checkInDialogVisible.value = true;
};

const confirmCheckIn = async () => {
  try {
    await itineraries.checkIn(
      currentItinerary.value._id,
      checkInPoint.value._id,
      {
        actualStudentCount: checkInForm.value.actualStudentCount,
        absentCount:
          currentItinerary.value.studentCount -
          checkInForm.value.actualStudentCount,
        notes: checkInForm.value.notes,
      },
    );
    ElMessage.success("签到成功，行程已推进");
    checkInDialogVisible.value = false;
    await viewDetail(currentItinerary.value);
    await loadItineraries();
  } catch {}
};

const complete = async (point) => {
  try {
    await ElMessageBox.confirm(
      `确认"${point.baseName}"的研学活动已完成？完成后将自动推进到下一个点位。`,
      "完成确认",
      { type: "success", confirmButtonText: "确认完成" },
    );
    await itineraries.complete(currentItinerary.value._id, point._id);
    ElMessage.success("已完成，行程已推进");
    await viewDetail(currentItinerary.value);
    await loadItineraries();
  } catch {}
};

const skipPoint = async (point) => {
  try {
    const { value: reason } = await ElMessageBox.prompt(
      `请输入跳过"${point.baseName}"的原因`,
      "跳过点位",
      {
        confirmButtonText: "确认跳过",
        cancelButtonText: "取消",
        type: "warning",
      },
    );
    await itineraries.skipPoint(currentItinerary.value._id, point._id, {
      reason,
    });
    ElMessage.success("已跳过该点位");
    await viewDetail(currentItinerary.value);
    await loadItineraries();
  } catch {}
};

const showUpdateCountDialog = () => {
  updateCountForm.value.newCount = currentItinerary.value.studentCount;
  updateCountForm.value.pointId = pendingPoints.value[0]?._id || "";
  updateCountForm.value.reason = "";
  updateCountVisible.value = true;
};

const confirmUpdateCount = async () => {
  try {
    const absent =
      currentItinerary.value.studentCount - updateCountForm.value.newCount;
    if (absent <= 0) {
      ElMessage.warning("请输入小于当前人数的数值");
      return;
    }
    await ElMessageBox.confirm(
      `确认将人数从${currentItinerary.value.studentCount}人调整为${updateCountForm.value.newCount}人？\n将缺勤${absent}人，后续点位的接待容量将自动调整。`,
      "缺勤调整确认",
      { type: "warning" },
    );
    await itineraries.updateStudentCount(currentItinerary.value._id, {
      newCount: updateCountForm.value.newCount,
      pointId: updateCountForm.value.pointId || undefined,
      reason: updateCountForm.value.reason,
    });
    ElMessage.success("人数已更新，后续点位容量已联动调整");
    updateCountVisible.value = false;
    await viewDetail(currentItinerary.value);
    await loadItineraries();
  } catch {}
};

const goToReview = () => {
  router.push("/my-reviews");
};

const loadAbsenceHistory = async () => {
  if (!currentItinerary.value) return;
  loadingHistory.value = true;
  try {
    const res = await itineraries.getAbsenceHistory(currentItinerary.value._id);
    absenceHistory.value = res.data;
  } finally {
    loadingHistory.value = false;
  }
};

watch(showAbsenceHistory, (val) => {
  if (val) loadAbsenceHistory();
});

onMounted(loadItineraries);
</script>

<style scoped>
.itinerary-timeline {
  position: relative;
  padding-left: 40px;
}

.timeline-item {
  position: relative;
  padding: 16px 0;
  border-bottom: 1px solid #ebeef5;
}

.timeline-item:last-child {
  border-bottom: none;
}

.timeline-item.is-current {
  background: #ecf5ff;
  margin: 0 -16px;
  padding: 16px;
  border-radius: 8px;
}

.timeline-dot {
  position: absolute;
  left: -40px;
  top: 16px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid #ebeef5;
  display: flex;
  align-items: center;
  justify-content: center;
}

.timeline-item.is-current .timeline-dot {
  border-color: #409eff;
  background: #ecf5ff;
}

.timeline-content {
  flex: 1;
}

.action-bar {
  display: flex;
  gap: 8px;
}
</style>
