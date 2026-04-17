<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/vue/24/outline'
import { formatLocalDate } from '../../utils/date'

const props = defineProps<{
  history: string[]
}>()

const today = new Date()
const currentYear = ref(today.getFullYear())
const currentMonth = ref(today.getMonth())

const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
const dayNames = ['日', '一', '二', '三', '四', '五', '六']

const daysInMonth = computed(() => new Date(currentYear.value, currentMonth.value + 1, 0).getDate())
const firstDayOfMonth = computed(() => new Date(currentYear.value, currentMonth.value, 1).getDay())

const uniqueHistory = computed(() => [...new Set(props.history)])

const calendarDays = computed(() => {
  const days: Array<{ day: number | null; fullDate: string | null; isToday?: boolean; isChecked?: boolean }> = []

  for (let i = 0; i < firstDayOfMonth.value; i++) {
    days.push({ day: null, fullDate: null })
  }

  for (let day = 1; day <= daysInMonth.value; day++) {
    const date = new Date(currentYear.value, currentMonth.value, day)
    const dateStr = formatLocalDate(date)

    days.push({
      day,
      fullDate: dateStr,
      isToday: dateStr === formatLocalDate(today),
      isChecked: uniqueHistory.value.includes(dateStr),
    })
  }

  return days
})

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0
    currentYear.value += 1
  } else {
    currentMonth.value += 1
  }
}

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11
    currentYear.value -= 1
  } else {
    currentMonth.value -= 1
  }
}

const totalDays = computed(() => uniqueHistory.value.length)
const totalEntries = computed(() => props.history.length)

const longestStreak = computed(() => {
  if (uniqueHistory.value.length === 0) return 0

  const sortedDates = [...uniqueHistory.value].sort()
  let maxStreak = 1
  let currentStreak = 1

  for (let i = 1; i < sortedDates.length; i++) {
    const prev = new Date(sortedDates[i - 1])
    const current = new Date(sortedDates[i])
    const diff = Math.floor((current.getTime() - prev.getTime()) / (1000 * 3600 * 24))

    if (diff === 1) {
      currentStreak += 1
    } else {
      maxStreak = Math.max(maxStreak, currentStreak)
      currentStreak = 1
    }
  }

  return Math.max(maxStreak, currentStreak)
})
</script>

<template>
  <div class="checkin-calendar-card">
    <div class="calendar-header">
      <div>
        <div class="calendar-header__eyebrow">打卡日历</div>
        <h3 class="calendar-header__title">{{ currentYear }} 年 {{ monthNames[currentMonth] }}</h3>
      </div>
      <div class="calendar-header__actions">
        <button @click="prevMonth" class="calendar-nav-button">
          <ChevronLeftIcon class="w-4 h-4" />
        </button>
        <button @click="nextMonth" class="calendar-nav-button">
          <ChevronRightIcon class="w-4 h-4" />
        </button>
      </div>
    </div>

    <div class="calendar-weekdays">
      <div v-for="day in dayNames" :key="day">{{ day }}</div>
    </div>

    <div class="calendar-grid">
      <div
        v-for="(item, index) in calendarDays"
        :key="index"
        class="calendar-grid__cell"
      >
        <div
          v-if="item.day"
          :class="[
            'calendar-day',
            item.isChecked ? 'calendar-day--checked' : '',
            item.isToday && !item.isChecked ? 'calendar-day--today' : ''
          ]"
        >
          {{ item.day }}
        </div>
      </div>
    </div>

    <div class="calendar-summary">
      <div>
        <div class="calendar-summary__value">{{ totalDays }}</div>
        <div class="calendar-summary__label">打卡天数</div>
      </div>
      <div>
        <div class="calendar-summary__value calendar-summary__value--accent">{{ longestStreak }}</div>
        <div class="calendar-summary__label">最长连续</div>
      </div>
      <div>
        <div class="calendar-summary__value">{{ totalEntries }}</div>
        <div class="calendar-summary__label">累计次数</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.checkin-calendar-card {
  border-radius: 2rem;
  padding: 1.2rem;
  background: rgba(255, 250, 235, 0.92);
  border: 1px solid rgba(245, 158, 11, 0.12);
  box-shadow: 0 18px 34px rgba(186, 146, 70, 0.1);
}

.calendar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.calendar-header__eyebrow {
  font-size: 0.65rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #d97706;
}

.calendar-header__title {
  margin: 0.25rem 0 0;
  font-size: 1.1rem;
  font-weight: 900;
  color: #3d3121;
}

.calendar-header__actions {
  display: flex;
  gap: 0.4rem;
}

.calendar-nav-button {
  width: 2rem;
  height: 2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #a16207;
  background: rgba(255, 255, 255, 0.76);
}

.calendar-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.4rem;
  margin-bottom: 0.55rem;
  text-align: center;
  font-size: 0.68rem;
  font-weight: 800;
  color: #c29a56;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 0.45rem;
}

.calendar-grid__cell {
  aspect-ratio: 1 / 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.calendar-day {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 1rem;
  font-size: 0.8rem;
  font-weight: 800;
  color: #6b7280;
  transition: all 0.25s ease;
}

.calendar-day--today {
  background: rgba(254, 243, 199, 0.82);
  color: #b45309;
}

.calendar-day--checked {
  background: linear-gradient(135deg, #f59e0b, #d97706);
  color: #fffef8;
  box-shadow: 0 12px 20px rgba(217, 119, 6, 0.22);
}

.calendar-summary {
  margin-top: 1.2rem;
  padding-top: 1rem;
  border-top: 1px solid rgba(245, 158, 11, 0.12);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  text-align: center;
}

.calendar-summary__value {
  font-size: 1.2rem;
  font-weight: 900;
  color: #3d3121;
}

.calendar-summary__value--accent {
  color: #d97706;
}

.calendar-summary__label {
  margin-top: 0.25rem;
  font-size: 0.62rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: #b0894a;
}
</style>
