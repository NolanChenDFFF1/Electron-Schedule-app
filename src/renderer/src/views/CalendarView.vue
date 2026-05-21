<template>
  <div class="calendar-container">
    <!-- 大日历主视图 -->
    <el-card class="calendar-card">
      <el-calendar v-model="currentDate">
        <!-- 核心：利用插槽自定义每个 Excel 单元格格子的内容 -->
        <template #date-cell="{ data }">
          <div class="cell-wrapper" @click="handleDayClick(data.day)">
            <!-- 日期数字（如 1, 2, 3） -->
            <span class="day-number" :class="{ 'is-today': data.isCurrent }">
              {{ data.day.split('-').slice(-1)[0] }}
            </span>
            
            <!-- 计划任务预览区（垂直排列的多行小标签） -->
            <div class="task-previews">
              <div
                v-for="task in getTasksForDay(data.day)"
                :key="task.id"
                class="task-preview-item"
                @click.stop="handleTaskDetail(task)"
              >
                📌 {{ task.title }}
              </div>
            </div>
          </div>
        </template>
      </el-calendar>
    </el-card>

    <!-- 次级详情页面：点击天数或计划时弹出的详细卡片 -->
    <el-dialog
      v-model="dialogVisible"
      :title="'📅 ' + selectedDay + ' 的详细计划明细'"
      width="50%"
      destroy-on-close
    >
      <div v-if="dayTasks.length === 0" class="empty-detail">
        <el-empty description="这一天悄悄过去，没有安排任何任务~" />
      </div>
      <div v-else class="detail-list">
        <el-card 
          v-for="task in dayTasks" 
          :key="task.id" 
          class="detail-item-card" 
          shadow="hover"
        >
          <template #header>
            <div class="detail-header">
              <span class="detail-title">{{ task.title }}</span>
              <el-tag type="success" size="small">
                期限: {{ task.dateRange[0] }} 至 {{ task.dateRange[1] }}
              </el-tag>
            </div>
          </template>
          <p class="detail-desc">{{ task.description || '暂无详细描述...' }}</p>
        </el-card>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

// 1. 本地声明严格的任务接口，消灭 any 和 undefined 报错
interface TaskItem {
  id: string
  title: string
  description: string
  dateRange: string[]
}

const currentDate = ref<Date>(new Date())
const taskList = ref<TaskItem[]>([])

// 弹窗控制变量
const dialogVisible = ref<boolean>(false)
const selectedDay = ref<string>('')
const dayTasks = ref<TaskItem[]>([])

// 2. 页面加载时：从硬盘读取数据同步到日历
onMounted(async (): Promise<void> => {
  try {
    const localTasks = await window.api.readTasks()
    taskList.value = (localTasks as TaskItem[]) || []
  } catch (error) {
    console.error('日历加载本地数据失败:', error)
  }
})

// 3. 计算核心：判定某一天属于哪些任务的有效时间段内（包含边界）
const getTasksForDay = (dayStr: string): TaskItem[] => {
  return taskList.value.filter((task: TaskItem): boolean => {
    if (!task.dateRange || task.dateRange.length < 2) return false
    const start = task.dateRange[0]
    const end = task.dateRange[1]
    // 字符串直接比对大小（适用于 YYYY-MM-DD 格式，高效稳定）
    return dayStr >= start && dayStr <= end
  })
}

// 4. 点击日期格子的处理逻辑：收集这一天的所有任务并打开次级弹窗
const handleDayClick = (dayStr: string): void => {
  selectedDay.value = dayStr
  dayTasks.value = getTasksForDay(dayStr)
  dialogVisible.value = true
}

// 5. 点击单个任务预览的处理逻辑：精准展示单条详情并阻止冒泡
const handleTaskDetail = (task: TaskItem): void => {
  selectedDay.value = task.dateRange[0] // 默认以开始时间作为弹窗背景日期
  dayTasks.value = [task]
  dialogVisible.value = true
}
</script>

<style scoped>
.calendar-container {
  padding: 10px;
  height: calc(100vh - 120px);
}
.calendar-card {
  height: 100%;
}
/* 深度修改 Element Plus 内部样式，使其更像 Excel 格子布局 */
:deep(.el-calendar-table .el-calendar-day) {
  padding: 4px;
  height: 95px; /* 固定格子高度，防止任务过多撑变形 */
  overflow: hidden;
}
.cell-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
}
.day-number {
  font-weight: bold;
  font-size: 14px;
  color: #606266;
  margin-bottom: 4px;
}
.is-today {
  color: #409eff;
}
/* 任务预览小标签样式 */
.task-previews {
  flex: 1;
  overflow-y: auto; /* 任务太多时格子内部可滚动 */
}
.task-preview-item {
  font-size: 11px;
  background-color: #ecf5ff;
  color: #409eff;
  padding: 2px 4px;
  margin-bottom: 2px;
  border-radius: 3px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border-left: 3px solid #409eff;
}
.task-preview-item:hover {
  background-color: #d9ecff;
}
/* 次级弹窗样式 */
.detail-list {
  max-height: 450px;
  overflow-y: auto;
}
.detail-item-card {
  margin-bottom: 15px;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.detail-title {
  font-weight: bold;
  font-size: 16px;
  color: #303133;
}
.detail-desc {
  font-size: 14px;
  color: #606266;
  line-height: 1.6;
  white-space: pre-wrap; /* 保持换行格式 */
}
.empty-detail {
  padding: 30px 0;
}
</style>