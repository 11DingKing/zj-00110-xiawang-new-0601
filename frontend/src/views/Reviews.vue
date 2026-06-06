<template>
  <div>
    <div class="page-header">
      <h2 class="page-title">
        <template v-if="!isTeacher">评价管理</template>
        <template v-else>评价查看</template>
      </h2>
    </div>

    <div class="table-container">
      <el-table :data="reviewsList" v-loading="loading" style="width: 100%">
        <el-table-column
          prop="schoolName"
          label="学校"
          width="180"
          v-if="!isTeacher"
        />
        <el-table-column prop="routeName" label="线路" width="160" />
        <el-table-column label="综合评分" width="120">
          <template #default="{ row }">
            <el-rate
              v-model="row.overallRating"
              disabled
              show-score
              text-color="#ff9900"
            />
          </template>
        </el-table-column>
        <el-table-column label="心得数量" width="100">
          <template #default="{ row }">{{
            row.studentEssays?.length || 0
          }}</template>
        </el-table-column>
        <el-table-column label="评价数量" width="100">
          <template #default="{ row }">{{
            row.teacherReviews?.length || 0
          }}</template>
        </el-table-column>
        <el-table-column label="提交时间" width="160">
          <template #default="{ row }">{{
            formatDateTime(row.createdAt)
          }}</template>
        </el-table-column>
        <el-table-column label="操作" width="100" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="viewDetail(row)"
              >详情</el-button
            >
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-dialog v-model="detailVisible" title="评价详情" width="700px">
      <div v-if="currentReview">
        <el-descriptions :column="2" border style="margin-bottom: 20px">
          <el-descriptions-item label="学校">{{
            currentReview.schoolName
          }}</el-descriptions-item>
          <el-descriptions-item label="线路">{{
            currentReview.routeName
          }}</el-descriptions-item>
          <el-descriptions-item label="综合评分">
            <el-rate
              v-model="currentReview.overallRating"
              disabled
              show-score
              text-color="#ff9900"
            />
          </el-descriptions-item>
          <el-descriptions-item label="提交时间">{{
            formatDateTime(currentReview.createdAt)
          }}</el-descriptions-item>
        </el-descriptions>

        <div
          v-if="currentReview.studentEssays?.length > 0"
          style="margin-bottom: 20px"
        >
          <h4 style="margin-bottom: 12px">
            <el-icon><EditPen /></el-icon>
            学生研学心得 ({{ currentReview.studentEssays.length }}篇)
          </h4>
          <div
            v-for="(essay, index) in currentReview.studentEssays"
            :key="index"
            style="
              background: #f5f7fa;
              padding: 16px;
              border-radius: 8px;
              margin-bottom: 12px;
            "
          >
            <div style="font-weight: bold; margin-bottom: 8px; color: #409eff">
              {{ essay.studentName }}
            </div>
            <p style="color: #606266; line-height: 1.6; white-space: pre-wrap">
              {{ essay.content }}
            </p>
            <div
              style="
                text-align: right;
                color: #909399;
                font-size: 12px;
                margin-top: 8px;
              "
            >
              {{ formatDateTime(essay.createdAt) }}
            </div>
          </div>
        </div>

        <div v-if="currentReview.teacherReviews?.length > 0">
          <h4 style="margin-bottom: 12px">
            <el-icon><Star /></el-icon>
            老师评价 ({{ currentReview.teacherReviews.length }}条)
          </h4>
          <div
            v-for="(review, index) in currentReview.teacherReviews"
            :key="index"
            style="
              background: #f5f7fa;
              padding: 16px;
              border-radius: 8px;
              margin-bottom: 12px;
            "
          >
            <div
              style="
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
              "
            >
              <div style="font-weight: bold; color: #409eff">
                {{ review.baseName }}
              </div>
              <el-rate v-model="review.rating" disabled size="small" />
            </div>
            <div
              style="
                display: flex;
                gap: 24px;
                margin-bottom: 8px;
                font-size: 13px;
                color: #606266;
              "
            >
              <span
                >讲解质量:
                <el-rate
                  v-model="review.guideQuality"
                  disabled
                  size="small"
                  show-score
              /></span>
              <span
                >内容质量:
                <el-rate
                  v-model="review.contentQuality"
                  disabled
                  size="small"
                  show-score
              /></span>
            </div>
            <p v-if="review.comment" style="color: #606266; line-height: 1.6">
              {{ review.comment }}
            </p>
            <div
              style="
                text-align: right;
                color: #909399;
                font-size: 12px;
                margin-top: 8px;
              "
            >
              {{ formatDateTime(review.createdAt) }}
            </div>
          </div>
        </div>

        <div
          v-if="
            !currentReview.studentEssays?.length &&
            !currentReview.teacherReviews?.length
          "
          class="empty-state"
        >
          <el-icon><Document /></el-icon>
          <p>暂无评价内容</p>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from "vue";
import { EditPen, Star, Document } from "@element-plus/icons-vue";
import { reviews } from "@/api";
import { useUserStore } from "@/store/user";
import { useRole } from "@/composables/useRole";
import { useFormat } from "@/composables/useFormat";

const userStore = useUserStore();
const { isTeacher } = useRole();
const { formatDateTime } = useFormat();

const loading = ref(false);
const reviewsList = ref([]);
const detailVisible = ref(false);
const currentReview = ref(null);

const loadReviews = async () => {
  loading.value = true;
  try {
    const res = await reviews.getList();
    reviewsList.value = res.data;
  } finally {
    loading.value = false;
  }
};

const viewDetail = async (row) => {
  const res = await reviews.getById(row._id);
  currentReview.value = res.data;
  detailVisible.value = true;
};

onMounted(loadReviews);
</script>
