import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
// 核心改动 1：使用项目标准的按需引入方式，引入文件读写工具
import { writeFileSync, readFileSync, existsSync } from 'fs'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import icon from '../../resources/icon.png?asset'

// ✨ 新增：强类型定义，彻底消灭 any，严格对齐智谱 AI 的返回结构
interface ZhipuResponse {
  choices?: Array<{
    message?: {
      content?: string
    }
  }>
  error?: {
    message?: string
  }
}

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  // 核心改动 2：在这里架设我们的本地存储双向通道
  // 确定我们要把数据保存在哪里（系统分配给应用的安全路径，名为 tasks.json）
  const dataPath = join(app.getPath('userData'), 'tasks.json')

  // 监听前端的读取请求
  ipcMain.handle('read-tasks', () => {
    try {
      if (existsSync(dataPath)) {
        const data = readFileSync(dataPath, 'utf-8')
        return JSON.parse(data)
      }
    } catch (error) {
      console.error('读取任务失败', error)
    }
    return [] // 如果没有文件或报错，返回空列表
  })

  // 监听前端的保存请求
  ipcMain.handle('save-tasks', (_, tasks) => {
    try {
      writeFileSync(dataPath, JSON.stringify(tasks, null, 2))
      return true
    } catch (error) {
      console.error('保存任务失败', error)
      return false
    }
  })

  // ==========================================
  // ✨ 新增：AI 智能排班联网通道（纯净强类型版）
  // ==========================================
  const DEFAULT_API_KEY = '' // 这是一个公开的测试密钥，正式使用请替换为你自己的密钥
  const ZHIPU_API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions'

  ipcMain.handle('ask-ai', async (_event, userPrompt: string, currentDateStr: string, clientApiKey?: string) => {
    const finalApiKey = clientApiKey && clientApiKey.trim() !== '' ? clientApiKey.trim() : DEFAULT_API_KEY

    // 🔥 终极重构：加入 Few-Shot 示例模板，用正反面教材驯服轻量级模型，既快又准
    const systemPrompt = `你是一个绝对服从的日程规划机器。
    当前时间基准是：${currentDateStr}。
    
    【核心任务】：
    将用户涉及多天的模糊计划彻底拆散，按天数生成对应的 JSON 对象数组。有几天计划，就生成几个对象。
    
    【🔥 核心红线：单天数据严格隔离】：
    严禁在一个对象的 description 中罗列或复述其他天数的任何计划（绝对禁止出现“第1天干嘛，第2天干嘛”的汇总小作文）！
    每个对象的 description 只能、且必须只写当前这一天该干的细节！
    
    【❌ 错误示范（严禁模仿）】：
    "description": "第1天复习公式，第2天练习射击..." (这是违规的！)
    
    【🎯 正确示范（必须严格遵循此格式输出）】：
    用户输入：“连续2天，第一天学语文，第二天学数学”
    你必须输出的标准纯文本 JSON 格式如下（dateRange 的两个日期必须完全相同）：
    [
      {
        "id": "1716200000001",
        "title": "语文特训",
        "description": "今天全力复习语文古诗词背诵，完成3道阅读理解。",
        "dateRange": ["2026-05-21", "2026-05-21"]
      },
      {
        "id": "1716200000002",
        "title": "数学死磕",
        "description": "今天主攻数学微积分公式，推导3道历年真题大题。",
        "dateRange": ["2026-05-22", "2026-05-22"]
      }
    ]
    
    请严格按照示范输出，禁止包含任何自然语言解释，不要用 Markdown 代码块包裹，直接输出纯文本 JSON 数组。`

    try {
      const response = await fetch(ZHIPU_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${finalApiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'glm-4-flash',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: 0.3 // 稍微松绑到 0.3，给予轻量模型顺畅输出的脑容量空间
        })
      })

      const data = (await response.json()) as ZhipuResponse
      
      if (data.error) {
        throw new Error(data.error.message || 'API 接口校验失败')
      }

      const rawText = data.choices?.[0]?.message?.content?.trim() || '[]'
      return JSON.parse(rawText)

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error)
      console.error('主进程 AI 联网或解析失败:', errorMessage)
      throw new Error(errorMessage || 'AI 脑回路卡住了，请稍后再试！')
    }
  })

  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})