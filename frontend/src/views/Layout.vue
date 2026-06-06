<template>
  <div class="layout-container">
    <el-container>
      <el-header class="layout-header">
        <div class="logo">
          <el-icon :size="28"><School /></el-icon>
          <span>荆楚研学平台</span>
        </div>
        <div class="user-info">
          <el-tag :type="roleTagType" effect="dark">{{ roleText }}</el-tag>
          <span>{{ userStore.userName }}</span>
          <el-dropdown @command="handleCommand">
            <span style="cursor: pointer">
              <el-icon><Setting /></el-icon>
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人信息</el-dropdown-item>
                <el-dropdown-item command="logout" divided
                  >退出登录</el-dropdown-item
                >
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>
      <el-container>
        <el-aside
          width="220px"
          style="background: #fff; border-right: 1px solid #e4e7ed"
        >
          <el-menu
            :default-active="activeMenu"
            router
            background-color="#ffffff"
            text-color="#303133"
            active-text-color="#409eff"
          >
            <template v-if="isAdmin">
              <el-menu-item index="/dashboard">
                <el-icon><DataAnalysis /></el-icon>
                <span>数据概览</span>
              </el-menu-item>
              <el-menu-item index="/bases">
                <el-icon><OfficeBuilding /></el-icon>
                <span>基地管理</span>
              </el-menu-item>
              <el-menu-item index="/routes">
                <el-icon><Connection /></el-icon>
                <span>线路管理</span>
              </el-menu-item>
              <el-menu-item index="/applications">
                <el-icon><Document /></el-icon>
                <span>申请审核</span>
              </el-menu-item>
              <el-menu-item index="/itineraries">
                <el-icon><List /></el-icon>
                <span>行程管理</span>
              </el-menu-item>
              <el-menu-item index="/reviews">
                <el-icon><ChatDotRound /></el-icon>
                <span>评价管理</span>
              </el-menu-item>
              <el-menu-item index="/ranking">
                <el-icon><Trophy /></el-icon>
                <span>排行榜</span>
              </el-menu-item>
            </template>
            <template v-else-if="isTeacher">
              <el-menu-item index="/dashboard">
                <el-icon><DataAnalysis /></el-icon>
                <span>我的首页</span>
              </el-menu-item>
              <el-menu-item index="/apply">
                <el-icon><EditPen /></el-icon>
                <span>发起申请</span>
              </el-menu-item>
              <el-menu-item index="/my-applications">
                <el-icon><Document /></el-icon>
                <span>我的申请</span>
              </el-menu-item>
              <el-menu-item index="/itineraries">
                <el-icon><List /></el-icon>
                <span>我的行程</span>
              </el-menu-item>
              <el-menu-item index="/my-reviews">
                <el-icon><ChatDotRound /></el-icon>
                <span>研学评价</span>
              </el-menu-item>
              <el-menu-item index="/ranking">
                <el-icon><Trophy /></el-icon>
                <span>热门线路</span>
              </el-menu-item>
            </template>
            <template v-else-if="isBaseOperator">
              <el-menu-item index="/base-management">
                <el-icon><OfficeBuilding /></el-icon>
                <span>基地接待</span>
              </el-menu-item>
              <el-menu-item index="/itineraries">
                <el-icon><List /></el-icon>
                <span>接待行程</span>
              </el-menu-item>
              <el-menu-item index="/reviews">
                <el-icon><ChatDotRound /></el-icon>
                <span>评价查看</span>
              </el-menu-item>
              <el-menu-item index="/ranking">
                <el-icon><Trophy /></el-icon>
                <span>口碑排行</span>
              </el-menu-item>
            </template>
            <template v-else-if="isStudent">
              <el-menu-item index="/student-essays">
                <el-icon><EditPen /></el-icon>
                <span>研学心得</span>
              </el-menu-item>
              <el-menu-item index="/ranking">
                <el-icon><Trophy /></el-icon>
                <span>热门线路</span>
              </el-menu-item>
            </template>
          </el-menu>
        </el-aside>
        <el-main class="layout-main">
          <router-view v-slot="{ Component }">
            <transition name="fade" mode="out-in">
              <component :is="Component" />
            </transition>
          </router-view>
        </el-main>
      </el-container>
    </el-container>

    <el-dialog v-model="profileVisible" title="个人信息" width="400px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="用户名">{{
          userStore.user?.username
        }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{
          userStore.user?.name
        }}</el-descriptions-item>
        <el-descriptions-item label="角色">
          <el-tag :type="roleTagType">{{ roleText }}</el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="学校" v-if="isTeacher || isStudent">
          {{ userStore.user?.school }}
        </el-descriptions-item>
        <el-descriptions-item label="班级" v-if="isStudent">
          {{ userStore.user?.className || "未填写" }}
        </el-descriptions-item>
        <el-descriptions-item label="学号" v-if="isStudent">
          {{ userStore.user?.studentNo || "未填写" }}
        </el-descriptions-item>
        <el-descriptions-item label="联系电话">{{
          userStore.user?.phone || "未填写"
        }}</el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessageBox, ElMessage } from "element-plus";
import {
  School,
  Setting,
  ArrowDown,
  DataAnalysis,
  OfficeBuilding,
  Connection,
  Document,
  List,
  ChatDotRound,
  Trophy,
  EditPen,
} from "@element-plus/icons-vue";
import { useUserStore } from "@/store/user";
import { useRole } from "@/composables/useRole";

const route = useRoute();
const router = useRouter();
const userStore = useUserStore();
const {
  isAdmin,
  isTeacher,
  isBaseOperator,
  isStudent,
  roleText,
  roleTagType,
  getRoleName,
} = useRole();

const activeMenu = computed(() => route.path);
const profileVisible = ref(false);

const handleCommand = (command) => {
  if (command === "profile") {
    profileVisible.value = true;
  } else if (command === "logout") {
    ElMessageBox.confirm("确定要退出登录吗？", "提示", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      type: "warning",
    })
      .then(() => {
        userStore.logout();
        ElMessage.success("已退出登录");
        router.push("/login");
      })
      .catch(() => {});
  }
};
</script>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
