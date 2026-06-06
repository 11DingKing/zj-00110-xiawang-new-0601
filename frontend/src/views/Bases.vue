<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">基地管理</h2>
      <el-button type="primary" @click="showAddDialog">
        <el-icon><Plus /></el-icon>
        新增基地
      </el-button>
    </div>

    <div class="search-bar">
      <el-input
        v-model="keyword"
        placeholder="搜索基地名称"
        clearable
        style="width: 200px"
      />
      <el-select
        v-model="typeFilter"
        placeholder="基地类型"
        clearable
        style="width: 150px"
      >
        <el-option label="博物馆" value="museum" />
        <el-option label="革命旧址" value="revolutionary_site" />
        <el-option label="考古遗址" value="archaeological_site" />
        <el-option label="文化中心" value="cultural_center" />
      </el-select>
      <el-button type="primary" @click="loadBases">
        <el-icon><Search /></el-icon>
        搜索
      </el-button>
    </div>

    <div class="table-container">
      <el-table :data="basesList" v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="基地名称" width="180" />
        <el-table-column label="类型" width="120">
          <template #default="{ row }">
            <span :class="`base-type-tag base-type-${row.type}`">
              {{ getTypeText(row.type) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="address" label="地址" show-overflow-tooltip />
        <el-table-column label="适合学段" width="180">
          <template #default="{ row }">
            <span
              v-for="grade in row.suitableGrades"
              :key="grade"
              class="grade-tag"
            >
              {{ getGradeText(grade) }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="接待容量" width="150">
          <template #default="{ row }">
            单次: {{ row.maxCapacity }} / 日: {{ row.dailyCapacity }}
          </template>
        </el-table-column>
        <el-table-column label="联系人" width="120" prop="contactName" />
        <el-table-column label="联系电话" width="130" prop="contactPhone" />
        <el-table-column label="状态" width="80">
          <template #default="{ row }">
            <el-tag
              :type="row.status === 'active' ? 'success' : 'info'"
              size="small"
            >
              {{ row.status === "active" ? "启用" : "停用" }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="editBase(row)"
              >编辑</el-button
            >
            <el-button size="small" type="danger" link @click="deleteBase(row)"
              >删除</el-button
            >
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑基地' : '新增基地'"
      width="600px"
    >
      <el-form ref="baseForm" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="基地名称" prop="name">
          <el-input v-model="form.name" />
        </el-form-item>
        <el-form-item label="基地类型" prop="type">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="博物馆" value="museum" />
            <el-option label="革命旧址" value="revolutionary_site" />
            <el-option label="考古遗址" value="archaeological_site" />
            <el-option label="文化中心" value="cultural_center" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="地址" prop="address">
          <el-input v-model="form.address" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="讲解主题">
          <el-select
            v-model="form.themes"
            multiple
            placeholder="选择或输入主题"
            style="width: 100%"
            filterable
            allow-create
          >
            <el-option
              v-for="t in defaultThemes"
              :key="t"
              :label="t"
              :value="t"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="适合学段" prop="suitableGrades">
          <el-checkbox-group v-model="form.suitableGrades">
            <el-checkbox value="primary">小学</el-checkbox>
            <el-checkbox value="junior">初中</el-checkbox>
            <el-checkbox value="senior">高中</el-checkbox>
            <el-checkbox value="university">大学</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="单次接待上限" prop="maxCapacity">
              <el-input-number
                v-model="form.maxCapacity"
                :min="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="每日接待上限" prop="dailyCapacity">
              <el-input-number
                v-model="form.dailyCapacity"
                :min="1"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="联系人" prop="contactName">
              <el-input v-model="form.contactName" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="联系电话" prop="contactPhone">
              <el-input v-model="form.contactPhone" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="saveBase"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Plus, Search } from "@element-plus/icons-vue";
import { bases } from "@/api";
import { useFormat } from "@/composables/useFormat";
import { useRole } from "@/composables/useRole";

const { getBaseTypeText, getGradeText } = useFormat();
const { canManageBases } = useRole();

const loading = ref(false);
const saving = ref(false);
const basesList = ref([]);
const keyword = ref("");
const typeFilter = ref("");
const dialogVisible = ref(false);
const isEdit = ref(false);
const editId = ref(null);
const baseForm = ref(null);

const defaultThemes = [
  "荆楚文化",
  "红色教育",
  "青铜文明",
  "考古发现",
  "传统文化",
  "爱国主义",
];

const form = reactive({
  name: "",
  type: "",
  address: "",
  description: "",
  themes: [],
  suitableGrades: [],
  maxCapacity: 100,
  dailyCapacity: 200,
  contactName: "",
  contactPhone: "",
  status: "active",
});

const rules = {
  name: [{ required: true, message: "请输入基地名称", trigger: "blur" }],
  type: [{ required: true, message: "请选择基地类型", trigger: "change" }],
  address: [{ required: true, message: "请输入地址", trigger: "blur" }],
  suitableGrades: [
    { required: true, message: "请选择适合学段", trigger: "change" },
  ],
  maxCapacity: [
    { required: true, message: "请输入单次接待上限", trigger: "blur" },
  ],
  dailyCapacity: [
    { required: true, message: "请输入每日接待上限", trigger: "blur" },
  ],
};

const getTypeText = getBaseTypeText;

const loadBases = async () => {
  loading.value = true;
  try {
    const res = await bases.getList({
      keyword: keyword.value,
      type: typeFilter.value,
    });
    basesList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const showAddDialog = () => {
  isEdit.value = false;
  editId.value = null;
  Object.assign(form, {
    name: "",
    type: "",
    address: "",
    description: "",
    themes: [],
    suitableGrades: [],
    maxCapacity: 100,
    dailyCapacity: 200,
    contactName: "",
    contactPhone: "",
    status: "active",
  });
  dialogVisible.value = true;
};

const editBase = (row) => {
  isEdit.value = true;
  editId.value = row._id;
  Object.assign(form, row);
  dialogVisible.value = true;
};

const saveBase = async () => {
  if (!baseForm.value) return;
  try {
    await baseForm.value.validate();
    saving.value = true;
    if (isEdit.value) {
      await bases.update(editId.value, form);
      ElMessage.success("更新成功");
    } else {
      await bases.create(form);
      ElMessage.success("创建成功");
    }
    dialogVisible.value = false;
    loadBases();
  } finally {
    saving.value = false;
  }
};

const deleteBase = async (row) => {
  try {
    await ElMessageBox.confirm(`确定删除基地「${row.name}」吗？`, "提示", {
      type: "warning",
    });
    await bases.delete(row._id);
    ElMessage.success("删除成功");
    loadBases();
  } catch {}
};

onMounted(loadBases);
</script>
