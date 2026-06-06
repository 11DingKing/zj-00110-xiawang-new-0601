<template>
  <div class="login-container">
    <div class="login-card">
      <h1 class="login-title">
        <el-icon :size="32" color="#409eff"><School /></el-icon>
        荆楚研学平台
      </h1>
      <el-form ref="loginForm" :model="form" :rules="rules" label-width="0">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="请输入用户名"
            :prefix-icon="User"
            size="large"
          />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            size="large"
            show-password
            @keyup.enter="handleLogin"
          />
        </el-form-item>
        <el-form-item prop="role">
          <el-radio-group v-model="form.role" style="width: 100%">
            <el-radio-button value="admin" style="width: 33.33%; text-align: center">管理员</el-radio-button>
            <el-radio-button value="teacher" style="width: 33.33%; text-align: center">学校老师</el-radio-button>
            <el-radio-button value="base_operator" style="width: 33.34%; text-align: center">基地运营</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-button
          type="primary"
          size="large"
          style="width: 100%; margin-top: 10px"
          :loading="loading"
          @click="handleLogin"
        >
          登 录
        </el-button>
      </el-form>
      <div style="margin-top: 20px; color: #909399; font-size: 12px; text-align: center">
        <div>测试账号：</div>
        <div>管理员 admin / admin123</div>
        <div>老师 teacher1 / teacher123</div>
        <div>基地 base1 / base123</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, School } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'

const router = useRouter()
const userStore = useUserStore()

const loginForm = ref(null)
const loading = ref(false)

const form = reactive({
  username: 'admin',
  password: 'admin123',
  role: 'admin'
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  role: [{ required: true, message: '请选择角色', trigger: 'change' }]
}

const handleLogin = async () => {
  if (!loginForm.value) return
  try {
    await loginForm.value.validate()
    loading.value = true
    await userStore.login(form.username, form.password)
    ElMessage.success('登录成功')
    router.push('/dashboard')
  } catch (error) {
    console.error('Login error:', error)
  } finally {
    loading.value = false
  }
}
</script>
