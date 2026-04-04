<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useMemoStore } from '../store/memo'
import { 
  ChevronLeftIcon, CalendarDaysIcon, 
  HashtagIcon, ClockIcon 
} from '@heroicons/vue/24/outline'

const router = useRouter()
const memoStore = useMemoStore()

// 获取所有唯一的打卡日期字符串 (YYYY-MM-DD)
const allCheckInDates = computed(() => {
  const dates = new Set<string>()
  memoStore.memos.forEach(m => {
    if (m.checkInHistory) {
      m.checkInHistory.forEach(d => dates.add(d))
    }
  })
  return Array.from(dates).sort((a, b) => b.localeCompare(a)) // 倒序
})

// 辅助函数：根据日期获取周标识 (Monday of the week)
const getWeekId = (dateStr: string) => {
  const d = new Date(dateStr)
  const day = d.getDay() || 7 // 1-7
  d.setDate(d.getDate() - day + 1) // 设置为当周周一
  return d.toISOString().split('T')[0]
}

// 报表聚合逻辑
const reports = computed(() => {
  const dates = allCheckInDates.value
  if (dates.length === 0) return { weekly: [], monthly: [], yearly: [] }

  const weeklyMap = new Map<string, string[]>()
  const monthlyMap = new Map<string, string[]>()
  const yearlyMap = new Map<string, string[]>()

  dates.forEach(d => {
    const weekId = getWeekId(d)
    const monthId = d.slice(0, 7) // YYYY-MM
    const yearId = d.slice(0, 4)  // YYYY

    if (!weeklyMap.has(weekId)) weeklyMap.set(weekId, [])
    if (!monthlyMap.has(monthId)) monthlyMap.set(monthId, [])
    if (!yearlyMap.has(yearId)) yearlyMap.set(yearId, [])

    weeklyMap.get(weekId)!.push(d)
    monthlyMap.get(monthId)!.push(d)
    yearlyMap.get(yearId)!.push(d)
  })

  const formatGroup = (map: Map<string, string[]>) => {
    return Array.from(map.entries()).map(([id, groupDates]) => {
      const sorted = [...groupDates].sort()
      return {
        id,
        start: sorted[0],
        end: sorted[sorted.length - 1],
        count: sorted.length
      }
    }).sort((a, b) => b.id.localeCompare(a.id))
  }

  return {
    weekly: formatGroup(weeklyMap),
    monthly: formatGroup(monthlyMap),
    yearly: formatGroup(yearlyMap)
  }
})

const activeTab = ref<'周' | '月' | '年'>('周')
</script>

<template>
  <div class="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
    <!-- Header -->
    <header class="px-5 py-4 pt-6 bg-white dark:bg-slate-800 shrink-0 flex items-center z-10 sticky top-0 border-b border-slate-100 dark:border-slate-700">
      <button @click="router.back()" class="p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors mr-2">
        <ChevronLeftIcon class="w-6 h-6" />
      </button>
      <h1 class="text-xl font-bold text-slate-800 dark:text-white tracking-tight">自律复盘报表</h1>
    </header>

    <!-- Tab Switcher -->
    <div class="px-8 py-4 bg-white dark:bg-slate-800 flex space-x-1 border-b border-slate-50 dark:border-slate-700">
      <button 
        v-for="tab in ['周', '月', '年']" :key="tab"
        @click="activeTab = tab as any"
        :class="[
          'flex-1 py-2 text-xs font-black rounded-xl transition-all uppercase tracking-widest',
          activeTab === tab ? 'bg-slate-800 dark:bg-white text-white dark:text-slate-900 shadow-md' : 'text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
        ]"
      >
        {{ tab }}报
      </button>
    </div>

    <main class="flex-1 overflow-y-auto p-5 pb-24">
      <div v-if="allCheckInDates.length === 0" class="flex flex-col items-center justify-center py-24 text-slate-300">
        <CalendarDaysIcon class="w-16 h-16 opacity-20 mb-4" />
        <p class="text-sm font-bold opacity-60">暂无打卡数据，快去坚持记录吧</p>
      </div>

      <div v-else class="space-y-4">
        <div v-for="item in (activeTab === '周' ? reports.weekly : activeTab === '月' ? reports.monthly : reports.yearly)" 
             :key="item.id"
             class="bg-white dark:bg-slate-800 p-5 rounded-[2rem] border border-slate-100 dark:border-slate-700 shadow-sm"
        >
          <div class="flex items-center justify-between mb-4">
            <div class="flex items-center">
              <div class="w-10 h-10 bg-blue-50 dark:bg-blue-900/30 rounded-2xl flex items-center justify-center text-blue-600 mr-3">
                <HashtagIcon v-if="activeTab === '周'" class="w-5 h-5" />
                <CalendarDaysIcon v-else class="w-5 h-5" />
              </div>
              <div>
                <div class="text-xs font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                  {{ activeTab === '周' ? '自然周总结' : activeTab === '月' ? '自然月总结' : '年度成果' }}
                </div>
                <div class="text-lg font-black text-slate-800 dark:text-white tracking-tight italic">{{ item.id }}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="text-2xl font-black text-blue-600 leading-none mb-1">{{ item.count }}</div>
              <div class="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">天坚持打卡</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4 pt-4 border-t border-slate-50 dark:border-white/5">
            <div class="flex flex-col">
              <span class="text-[9px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-[0.2em] mb-1">始于日期</span>
              <span class="text-xs font-bold text-slate-600 dark:text-slate-400 font-mono">{{ item.start }}</span>
            </div>
            <div class="flex flex-col">
              <span class="text-[9px] font-black text-slate-300 dark:text-slate-600 uppercase tracking-[0.2em] mb-1">截止日期</span>
              <span class="text-xs font-bold text-slate-600 dark:text-slate-400 font-mono">{{ item.end }}</span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- Bottom Legend -->
    <footer class="fixed bottom-0 left-0 right-0 p-6 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md text-center border-t border-slate-100 dark:border-slate-800">
      <div class="flex items-center justify-center space-x-6">
        <div class="flex items-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          <ClockIcon class="w-3 h-3 mr-1 text-blue-500" />
          全周期统计: 已坚持 {{ allCheckInDates.length }} 天
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.hide-scrollbar::-webkit-scrollbar { display: none; }
</style>
