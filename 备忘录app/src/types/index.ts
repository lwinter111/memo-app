export interface Folder {
  id: string
  name: string
  createdAt: number
}

export interface Tag {
  id: string
  name: string
}

export interface Memo {
  id: string
  folderId: string | null
  tagIds: string[]
  title: string
  content: string
  reminderTime: number | null
  reminderTriggered: boolean // 新增：是否已触发过提醒
  // 打卡任务扩展字段
  isTask: boolean
  targetDays: number
  checkInHistory: string[] // 存储 YYYY-MM-DD
  createdAt: number
  updatedAt: number
  isLocked: boolean // 新增：是否已为单篇备忘录加锁
}

export interface DayStat {
  date: string // YYYY-MM-DD
  count: number
  edits: number
}

export interface UserStats {
  dailyGoal: number
  history: DayStat[]
}
