import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { type Memo } from '../types'
import { useStatsStore } from './stats'
import { getTodayLocalDate } from '../utils/date'

export const useMemoStore = defineStore('memo', () => {
  const statsStore = useStatsStore()
  // 核心备忘录存储
  const memos = useStorage<Memo[]>('memo-app-memos', [])

  const getMemosByFolder = (folderId: string | null) => {
    if (folderId === 'all' || folderId === null) return memos.value
    return memos.value.filter(m => m.folderId === folderId)
  }

  const addMemo = (memo: Omit<Memo, 'id' | 'createdAt' | 'updatedAt' | 'isTask' | 'targetDays' | 'checkInHistory' | 'reminderTriggered' | 'isLocked'>) => {
    const newMemo: Memo = {
      ...memo,
      id: crypto.randomUUID(),
      tagIds: memo.tagIds || [],
      reminderTime: memo.reminderTime || null,
      reminderTriggered: false,
      isTask: false,
      targetDays: 30,
      checkInHistory: [],
      isLocked: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    }
    memos.value.push(newMemo)
    statsStore.recordNewMemo()
    return newMemo
  }

  const updateMemo = (id: string, updates: Partial<Memo>) => {
    const index = memos.value.findIndex(m => m.id === id)
    if (index !== -1) {
      memos.value[index] = {
        ...memos.value[index],
        ...updates,
        tagIds: updates.tagIds || memos.value[index].tagIds || [],
        reminderTime: updates.reminderTime !== undefined ? updates.reminderTime : memos.value[index].reminderTime,
        reminderTriggered: updates.reminderTriggered !== undefined ? updates.reminderTriggered : memos.value[index].reminderTriggered,
        updatedAt: Date.now()
      }
      // 提醒类更新通常不作为活跃编辑计入（或者由调用方决定）
      if (!updates.reminderTriggered) {
         statsStore.recordEdit()
      }
    }
  }

  const checkIn = (id: string) => {
    const memo = memos.value.find(m => m.id === id)
    if (memo && memo.isTask) {
      const todayStr = getTodayLocalDate()
      if (memo.checkInHistory.includes(todayStr)) {
        return 'already'
      }

      memo.checkInHistory.push(todayStr)
      memo.updatedAt = Date.now()
      statsStore.recordEdit()
      return 'added'
    }
    return 'invalid'
  }

  const deleteMemo = (id: string) => {
    const index = memos.value.findIndex(m => m.id === id)
    if (index !== -1) memos.value.splice(index, 1)
  }

  const getMemoById = (id: string) => memos.value.find(m => m.id === id)

  return { memos, getMemosByFolder, addMemo, updateMemo, checkIn, deleteMemo, getMemoById }
})
