<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'
import { useStatsStore } from '../../store/stats'
import { formatLocalDate } from '../../utils/date'

const statsStore = useStatsStore()

const today = new Date()
const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth())

const monthLabel = computed(() => `${currentYear.value} 年 ${currentMonth.value + 1} 月`)

const activityMap = computed(() => {
  const result: Record<string, number> = {}

  statsStore.stats.history.forEach((item) => {
    result[item.date] = item.count + item.edits
  })

  return result
})

const daysInMonth = computed(() => new Date(currentYear.value, currentMonth.value + 1, 0).getDate())
const firstDayOfMonth = computed(() => new Date(currentYear.value, currentMonth.value, 1).getDay())

const monthDays = computed(() => {
  const cells: Array<{ date: string | null; day: number | null; level: number; count: number }> = []

  for (let i = 0; i < firstDayOfMonth.value; i++) {
    cells.push({ date: null, day: null, level: 0, count: 0 })
  }

  for (let day = 1; day <= daysInMonth.value; day++) {
    const date = new Date(currentYear.value, currentMonth.value, day)
    const dateKey = formatLocalDate(date)
    const count = activityMap.value[dateKey] || 0

    cells.push({
      date: dateKey,
      day,
      count,
      level: count === 0 ? 0 : Math.min(4, count),
    })
  }

  return cells
})

const totalActivity = computed(() =>
  monthDays.value.reduce((sum, item) => sum + item.count, 0)
)

const activeDays = computed(() =>
  monthDays.value.filter((item) => item.count > 0).length
)

const levelClass = (level: number) => {
  const levels = [
    'bg-[#f7f1df]',
    'bg-[#fde68a]',
    'bg-[#fbbf24]',
    'bg-[#f59e0b]',
    'bg-[#d97706]',
  ]
  return levels[level]
}

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

const weekNames = ['日', '一', '二', '三', '四', '五', '六']
</script>

<template>
  <div class="activity-card">
    <div class="activity-card__header">
      <div>
        <div class="activity-card__eyebrow">Monthly Activity</div>
        <div class="activity-card__title">{{ monthLabel }}</div>
      </div>
      <div class="activity-card__actions">
        <button @click="prevMonth" class="activity-nav-button">
          <ChevronLeftIcon class="w-4 h-4" />
        </button>
        <button @click="nextMonth" class="activity-nav-button">
          <ChevronRightIcon class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="activity-weekdays">
      <div v-for="week in weekNames" :key="week">{{ week }}</div>
    </div>

    <div class="activity-grid">
      <div
        v-for="(item, index) in monthDays"
        :key="`${item.date ?? 'blank'}-${index}`"
        class="activity-cell"
      >
        <div
          v-if="item.day"
          :class="['activity-cell__dot', levelClass(item.level)]"
          :title="`${item.date}: ${item.count} 条记录`"
        >
          <span>{{ item.day }}</span>
        </div>
      </div>
    </div>

    <div class="activity-footer">
      <div class="activity-summary">
        <span class="activity-summary__value">{{ activeDays }}</span>
        <span class="activity-summary__label">活跃天数</span>
      </div>
      <div class="activity-summary">
        <span class="activity-summary__value">{{ totalActivity }}</span>
        <span class="activity-summary__label">本月总记录</span>
      </div>
      <div class="activity-legend">
        <span class="activity-legend__label">强度</span>
        <div class="activity-legend__scale">
          <div v-for="level in 5" :key="level" :class="['activity-legend__dot', levelClass(level - 1)]"></div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.activity-card {
  display: flex;
  flex-direction: column;
  gap: 0.8rem;
}

.activity-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.activity-card__eyebrow {
  font-size: 0.64rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #d97706;
}

.activity-card__title {
  margin-top: 0.3rem;
  font-size: 1rem;
  font-weight: 900;
  color: #3d3121;
}

.activity-card__actions {
  display: flex;
  gap: 0.35rem;
}

.activity-nav-button {
  width: 2rem;
  height: 2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #a16207;
  background: rgba(255, 255, 255, 0.72);
}

.activity-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.35rem;
  text-align: center;
  font-size: 0.64rem;
  font-weight: 800;
  color: #b0894a;
}

.activity-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.38rem;
}

.activity-cell {
  aspect-ratio: 1 / 1;
}

.activity-cell__dot {
  width: 100%;
  height: 100%;
  border-radius: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: rgba(120, 53, 15, 0.82);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.activity-cell__dot:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 18px rgba(217, 119, 6, 0.12);
}

.activity-footer {
  margin-top: 0.5rem;
  padding-top: 0.8rem;
  border-top: 1px solid rgba(245, 158, 11, 0.12);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  align-items: center;
}

.activity-summary {
  display: flex;
  flex-direction: column;
  gap: 0.12rem;
}

.activity-summary__value {
  font-size: 1.08rem;
  font-weight: 900;
  color: #3d3121;
}

.activity-summary__label,
.activity-legend__label {
  font-size: 0.6rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #b0894a;
}

.activity-legend {
  justify-self: end;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.25rem;
}

.activity-legend__scale {
  display: flex;
  gap: 0.25rem;
}

.activity-legend__dot {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 0.24rem;
}
</style>
