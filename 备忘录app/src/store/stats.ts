import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { type DayStat, type UserStats } from '../types/index'
import { getTodayLocalDate } from '../utils/date'

export const useStatsStore = defineStore('stats', () => {
  const stats = useStorage<UserStats>('memo-app-stats', {
    dailyGoal: 3,
    history: []
  })

  const getTodayStr = () => getTodayLocalDate()

  const recordEdit = () => {
    const todayStr = getTodayStr()
    const found = stats.value.history.find(h => h.date === todayStr)
    if (found) {
      found.edits++
    } else {
      stats.value.history.push({ date: todayStr, count: 0, edits: 1 })
    }
  }

  const recordNewMemo = () => {
    const todayStr = getTodayStr()
    const found = stats.value.history.find(h => h.date === todayStr)
    if (found) {
      found.count++
    } else {
      stats.value.history.push({ date: todayStr, count: 1, edits: 0 })
    }
  }

  const todayStats = () => {
    const todayStr = getTodayStr()
    const found = stats.value.history.find(h => h.date === todayStr)
    if (found) return found
    return { date: todayStr, count: 0, edits: 0 } as DayStat
  }

  return {
    stats,
    recordEdit,
    recordNewMemo,
    todayStats
  }
})
