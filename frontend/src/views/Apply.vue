<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">发起研学申请</h2>
    </div>

    <div class="content-card">
      <el-form :model="form" :rules="rules" ref="applyForm" label-width="120px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="学校名称" prop="schoolName">
              <el-input
                v-model="form.schoolName"
                placeholder="请输入学校名称"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="申请人姓名" prop="teacherName">
              <el-input
                v-model="form.teacherName"
                placeholder="请输入申请人姓名"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="联系电话" prop="contactPhone">
              <el-input
                v-model="form.contactPhone"
                placeholder="请输入联系电话"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="学段" prop="grade">
              <el-select
                v-model="form.grade"
                placeholder="请选择学段"
                style="width: 100%"
              >
                <el-option label="小学" value="primary" />
                <el-option label="初中" value="junior" />
                <el-option label="高中" value="senior" />
                <el-option label="大学" value="university" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="学生人数" prop="studentCount">
              <el-input-number
                v-model="form.studentCount"
                :min="1"
                :max="500"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="随行老师" prop="teacherCount">
              <el-input-number
                v-model="form.teacherCount"
                :min="0"
                :max="50"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="选择线路" prop="routeId">
              <el-select
                v-model="form.routeId"
                placeholder="请选择研学线路"
                style="width: 100%"
                @change="onRouteChange"
              >
                <el-option
                  v-for="route in routesList"
                  :key="route._id"
                  :label="route.name"
                  :value="route._id"
                >
                  <div
                    style="
                      display: flex;
                      justify-content: space-between;
                      align-items: center;
                    "
                  >
                    <span>{{ route.name }}</span>
                    <span style="font-size: 12px; color: #909399"
                      >{{ route.points?.length || 0 }}个研学点</span
                    >
                  </div>
                </el-option>
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="出行日期" prop="travelDate">
              <el-date-picker
                v-model="form.travelDate"
                type="date"
                placeholder="选择出行日期"
                :disabled-date="disabledDate"
                style="width: 100%"
                @change="validateCapacity"
              />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="备注">
          <el-input
            v-model="form.notes"
            type="textarea"
            :rows="3"
            placeholder="其他需要说明的事项"
          />
        </el-form-item>

        <div v-if="selectedRoute" class="route-preview">
          <h4 style="margin-bottom: 12px">
            线路预览：{{ selectedRoute.name }}
          </h4>
          <el-descriptions
            :column="2"
            border
            size="small"
            style="margin-bottom: 12px"
          >
            <el-descriptions-item label="线路类型">{{
              getTypeText(selectedRoute.type)
            }}</el-descriptions-item>
            <el-descriptions-item label="总时长"
              >{{ Math.floor(selectedRoute.totalDuration / 60) }}小时{{
                selectedRoute.totalDuration % 60
              }}分钟</el-descriptions-item
            >
            <el-descriptions-item label="适合学段">
              <span
                v-for="g in selectedRoute.suitableGrades"
                :key="g"
                class="grade-tag"
                style="margin-right: 4px"
                >{{ getGradeText(g) }}</span
              >
            </el-descriptions-item>
            <el-descriptions-item label="研学点数量"
              >{{ selectedRoute.points?.length || 0 }}个</el-descriptions-item
            >
          </el-descriptions>
          <div class="itinerary-timeline">
            <div
              v-for="(point, index) in selectedRoute.points"
              :key="index"
              class="timeline-item pending"
            >
              <div style="font-weight: bold; margin-bottom: 4px">
                第{{ index + 1 }}站: {{ point.baseId?.name || "未知基地" }}
              </div>
              <div style="color: #606266; margin-bottom: 4px">
                主题: {{ point.theme }}
              </div>
              <div style="color: #909399; font-size: 13px">
                停留{{ point.duration }}分钟 | 单次上限{{ point.maxCapacity }}人
              </div>
            </div>
          </div>
        </div>

        <div
          v-if="conflictInfo"
          :class="[
            'conflict-box',
            conflictInfo.hasConflict ? 'has-conflict' : 'no-conflict',
          ]"
        >
          <el-icon
            :size="20"
            :color="conflictInfo.hasConflict ? '#f56c6c' : '#67c23a'"
          >
            <component
              :is="conflictInfo.hasConflict ? 'Warning' : 'CircleCheck'"
            />
          </el-icon>
          <div style="flex: 1; margin-left: 12px">
            <strong>{{
              conflictInfo.hasConflict ? "接待容量冲突" : "容量校验通过"
            }}</strong>
            <div v-if="conflictInfo.hasConflict" style="margin-top: 8px">
              <ul style="margin: 0; padding-left: 20px">
                <li
                  v-for="(conflict, idx) in conflictInfo.conflictPoints"
                  :key="idx"
                >
                  {{ conflict.baseName }}：当日剩余{{
                    conflict.available
                  }}个名额，申请{{ conflict.requested }}人，超员{{
                    conflict.requested - conflict.available
                  }}人
                </li>
              </ul>
              <p style="margin-top: 8px; color: #e6a23c">
                建议：更换出行日期或调整学生人数
              </p>
            </div>
            <div v-else style="margin-top: 8px; color: #67c23a">
              所有研学点当日接待容量充足，可以提交申请
            </div>
          </div>
        </div>

        <div style="text-align: right; margin-top: 24px">
          <el-button @click="resetForm">重置</el-button>
          <el-button
            type="primary"
            :loading="submitting"
            @click="submitApplication"
          >
            提交申请
          </el-button>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Warning, CircleCheck } from "@element-plus/icons-vue";
import dayjs from "dayjs";
import { routes, applications } from "@/api";
import { useUserStore } from "@/store/user";
import { useFormat } from "@/composables/useFormat";
import { useRole } from "@/composables/useRole";

const userStore = useUserStore();
const { getGradeText, getRouteTypeText } = useFormat();
const { canCreateApplication } = useRole();

const routesList = ref([]);
const selectedRoute = ref(null);
const conflictInfo = ref(null);
const submitting = ref(false);
const applyForm = ref(null);

const form = reactive({
  schoolName: userStore.user?.school || "",
  teacherName: userStore.user?.name || "",
  contactPhone: userStore.user?.phone || "",
  grade: "",
  studentCount: 50,
  teacherCount: 2,
  routeId: "",
  travelDate: null,
  notes: "",
});

const rules = {
  schoolName: [{ required: true, message: "请输入学校名称", trigger: "blur" }],
  teacherName: [
    { required: true, message: "请输入申请人姓名", trigger: "blur" },
  ],
  contactPhone: [
    { required: true, message: "请输入联系电话", trigger: "blur" },
    {
      pattern: /^1[3-9]\d{9}$/,
      message: "请输入正确的手机号码",
      trigger: "blur",
    },
  ],
  grade: [{ required: true, message: "请选择学段", trigger: "change" }],
  studentCount: [
    { required: true, message: "请输入学生人数", trigger: "blur" },
  ],
  routeId: [{ required: true, message: "请选择线路", trigger: "change" }],
  travelDate: [
    { required: true, message: "请选择出行日期", trigger: "change" },
  ],
};

const getTypeText = getRouteTypeText;

const disabledDate = (time) => {
  return time.getTime() < Date.now() - 86400000;
};

const loadRoutes = async () => {
  const res = await routes.getList({ status: "active" });
  routesList.value = res.data;
};

const onRouteChange = async (routeId) => {
  selectedRoute.value = routesList.value.find((r) => r._id === routeId);
  if (form.travelDate) {
    validateCapacity();
  }
};

const validateCapacity = async () => {
  if (!form.routeId || !form.travelDate) {
    conflictInfo.value = null;
    return;
  }
  try {
    const res = await applications.validateCapacity({
      routeId: form.routeId,
      travelDate: dayjs(form.travelDate).format("YYYY-MM-DD"),
      studentCount: form.studentCount,
    });
    conflictInfo.value = res.data;
  } catch (error) {
    console.error("Capacity validation error:", error);
  }
};

const resetForm = () => {
  applyForm.value?.resetFields();
  form.schoolName = userStore.user?.school || "";
  form.teacherName = userStore.user?.name || "";
  form.contactPhone = userStore.user?.phone || "";
  form.studentCount = 50;
  form.teacherCount = 2;
  form.notes = "";
  selectedRoute.value = null;
  conflictInfo.value = null;
};

const submitApplication = async () => {
  if (!applyForm.value) return;
  try {
    await applyForm.value.validate();

    if (conflictInfo.value?.hasConflict) {
      await ElMessageBox.confirm(
        "当前申请存在接待容量冲突，确定仍要提交吗？管理员可能会驳回该申请。",
        "容量冲突提醒",
        {
          type: "warning",
          confirmButtonText: "继续提交",
          cancelButtonText: "返回修改",
        },
      );
    } else {
      await ElMessageBox.confirm("确认提交研学申请吗？", "提示", {
        type: "success",
      });
    }

    submitting.value = true;
    const data = {
      ...form,
      travelDate: dayjs(form.travelDate).format("YYYY-MM-DD"),
    };
    try {
      await applications.create(data);
      ElMessage.success("申请提交成功，请等待管理员审核");
      resetForm();
    } catch (error) {
      if (error.response && error.response.status === 409) {
        const responseData = error.response.data;
        if (responseData.conflictInfo) {
          conflictInfo.value = responseData.conflictInfo;
        }
        ElMessage.warning(responseData.message || "存在接待容量冲突");
      } else {
        throw error;
      }
    }
  } catch (error) {
    if (error !== "cancel") {
      console.error("Submit error:", error);
    }
  } finally {
    submitting.value = false;
  }
};

onMounted(loadRoutes);
</script>
