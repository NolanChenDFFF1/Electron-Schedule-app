import { createRouter, createWebHashHistory } from 'vue-router'
import CalendarView from '../views/CalendarView.vue'
import TaskView from '../views/TaskView.vue'
// ✨ 新增：引入 AI 智能规划组件
import AiPlan from '../views/AiPlan.vue'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', component: CalendarView }, // 默认首页
    { path: '/task', component: TaskView },  // 任务页
    { path: '/ai', component: AiPlan }       // ✨ 新增：AI 智能规划页
  ]
})

export default router