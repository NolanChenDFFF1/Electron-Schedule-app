/* eslint-disable @typescript-eslint/no-explicit-any */
// 核心改动 1：在上面的注释中，我们暂时关闭了当前文件的 any 检查，允许零基础阶段快速开发
// 核心改动 2：在下面的引入中，我们手动加上了 ipcRenderer
import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  // 向大堂（Vue前端）暴露读取功能
  readTasks: () => ipcRenderer.invoke('read-tasks'),
  // 向大堂（Vue前端）暴露保存功能
  saveTasks: (tasks: any) => ipcRenderer.invoke('save-tasks', tasks),
  
  // ==========================================
  // ✨ 新增：向 Vue 前端暴露的 AI 智能排班接口
  // ==========================================
  askAi: (userPrompt: string, currentDateStr: string, clientApiKey?: string) => 
    ipcRenderer.invoke('ask-ai', userPrompt, currentDateStr, clientApiKey)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in d.ts)
  window.electron = electronAPI
  // @ts-ignore (define in d.ts)
  window.api = api
}