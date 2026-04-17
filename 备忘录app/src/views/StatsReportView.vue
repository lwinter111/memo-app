<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  ClockIcon,
} from '@heroicons/vue/24/outline'
import { useMemoStore } from '../store/memo'
import { getStartOfWeekLocalDate } from '../utils/date'

type ReportTab = '周' | '月' | '年'

type ReportItem = {
  id: string
  title: string
  subtitle: string
  firstCheckIn: string
  lastCheckIn: string
  count: number
}

const router = useRouter()
const memoStore = useMemoStore()
const activeTab = ref<ReportTab>('周')

const parseDate = (dateStr: string) => {
  const [year, month, day] = dateStr.split('-').map(Number)
  return new Date(year, month - 1, day)
}

const formatDate = (dateStr: string) =>
  parseDate(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })

const formatMonthTitle = (monthId: string) => {
  const [year, month] = monthId.split('-')
  return `${year} 年 ${Number(month)} 月`
}

const addDays = (dateStr: string, days: number) => {
  const date = parseDate(dateStr)
  date.setDate(date.getDate() + days)
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${year}-${month}-${day}`
}

const allCheckInDates = computed(() => {
  const dates = new Set<string>()

  memoStore.memos.forEach((memo) => {
    memo.checkInHistory?.forEach((date) => dates.add(date))
  })

  return Array.from(dates).sort()
})

const summaryStats = computed(() => {
  const dates = allCheckInDates.value
  if (dates.length === 0) {
    return {
      total: 0,
      currentStreak: 0,
      bestStreak: 0,
    }
  }

  let bestStreak = 1
  let currentStreak = 1

  for (let i = 1; i < dates.length; i++) {
    const prev = parseDate(dates[i - 1])
    const current = parseDate(dates[i])
    const diff = Math.round((current.getTime() - prev.getTime()) / 86400000)

    if (diff === 1) {
      currentStreak += 1
      bestStreak = Math.max(bestStreak, currentStreak)
    } else {
      currentStreak = 1
    }
  }

  return {
    total: dates.length,
    currentStreak,
    bestStreak,
  }
})

const reports = computed(() => {
  const dates = [...allCheckInDates.value].reverse()
  if (dates.length === 0) {
    return { weekly: [], monthly: [], yearly: [] } as Record<string, ReportItem[]>
  }

  const weeklyMap = new Map<string, string[]>()
  const monthlyMap = new Map<string, string[]>()
  const yearlyMap = new Map<string, string[]>()

  dates.forEach((date) => {
    const weekId = getStartOfWeekLocalDate(date)
    const monthId = date.slice(0, 7)
    const yearId = date.slice(0, 4)

    if (!weeklyMap.has(weekId)) weeklyMap.set(weekId, [])
    if (!monthlyMap.has(monthId)) monthlyMap.set(monthId, [])
    if (!yearlyMap.has(yearId)) yearlyMap.set(yearId, [])

    weeklyMap.get(weekId)!.push(date)
    monthlyMap.get(monthId)!.push(date)
    yearlyMap.get(yearId)!.push(date)
  })

  const formatWeekly = Array.from(weeklyMap.entries())
    .map(([id, groupedDates]) => {
      const sorted = [...groupedDates].sort()
      const weekEnd = addDays(id, 6)

      return {
        id,
        title: `${formatDate(id)} - ${formatDate(weekEnd)}`,
        subtitle: '按自然周统计',
        firstCheckIn: sorted[0],
        lastCheckIn: sorted[sorted.length - 1],
        count: sorted.length,
      }
    })
    .sort((a, b) => b.id.localeCompare(a.id))

  const formatMonthly = Array.from(monthlyMap.entries())
    .map(([id, groupedDates]) => {
      const sorted = [...groupedDates].sort()
      return {
        id,
        title: formatMonthTitle(id),
        subtitle: '按自然月统计',
        firstCheckIn: sorted[0],
        lastCheckIn: sorted[sorted.length - 1],
        count: sorted.length,
      }
    })
    .sort((a, b) => b.id.localeCompare(a.id))

  const formatYearly = Array.from(yearlyMap.entries())
    .map(([id, groupedDates]) => {
      const sorted = [...groupedDates].sort()
      return {
        id,
        title: `${id} 年`,
        subtitle: '按自然年统计',
        firstCheckIn: sorted[0],
        lastCheckIn: sorted[sorted.length - 1],
        count: sorted.length,
      }
    })
    .sort((a, b) => b.id.localeCompare(a.id))

  return {
    weekly: formatWeekly,
    monthly: formatMonthly,
    yearly: formatYearly,
  }
})

const currentReports = computed(() => {
  if (activeTab.value === '周') return reports.value.weekly
  if (activeTab.value === '月') return reports.value.monthly
  return reports.value.yearly
})
</script>

<template>
  <div class="report-screen">
    <header class="report-header">
      <button @click="router.back()" class="back-button" aria-label="返回">
        <ChevronLeftIcon class="w-6 h-6" />
      </button>
      <h1 class="report-title">打卡复盘报表</h1>
    </header>

    <div class="summary-grid" v-if="allCheckInDates.length > 0">
      <div class="summary-card">
        <div class="summary-card__value">{{ summaryStats.total }}</div>
        <div class="summary-card__label">累计打卡</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__value">{{ summaryStats.currentStreak }}</div>
        <div class="summary-card__label">当前连续</div>
      </div>
      <div class="summary-card">
        <div class="summary-card__value">{{ summaryStats.bestStreak }}</div>
        <div class="summary-card__label">最长连续</div>
      </div>
    </div>

    <div class="tab-bar">
      <button
        v-for="tab in ['周', '月', '年'] as ReportTab[]"
        :key="tab"
        @click="activeTab = tab"
        :class="['tab-button', activeTab === tab ? 'tab-button--active' : '']"
      >
        {{ tab }}报
      </button>
    </div>

    <main class="report-content hide-scrollbar">
      <div v-if="allCheckInDates.length === 0" class="empty-state">
        <CalendarDaysIcon class="w-14 h-14 opacity-50" />
        <p>还没有打卡记录，先完成第一次打卡吧。</p>
      </div>

      <div v-else class="report-list">
        <article v-for="item in currentReports" :key="item.id" class="report-card">
          <div class="report-card__top">
            <div>
              <div class="report-card__subtitle">{{ item.subtitle }}</div>
              <div class="report-card__title">{{ item.title }}</div>
            </div>

            <div class="report-card__count">
              <span class="report-card__count-value">{{ item.count }}</span>
              <span class="report-card__count-label">天</span>
            </div>
          </div>

          <div class="report-card__grid">
            <div class="report-card__item">
              <span class="report-card__label">首次打卡</span>
              <span class="report-card__value">{{ formatDate(item.firstCheckIn) }}</span>
            </div>
            <div class="report-card__item">
              <span class="report-card__label">最近一次</span>
              <span class="report-card__value">{{ formatDate(item.lastCheckIn) }}</span>
            </div>
          </div>
        </article>
      </div>
    </main>

    <footer class="report-footer">
      <ClockIcon class="w-4 h-4" />
      <span>累计打卡 {{ allCheckInDates.length }} 天</span>
    </footer>
  </div>
</template>

<style scoped>
.report-screen {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: transparent;
}

.report-header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 1.1rem 1.1rem 0.9rem;
}

.back-button {
  width: 2.4rem;
  height: 2.4rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #6e5636;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(233, 214, 178, 0.9);
}

.report-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 900;
  color: #2f2418;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.65rem;
  padding: 0 1.1rem 0.9rem;
}

.summary-card {
  padding: 0.9rem 0.75rem;
  border-radius: 1.25rem;
  background: linear-gradient(180deg, rgba(255, 253, 245, 0.96), rgba(255, 246, 226, 0.94));
  border: 1px solid rgba(234, 214, 178, 0.72);
}

.summary-card__value {
  font-size: 1.25rem;
  font-weight: 900;
  color: #35281b;
}

.summary-card__label {
  margin-top: 0.3rem;
  font-size: 0.76rem;
  color: #a17d47;
}

.tab-bar {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.55rem;
  padding: 0 1.1rem;
}

.tab-button {
  padding: 0.82rem 0.4rem;
  border-radius: 1rem;
  font-size: 0.9rem;
  font-weight: 800;
  color: #9b7b49;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid rgba(235, 216, 181, 0.88);
}

.tab-button--active {
  color: #fffdf7;
  background: linear-gradient(135deg, #daa03a, #c98823);
  border-color: transparent;
}

.report-content {
  flex: 1;
  overflow-y: auto;
  padding: 1rem 1.1rem 5.2rem;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.8rem;
  min-height: 50vh;
  color: #9c7a43;
}

.report-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
}

.report-card {
  padding: 1rem;
  border-radius: 1.6rem;
  border: 1px solid rgba(234, 214, 178, 0.72);
  background: linear-gradient(180deg, rgba(255, 253, 245, 0.96), rgba(255, 246, 226, 0.94));
  box-shadow:
    0 16px 30px rgba(183, 143, 70, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.78);
}

.report-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.report-card__subtitle {
  font-size: 0.72rem;
  font-weight: 700;
  color: #b18b54;
}

.report-card__title {
  margin-top: 0.32rem;
  font-size: 1.02rem;
  line-height: 1.4;
  font-weight: 900;
  color: #312519;
}

.report-card__count {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  color: #bf7f14;
}

.report-card__count-value {
  font-size: 1.8rem;
  line-height: 1;
  font-weight: 900;
}

.report-card__count-label {
  margin-top: 0.18rem;
  font-size: 0.72rem;
  font-weight: 700;
}

.report-card__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.8rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(230, 208, 170, 0.58);
}

.report-card__item {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.report-card__label {
  font-size: 0.72rem;
  font-weight: 700;
  color: #af8b58;
}

.report-card__value {
  font-size: 0.9rem;
  font-weight: 800;
  color: #4a3824;
}

.report-footer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.38rem;
  padding: 1rem;
  color: #8f7041;
  font-size: 0.84rem;
  font-weight: 700;
  background: rgba(255, 248, 234, 0.94);
  border-top: 1px solid rgba(235, 214, 177, 0.85);
  backdrop-filter: blur(12px);
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
