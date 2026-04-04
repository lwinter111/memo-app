<script setup lang="ts">
import { ref, computed } from 'vue'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'

const props = defineProps<{
  history: string[] // YYYY-MM-DD
}>()

const today = new Date()
const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth())

const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
const dayNames = ['日', '一', '二', '三', '四', '五', '六']

const daysInMonth = computed(() => {
  return new Date(currentYear.value, currentMonth.value + 1, 0).getDate()
})

const firstDayOfMonth = computed(() => {
  return new Date(currentYear.value, currentMonth.value, 1).getDay()
})

const calendarDays = computed(() => {
  const days = []
  // 填充月初空白
  for (let i = 0; i < firstDayOfMonth.value; i++) {
    days.push({ day: null, fullDate: null })
  }
  // 填充日期
  for (let i = 1; i <= daysInMonth.value; i++) {
    const d = new Date(currentYear.value, currentMonth.value, i)
    // 采用本地日期字符串
    const dateStr = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`
    days.push({
      day: i,
      fullDate: dateStr,
      isToday: dateStr === `${today.getFullYear()}-${(today.getMonth() + 1).toString().padStart(2, '0')}-${today.getDate().toString().padStart(2, '0')}`,
      isChecked: props.history.includes(dateStr)
    })
  }
  return days
})

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value++
  } else {
    currentMonth.value++
  }
}

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value--
  } else {
    currentMonth.value--
  }
}

// 统计逻辑
const totalDays = computed(() => new Set(props.history).size)
const longestStreak = computed(() => {
  if (props.history.length === 0) return 0
  const sortedDates = [...new Set(props.history)].sort()
  let maxStreak = 0
  let currentStreak = 1
  
  for (let i = 1; i < sortedDates.length; i++) {
    const d1 = new Date(sortedDates[i-1])
    const d2 = new Date(sortedDates[i])
    const diff = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 3600 * 24))
    
    if (diff === 1) {
      currentStreak++
    } else {
      maxStreak = Math.max(maxStreak, currentStreak)
      currentStreak = 1
    }
  }
  return Math.max(maxStreak, currentStreak)
})
</script>

<template>
  <div class="bg-white dark:bg-slate-800 rounded-[2rem] p-6 border border-slate-100 dark:border-slate-700 shadow-sm transition-colors duration-300">
    <!-- 日历头部控制 -->
    <div class="flex items-center justify-between mb-6">
      <h3 class="text-sm font-black text-slate-800 dark:text-white uppercase tracking-widest">
        {{ currentYear }}年 {{ monthNames[currentMonth] }}
      </h3>
      <div class="flex space-x-1">
        <button @click="prevMonth" class="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-400">
          <ChevronLeftIcon class="w-4 h-4" />
        </button>
        <button @click="nextMonth" class="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-400">
          <ChevronRightIcon class="w-4 h-4" />
        </button>
      </div>
    </div>

    <!-- 星期表头 -->
    <div class="grid grid-cols-7 gap-1 mb-2 text-center text-[10px] font-bold text-slate-300 dark:text-slate-600 uppercase">
      <div v-for="day in dayNames" :key="day">{{ day }}</div>
    </div>

    <!-- 日期网格 -->
    <div class="grid grid-cols-7 gap-2 text-center">
      <div 
        v-for="(item, index) in calendarDays" 
        :key="index"
        class="aspect-square flex items-center justify-center text-xs relative"
      >
        <div v-if="item.day" 
          :class="[
            'w-full h-full flex items-center justify-center rounded-xl transition-all duration-300',
            item.isChecked 
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 font-bold' 
              : item.isToday 
                ? 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 font-black' 
                : 'text-slate-600 dark:text-slate-400'
          ]"
        >
          {{ item.day }}
          <!-- 打卡状态点 (可选) -->
        </div>
      </div>
    </div>

    <!-- 底部统计 -->
    <div class="mt-8 pt-6 border-t border-slate-50 dark:border-slate-700/50 grid grid-cols-3 gap-2 text-center">
      <div>
        <div class="text-xl font-black text-slate-800 dark:text-white">{{ totalDays }}</div>
        <div class="text-[8px] text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] font-bold mt-1">打卡天数</div>
      </div>
      <div>
        <div class="text-xl font-black text-blue-600 dark:text-blue-400">{{ longestStreak }}</div>
        <div class="text-[8px] text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] font-bold mt-1">最长连胜</div>
      </div>
      <div>
        <div class="text-xl font-black text-slate-800 dark:text-white">{{ history.length }}</div>
        <div class="text-[8px] text-slate-400 dark:text-slate-500 uppercase tracking-[0.1em] font-bold mt-1">累计次数</div>
      </div>
    </div>
  </div>
</template>
