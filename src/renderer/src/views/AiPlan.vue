<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

// 利用 TS 类型推导，直接从原有的 readTasks 返回值中提取单项任务类型
type LocalTaskItem = Awaited<ReturnType<typeof window.api.readTasks>>[number]

// 1. 核心状态绑定
const userPrompt = ref('')
const clientApiKey = ref('')
const isLoading = ref(false)
const aiTasksPreview = ref<LocalTaskItem[]>([])

// ✨ 新增：用反引号定义好玩、有趣的动态换行 Placeholder
const inputPlaceholder = ref(`请输入你的宏大计划！(写清楚起始日期与持续天数，不然AI会晕菜的！）大模型会帮你精准拆解到每一天。例如：

🚀 “我想从下周一起闭关5天！前3天每天死磕爆肝某个硬核的期末大作业，后2天每天高强度练习2小时战术射击身法，誓要冲上新段位！”

💡 “突发奇想！打算用3天搞个大事情：第一天把积攒半年的乱糟糟桌面彻底整理干净，第二天狂看5集跨进程开发教程，第三天直接奖励自己一顿全肉火锅！”`)

// 2. 初始化：自动从本地读取私钥
onMounted(() => {
  const savedKey = localStorage.getItem('user_zhipu_api_key')
  if (savedKey) {
    clientApiKey.value = savedKey
  }
})

// 3. 保存或更新用户的 API Key
const saveApiKey = (): void => {
  localStorage.setItem('user_zhipu_api_key', clientApiKey.value.trim())
  ElMessage.success('API Key 配置已就地保存')
}

// 4. 调用大模型进行智能排班
const generateAiPlan = async (): Promise<void> => {
  if (!userPrompt.value.trim()) {
    ElMessage.warning('请先输入您的模糊计划或复习需求！')
    return
  }

  isLoading.value = true
  aiTasksPreview.value = []

  try {
    const todayStr = new Date().toISOString().split('T')[0]
    const result = await window.api.askAi(
      userPrompt.value.trim(),
      todayStr,
      clientApiKey.value.trim()
    )

    if (Array.isArray(result)) {
      aiTasksPreview.value = result
      if (result.length === 0) {
        ElMessage.info('AI 没有拆解出有效任务，请试着换种描述。')
      } else {
        ElMessage.success(`AI 成功为您规划了 ${result.length} 天的详细日程！`)
      }
    }
  } catch (error: unknown) {
    const errorMsg = error instanceof Error ? error.message : String(error)
    ElMessage.error(`规划失败: ${errorMsg}`)
  } finally {
    isLoading.value = false
  }
}

// 5. 最终确认：将 AI 生成的计划追加合并写入本地的 tasks.json 硬盘文件
const confirmAndSave = async (): Promise<void> => {
  if (aiTasksPreview.value.length === 0) return

  try {
    // 先读出硬盘里原有的所有任务
    const currentTasks = await window.api.readTasks()
    
    // 🔥 防御地雷 B：确保从本地读取出来的数据必须是个数组，如果不是（比如历史测试留下的空对象），强行重置为空数组
    const safeCurrentTasks = Array.isArray(currentTasks) ? currentTasks : []
    
    // 🔥 防御地雷 A：利用 JSON 序列化进行深度深拷贝，彻底剥离 Vue 3 的 Proxy 响应式外壳！
    // 将其还原为纯净的、Electron 跨进程通信 100% 安全识别的原始 JavaScript 数组
    const rawAiTasks = JSON.parse(JSON.stringify(aiTasksPreview.value))
    
    // 将解耦后的纯净新任务，无缝追加到安全的老任务数组屁股后面
    const updatedTasks = [...safeCurrentTasks, ...rawAiTasks]
    
    // 调用保存接口写回本地硬盘 tasks.json
    const isSuccess = await window.api.saveTasks(updatedTasks)
    
    if (isSuccess) {
      ElMessage.success('智能日程已全线导入您的本地日历中！')
      aiTasksPreview.value = [] // 导入成功后清空预览区
      userPrompt.value = ''     // 清空输入框
    } else {
      ElMessage.error('保存至本地硬盘失败，请检查写入权限。')
    }
  } catch (error: unknown) {
    // 严谨收窄：把具体的报错原因吐到屏幕上，方便我们一眼定位
    const errorMsg = error instanceof Error ? error.message : String(error)
    console.error('合并日程失败详情:', error)
    ElMessage.error(`导入异常: ${errorMsg}`)
  }
}
</script>

<template>
  <div class="ai-plan-page">
    <!-- 顶部：密钥设置专区 -->
    <el-card class="box-card setting-card">
      <template #header>
        <div class="card-header">
          <span>⚙️ 智谱 AI 接口配置（GLM-4-Flash 永久免费）</span>
        </div>
      </template>
      <div class="setting-body">
        <el-input
          v-model="clientApiKey"
          placeholder="留空则默认使用系统自带的体验 Key（分发时建议用户自行填写私钥）"
          show-password
          clearable
          style="flex: 1; margin-right: 15px;"
        />
        <el-button type="primary" @click="saveApiKey">保存配置</el-button>
      </div>
    </el-card>

    <!-- 中部：模糊计划输入框 -->
    <el-card class="box-card chat-card">
      <div class="chat-input-area">
        <!-- ✨ 关键改动：使用 :placeholder 动态绑定 inputPlaceholder -->
        <el-input
          v-model="userPrompt"
          type="textarea"
          :rows="6"
          :placeholder="inputPlaceholder"
        />
        <div class="btn-group">
          <el-button 
            type="success" 
            :loading="isLoading" 
            icon="Cpu" 
            @click="generateAiPlan"
          >
            让 AI 帮我自动排班规划
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 底部：AI 规划结果预览确认区 -->
    <el-card v-if="aiTasksPreview.length > 0 || isLoading" class="box-card result-card">
      <template #header>
        <div class="card-header result-header">
          <span>🤖 AI 排班计划预览（满意后再导入日历）</span>
          <el-button type="warning" size="small" @click="confirmAndSave">确认无误，一键导入本地硬盘</el-button>
        </div>
      </template>

      <el-table :data="aiTasksPreview" border style="width: 100%" v-loading="isLoading">
        <el-table-column prop="dateRange[0]" label="规划日期" width="130" />
        <el-table-column prop="title" label="任务主题" width="180" />
        <el-table-column prop="description" label="AI 细化拆解执行路径" />
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.ai-plan-page {
  max-width: 850px;
  margin: 0 auto;
}
.box-card {
  margin-bottom: 20px;
}
.setting-card {
  background-color: #fafafa;
}
.setting-body {
  display: flex;
  align-items: center;
}
.card-header {
  font-weight: bold;
  font-size: 14px;
  color: #606266;
}
.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.btn-group {
  margin-top: 15px;
  display: flex;
  justify-content: flex-end;
}
</style>