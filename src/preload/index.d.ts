import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  // 1. 定义一个正规的任务类型接口（用来彻底消灭 any）
  interface TaskItem {
    id: string         // 任务的唯一标识
    title: string      // 任务名称
    description: string // 任务详情
    dateRange: string[] // 有效时间段，例如 ['2026-05-20', '2026-05-22']
  }

  interface Window {
    electron: ElectronAPI
    api: {
      // 2. 明确告诉系统，读取出来的是一个任务数组
      readTasks: () => Promise<TaskItem[]>
      // 3. 明确告诉系统，保存时接收的也是一个任务数组
      saveTasks: (tasks: TaskItem[]) => Promise<boolean>
      
      // ✨ 4. 新增：AI 智能排班接口的强类型声明
      // 输入模糊计划、当前日期字符串、可选的用户私钥，返回的是经 AI 拆解好的标准任务数组
      askAi: (userPrompt: string, currentDateStr: string, clientApiKey?: string) => Promise<TaskItem[]>
    }
  }
}