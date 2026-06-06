<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">线路管理</h2>
      <el-button type="primary" @click="showAddDialog" v-if="isAdmin">
        <el-icon><Plus /></el-icon>
        新增线路
      </el-button>
    </div>

    <div class="search-bar">
      <el-input
        v-model="keyword"
        placeholder="搜索线路名称"
        clearable
        style="width: 200px"
      />
      <el-select
        v-model="typeFilter"
        placeholder="线路类型"
        clearable
        style="width: 150px"
      >
        <el-option label="文化研学" value="cultural" />
        <el-option label="红色教育" value="red" />
        <el-option label="综合研学" value="comprehensive" />
      </el-select>
      <el-button type="primary" @click="loadRoutes">
        <el-icon><Search /></el-icon>
        搜索
      </el-button>
    </div>

    <el-row :gutter="20">
      <el-col :span="8" v-for="route in routesList" :key="route._id">
        <div class="route-card">
          <div class="route-card-header">{{ route.name }}</div>
          <div class="route-card-body">
            <span :class="`route-type ${route.type}`">
              {{ getTypeText(route.type) }}
            </span>
            <p style="color: #606266; margin: 8px 0; min-height: 40px">
              {{ route.description }}
            </p>
            <div style="margin-bottom: 8px">
              <span
                class="grade-tag"
                v-for="g in route.suitableGrades"
                :key="g"
                >{{ getGradeText(g) }}</span
              >
            </div>
            <div style="color: #909399; font-size: 12px; margin-bottom: 8px">
              <el-icon><Timer /></el-icon> 总时长:
              {{ Math.floor(route.totalDuration / 60) }}小时{{
                route.totalDuration % 60
              }}分钟
            </div>
            <div style="color: #909399; font-size: 12px; margin-bottom: 8px">
              <el-icon><Location /></el-icon>
              {{ route.points?.length || 0 }} 个研学点
            </div>
            <div style="color: #909399; font-size: 12px">
              <el-icon><User /></el-icon> 报名次数:
              {{ route.applicationCount || 0 }}
            </div>
            <div class="card-actions">
              <el-button size="small" @click="viewRoute(route)">
                <el-icon><View /></el-icon>
                详情
              </el-button>
              <el-button
                size="small"
                type="primary"
                @click="editRoute(route)"
                v-if="isAdmin"
              >
                <el-icon><Edit /></el-icon>
                编辑
              </el-button>
              <el-button
                size="small"
                type="danger"
                @click="deleteRoute(route)"
                v-if="isAdmin"
              >
                <el-icon><Delete /></el-icon>
                删除
              </el-button>
            </div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑线路' : '新增线路'"
      width="800px"
    >
      <el-form ref="routeForm" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="线路名称" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="线路类型" prop="type">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="文化研学" value="cultural" />
            <el-option label="红色教育" value="red" />
            <el-option label="综合研学" value="comprehensive" />
          </el-select>
        </el-form-item>
        <el-form-item label="线路描述">
          <el-input v-model="form.description" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="适合学段" prop="suitableGrades">
          <el-checkbox-group v-model="form.suitableGrades">
            <el-checkbox value="primary">小学</el-checkbox>
            <el-checkbox value="junior">初中</el-checkbox>
            <el-checkbox value="senior">高中</el-checkbox>
            <el-checkbox value="university">大学</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="研学点">
          <div style="width: 100%">
            <div
              v-for="(point, index) in form.points"
              :key="index"
              style="
                border: 1px solid #ebeef5;
                border-radius: 4px;
                padding: 16px;
                margin-bottom: 12px;
                position: relative;
              "
            >
              <el-button
                type="danger"
                link
                size="small"
                style="position: absolute; right: 12px; top: 12px"
                @click="removePoint(index)"
              >
                <el-icon><Delete /></el-icon>
              </el-button>
              <el-row :gutter="12">
                <el-col :span="6">
                  <el-form-item
                    :label="`站点${index + 1}`"
                    label-width="60px"
                    :prop="`points.${index}.baseId`"
                    :rules="{
                      required: true,
                      message: '请选择基地',
                      trigger: 'change',
                    }"
                  >
                    <el-select
                      v-model="point.baseId"
                      placeholder="选择基地"
                      style="width: 100%"
                    >
                      <el-option
                        v-for="base in basesList"
                        :key="base._id"
                        :label="base.name"
                        :value="base._id"
                      />
                    </el-select>
                  </el-form-item>
                </el-col>
                <el-col :span="6">
                  <el-form-item
                    label="主题"
                    label-width="40px"
                    :prop="`points.${index}.theme`"
                    :rules="{
                      required: true,
                      message: '请输入主题',
                      trigger: 'blur',
                    }"
                  >
                    <el-input v-model="point.theme" placeholder="讲解主题" />
                  </el-form-item>
                </el-col>
                <el-col :span="4">
                  <el-form-item
                    label="时长"
                    label-width="40px"
                    :prop="`points.${index}.duration`"
                    :rules="{
                      required: true,
                      message: '请输入时长',
                      trigger: 'blur',
                    }"
                  >
                    <el-input-number
                      v-model="point.duration"
                      :min="30"
                      :step="15"
                      style="width: 100%"
                    />
                    <span style="font-size: 12px; color: #909399">分钟</span>
                  </el-form-item>
                </el-col>
                <el-col :span="4">
                  <el-form-item
                    label="上限"
                    label-width="40px"
                    :prop="`points.${index}.maxCapacity`"
                    :rules="{
                      required: true,
                      message: '请输入上限',
                      trigger: 'blur',
                    }"
                  >
                    <el-input-number
                      v-model="point.maxCapacity"
                      :min="1"
                      style="width: 100%"
                    />
                  </el-form-item>
                </el-col>
                <el-col :span="4">
                  <el-form-item
                    label="排序"
                    label-width="40px"
                    :prop="`points.${index}.order`"
                    :rules="{
                      required: true,
                      message: '请输入排序',
                      trigger: 'blur',
                    }"
                  >
                    <el-input-number
                      v-model="point.order"
                      :min="1"
                      style="width: 100%"
                    />
                  </el-form-item>
                </el-col>
              </el-row>
            </div>
            <el-button
              type="primary"
              plain
              style="width: 100%"
              @click="addPoint"
            >
              <el-icon><Plus /></el-icon>
              添加研学点
            </el-button>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveRoute"
          >保存</el-button
        >
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="线路详情" width="700px">
      <div v-if="currentRoute">
        <h3 style="margin-bottom: 16px">{{ currentRoute.name }}</h3>
        <el-descriptions :column="2" border style="margin-bottom: 20px">
          <el-descriptions-item label="线路类型">
            <span :class="`route-type ${currentRoute.type}`">{{
              getTypeText(currentRoute.type)
            }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="报名次数">{{
            currentRoute.applicationCount || 0
          }}</el-descriptions-item>
          <el-descriptions-item label="适合学段">
            <span
              v-for="g in currentRoute.suitableGrades"
              :key="g"
              class="grade-tag"
              >{{ getGradeText(g) }}</span
            >
          </el-descriptions-item>
          <el-descriptions-item label="总时长">
            {{ Math.floor(currentRoute.totalDuration / 60) }}小时{{
              currentRoute.totalDuration % 60
            }}分钟
          </el-descriptions-item>
        </el-descriptions>
        <h4 style="margin-bottom: 12px">行程安排</h4>
        <div class="itinerary-timeline">
          <div
            v-for="(point, index) in currentRoute.points"
            :key="index"
            class="timeline-item pending"
          >
            <div style="font-weight: bold; margin-bottom: 4px">
              第{{ index + 1 }}站: {{ point.baseId?.name || "未知基地" }}
            </div>
            <div style="color: #606266; margin-bottom: 4px">
              <el-icon><Collection /></el-icon> 主题: {{ point.theme }}
            </div>
            <div style="color: #909399; font-size: 13px">
              <el-icon><Timer /></el-icon> 停留{{ point.duration }}分钟 |
              <el-icon><User /></el-icon> 单次上限{{ point.maxCapacity }}人
            </div>
            <div
              style="color: #909399; font-size: 12px; margin-top: 4px"
              v-if="point.notes"
            >
              <el-icon><InfoFilled /></el-icon> {{ point.notes }}
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import {
  Plus,
  Search,
  Timer,
  Location,
  User,
  View,
  Edit,
  Delete,
  Collection,
  InfoFilled,
} from "@element-plus/icons-vue";
import { routes, bases } from "@/api";
import { useUserStore } from "@/store/user";
import { useRole } from "@/composables/useRole";

const userStore = useUserStore();
const { isAdmin } = useRole();
const loading = ref(false);
const saving = ref(false);
const routesList = ref([]);
const basesList = ref([]);
const keyword = ref("");
const typeFilter = ref("");
const dialogVisible = ref(false);
const detailVisible = ref(false);
const isEdit = ref(false);
const editId = ref(null);
const routeForm = ref(null);
const currentRoute = ref(null);

const form = reactive({
  name: "",
  type: "",
  description: "",
  suitableGrades: [],
  points: [],
  status: "active",
});

const rules = {
  name: [{ required: true, message: "请输入线路名称", trigger: "blur" }],
  type: [{ required: true, message: "请选择线路类型", trigger: "change" }],
  suitableGrades: [
    { required: true, message: "请选择适合学段", trigger: "change" },
  ],
};

const getTypeText = (type) => {
  const map = {
    cultural: "文化研学",
    red: "红色教育",
    comprehensive: "综合研学",
  };
  return map[type] || type;
};

const getGradeText = (grade) => {
  const map = {
    primary: "小学",
    junior: "初中",
    senior: "高中",
    university: "大学",
  };
  return map[grade] || grade;
};

const loadRoutes = async () => {
  loading.value = true;
  try {
    const res = await routes.getList({
      keyword: keyword.value,
      type: typeFilter.value,
    });
    routesList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const loadBases = async () => {
  const res = await bases.getList({ status: "active" });
  basesList.value = res.data;
};

const showAddDialog = () => {
  isEdit.value = false;
  editId.value = null;
  Object.assign(form, {
    name: "",
    type: "",
    description: "",
    suitableGrades: [],
    points: [],
    status: "active",
  });
  dialogVisible.value = true;
};

const editRoute = (row) => {
  isEdit.value = true;
  editId.value = row._id;
  Object.assign(form, {
    name: row.name,
    type: row.type,
    description: row.description,
    suitableGrades: [...row.suitableGrades],
    points: row.points.map((p) => ({
      baseId: p.baseId._id || p.baseId,
      theme: p.theme,
      duration: p.duration,
      maxCapacity: p.maxCapacity,
      suitableGrades: [...(p.suitableGrades || [])],
      order: p.order,
      notes: p.notes || "",
    })),
    status: row.status,
  });
  dialogVisible.value = true;
};

const viewRoute = (row) => {
  currentRoute.value = row;
  detailVisible.value = true;
};

const addPoint = () => {
  form.points.push({
    baseId: "",
    theme: "",
    duration: 60,
    maxCapacity: 100,
    suitableGrades: [],
    order: form.points.length + 1,
    notes: "",
  });
};

const removePoint = (index) => {
  form.points.splice(index, 1);
};

const saveRoute = async () => {
  if (!routeForm.value) return;
  try {
    await routeForm.value.validate();
    if (form.points.length === 0) {
      ElMessage.warning("请至少添加一个研学点");
      return;
    }
    saving.value = true;
    form.points.sort((a, b) => a.order - b.order);
    if (isEdit.value) {
      await routes.update(editId.value, form);
      ElMessage.success("更新成功");
    } else {
      await routes.create(form);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    loadRoutes();
  } finally {
    saving.value = false;
  }
};

const deleteRoute = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除线路「${row.name}」吗？`, "提示", {
      type: "warning",
    });
    await routes.remove(row._id);
    ElMessage.success("删除成功");
    loadRoutes();
  } catch {}
};

onMounted(() => {
  loadRoutes();
  loadBases();
});
</script>
