<template>
  <div class="app-container">
    <!-- 顶部导航菜单 -->
    <el-menu default-active="/" mode="horizontal" router>
      <el-menu-item index="/">日历视图</el-menu-item>
      <el-menu-item index="/task">任务管理</el-menu-item>
      <!-- ✨ 新增：AI 智能规划导航项 -->
      <el-menu-item index="/ai">AI 智能规划</el-menu-item>
    </el-menu>

    <!-- 页面实际内容显示区域 -->
    <div class="main-content">
      <router-view></router-view>
    </div>
  </div>
</template>

<style>
/* 去除浏览器默认边距，设置背景色 */
body {
  margin: 0;
  padding: 0;
  background-color: #f5f7fa;
}
.app-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
}
.main-content {
  padding: 20px;
  flex: 1;
  overflow-y: auto;
}
</style>