<template>
  <div class="task-manager">
    <el-row :gutter="20">
      <!-- 左侧：任务创建表单 -->
      <el-col :span="8">
        <el-card class="form-card" header="📝 新建计划任务">
          <el-form :model="taskForm" label-position="top">
            <el-form-item label="任务名称">
              <el-input v-model="taskForm.title" placeholder="请输入任务名称..." />
            </el-form-item>
            
            <el-form-item label="有效时间段">
              <el-date-picker
                v-model="taskForm.dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                style="width: 100%"
              />
            </el-form-item>

            <el-form-item label="任务详情">
              <el-input
                v-model="taskForm.description"
                type="textarea"
                :rows="4"
                placeholder="请输入详细的计划内容..."
              />
            </el-form-item>

            <el-button type="primary" style="width: 100%" @click="handleSaveTask">
              保存任务到本地
            </el-button>
          </el-form>
        </el-card>
      </el-col>

      <!-- 右侧：任务列表展示与管理 -->
      <el-col :span="16">
        <el-card header="📋 当前任务列表">
          <el-table :data="taskList" border style="width: 100%" empty-text="暂无计划任务，快去左侧创建一个吧！">
            <el-table-column prop="title" label="任务名称" width="180" />
            <el-table-column label="有效时间" width="240">
              <template #default="scope">
                <el-tag size="small" type="info">
                  {{ scope.row.dateRange[0] }} 至 {{ scope.row.dateRange[1] }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="description" label="详情简述" show-overflow-tooltip />
            <el-table-column label="操作" width="100" fixed="right" align="center">
              <template #default="scope">
                <el-button type="danger" size="small" @click="handleDeleteTask(scope.$index)">
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'

// 1. 在本地明确声明任务的结构，彻底消灭 'TaskItem' is not defined 报错
interface TaskItem {
  id: string
  title: string
  description: string
  dateRange: string[]
}

interface FormState {
  title: string
  description: string
  dateRange: string[] | null
}

const taskForm = ref<FormState>({
  title: '',
  description: '',
  dateRange: null
})

// 使用本地定义的 TaskItem 数组
const taskList = ref<TaskItem[]>([])

// 2. 为生命周期钩子函数明确指定返回类型 : Promise<void>
onMounted(async (): Promise<void> => {
  try {
    const localTasks = await window.api.readTasks()
    // 强制转换为 TaskItem 数组类型，确保上下安全一致
    taskList.value = (localTasks as TaskItem[]) || []
  } catch (error) {
    console.error('加载本地任务失败:', error)
  }
})

// 3. 为保存函数明确指定返回类型 : Promise<void>
const handleSaveTask = async (): Promise<void> => {
  if (!taskForm.value.title || !taskForm.value.dateRange || taskForm.value.dateRange.length === 0) {
    ElMessage.warning('请填写完整的任务名称和有效时间段！')
    return
  }

  const newTask: TaskItem = {
    id: Date.now().toString(),
    title: taskForm.value.title,
    description: taskForm.value.description,
    dateRange: [...taskForm.value.dateRange]
  }

  taskList.value.push(newTask)

  const success = await window.api.saveTasks(JSON.parse(JSON.stringify(taskList.value)))
  
  if (success) {
    ElMessage.success('任务已成功保存到本地！')
    taskForm.value.title = ''
    taskForm.value.description = ''
    taskForm.value.dateRange = null
  } else {
    ElMessage.error('硬盘写入失败，请检查配置！')
  }
}

// 4. 为删除函数明确指定返回类型 : Promise<void>
const handleDeleteTask = async (index: number): Promise<void> => {
  taskList.value.splice(index, 1)
  const success = await window.api.saveTasks(JSON.parse(JSON.stringify(taskList.value)))
  if (success) {
    ElMessage.success('任务删除成功，本地数据已同步！')
  }
}
</script>

<style scoped>
.task-manager {
  padding: 10px;
}
.form-card {
  background-color: #ffffff;
}
</style>