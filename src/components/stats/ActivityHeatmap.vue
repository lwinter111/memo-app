<script setup lang="ts">
import { computed } from 'vue'
import { useMemoStore } from '../../store/memo'

const memoStore = useMemoStore()

// 整合所有备忘录的打卡历史
const allActivities = computed(() => {
  const counts: Record<string, number> = {}
  memoStore.memos.forEach(memo => {
    if (memo.checkInHistory) {
      memo.checkInHistory.forEach(date => {
        counts[date] = (counts[date] || 0) + 1
      })
    }
  })
  return counts
})

// 生成最近 365 天的数据
const heatmapData = computed(() => {
  const days = []
  const today = new Date()
  
  // 补齐到周日开始（0:日, 1:一, ..., 6:六）
  const totalDays = 364 // 52周 x 7天
  const start = new Date(today)
  start.setDate(today.getDate() - totalDays + (6 - today.getDay())) // 从周日开始对齐 52 周前的对应位置

  for (let i = 0; i <= totalDays; i++) {
    const current = new Date(start)
    current.setDate(start.getDate() + i)
    const dateStr = current.toISOString().split('T')[0]
    const count = allActivities.value[dateStr] || 0
    days.push({
      date: dateStr,
      count,
      level: count === 0 ? 0 : Math.min(Math.ceil(count / 2), 4) // 阶梯分级逻辑
    })
  }

  // 转化为 52 周的嵌套数组便于渲染
  const weeks = []
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7))
  }
  return weeks
})

const getLevelClass = (level: number) => {
  const levels = [
    'bg-slate-100 dark:bg-slate-800', // 0
    'bg-blue-200 dark:bg-blue-900/40', // 1
    'bg-blue-400 dark:bg-blue-700/60', // 2
    'bg-blue-500 dark:bg-blue-500/80', // 3
    'bg-blue-700 dark:bg-blue-400'     // 4
  ]
  return levels[level]
}

const weekDays = ['日', '一', '二', '三', '四', '五', '六']

</script>

<template>
  <div class="flex flex-col space-y-3">
    <!-- Header Labels -->
    <div class="flex justify-between items-end px-1 mb-1">
      <div class="flex space-x-6">
        <span v-for="m in 4" :key="m" class="text-[8px] font-bold text-slate-300 uppercase tracking-widest">
          Q{{ m }}
        </span>
      </div>
      <div class="flex items-center space-x-1">
        <span class="text-[8px] text-slate-300 uppercase mr-1">Intensity</span>
        <div v-for="l in 5" :key="l" :class="['w-2 h-2 rounded-[2px]', getLevelClass(l-1)]"></div>
      </div>
    </div>

    <!-- Heatmap Grid Container -->
    <div class="overflow-x-auto hide-scrollbar pb-2">
      <div class="flex space-x-[3px] min-w-max">
        <!-- Week labels column -->
        <div class="flex flex-col space-y-[3px] mr-1.5 pt-[3px]">
          <span v-for="(day, i) in weekDays" :key="day" 
            class="text-[7px] h-2 leading-none flex items-center justify-end font-bold text-slate-300"
            :class="i % 2 === 0 ? 'opacity-0' : 'opacity-100'"
          >
            {{ day }}
          </span>
        </div>

        <!-- The grid -->
        <div v-for="(week, wIndex) in heatmapData" :key="wIndex" 
          class="flex flex-col space-y-[3px] animate-fade-in"
          :style="{ animationDelay: `${wIndex * 15}ms` }"
        >
          <div 
            v-for="day in week" 
            :key="day.date"
            :class="[
              'w-2.5 h-2.5 rounded-[2px] transition-all duration-700 hover:ring-1 hover:ring-blue-400 active:scale-125', 
              getLevelClass(day.level)
            ]"
            :title="`${day.date}: ${day.count} activities`"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes fade-in {
  from { opacity: 0; transform: translateY(5px); }
  to { opacity: 1; transform: translateY(0); }
}
.animate-fade-in {
  animation: fade-in 0.5s var(--ios-easing) both;
}
.hide-scrollbar::-webkit-scrollbar { display: none; }
.hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>
