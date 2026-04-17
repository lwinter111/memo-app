<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import { useStorage } from '@vueuse/core'
import { BellIcon, SparklesIcon, XMarkIcon } from '@heroicons/vue/24/solid'
import SecurityLock from './components/common/SecurityLock.vue'
import { useMemoStore } from './store/memo'

const memoStore = useMemoStore()
const isDark = useStorage('memo-app-dark-mode', false)

const activeReminder = ref<{ id: string; title: string } | null>(null)
let reminderInterval: number | null = null

const checkReminders = () => {
  const now = Date.now()
  const pendingReminders = memoStore.memos.filter(
    (memo) => memo.reminderTime && memo.reminderTime <= now && !memo.reminderTriggered
  )

  if (pendingReminders.length === 0) return

  const latest = pendingReminders.sort((a, b) => b.reminderTime! - a.reminderTime!)[0]
  pendingReminders.forEach((memo) => {
    memoStore.updateMemo(memo.id, { reminderTriggered: true })
  })

  activeReminder.value = {
    id: latest.id,
    title: latest.title || '未命名提醒',
  }

  if (Notification.permission === 'granted') {
    try {
      new Notification('Memo 提醒到了', {
        body: latest.title || '你设定的提醒时间已经到了',
        icon: '/favicon.svg',
      })
    } catch (error) {
      console.error('Notification error:', error)
    }
  }
}

const updateDarkMode = () => {
  if (isDark.value) {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}

onMounted(() => {
  updateDarkMode()

  if (Notification.permission === 'default') {
    Notification.requestPermission()
  }

  reminderInterval = window.setInterval(checkReminders, 5000)
})

onUnmounted(() => {
  if (reminderInterval) clearInterval(reminderInterval)
})
</script>

<template>
  <div class="app-frame">
    <div class="app-aurora app-aurora-one"></div>
    <div class="app-aurora app-aurora-two"></div>
    <div class="app-grid"></div>

    <div class="app-shell">
      <div class="app-shell__rim"></div>
      <div class="app-shell__glow"></div>

      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>

      <SecurityLock />

      <Transition name="reminder-pop">
        <div v-if="activeReminder" class="reminder-layer">
          <div class="reminder-card">
            <div class="reminder-card__shine"></div>
            <div class="reminder-card__content">
              <div class="reminder-card__icon">
                <BellIcon class="w-6 h-6 text-white" />
              </div>
              <div class="min-w-0">
                <div class="reminder-card__eyebrow">
                  <SparklesIcon class="w-3.5 h-3.5" />
                  提醒抵达
                </div>
                <div class="reminder-card__title">{{ activeReminder.title }}</div>
              </div>
            </div>
            <button @click="activeReminder = null" class="reminder-card__close">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
.app-frame {
  position: relative;
  min-height: 100%;
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 0;
}

.app-shell {
  position: relative;
  width: 100%;
  max-width: 29rem;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(255, 248, 220, 0.85);
  background:
    linear-gradient(180deg, rgba(255, 252, 242, 0.96), rgba(252, 246, 226, 0.92)),
    rgba(255, 249, 232, 0.82);
  backdrop-filter: blur(22px) saturate(130%);
  box-shadow:
    0 26px 70px rgba(120, 89, 32, 0.12),
    0 8px 22px rgba(83, 63, 24, 0.08);
}

.dark .app-shell {
  border-color: rgba(148, 163, 184, 0.14);
  background:
    linear-gradient(180deg, rgba(7, 18, 37, 0.9), rgba(6, 17, 33, 0.94)),
    rgba(2, 6, 23, 0.86);
  box-shadow:
    0 40px 110px rgba(2, 6, 23, 0.62),
    0 10px 30px rgba(15, 23, 42, 0.32);
}

.app-shell__rim,
.app-shell__glow {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.app-shell__rim {
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.58), transparent 34%, transparent 72%, rgba(255, 244, 196, 0.35)),
    radial-gradient(circle at top, rgba(251, 191, 36, 0.12), transparent 44%);
}

.dark .app-shell__rim {
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.12), transparent 34%, transparent 72%, rgba(96, 165, 250, 0.08)),
    radial-gradient(circle at top, rgba(37, 99, 235, 0.16), transparent 42%);
}

.app-shell__glow {
  background:
    radial-gradient(circle at 14% 14%, rgba(250, 204, 21, 0.16), transparent 28%),
    radial-gradient(circle at 88% 10%, rgba(251, 191, 36, 0.14), transparent 30%),
    radial-gradient(circle at 50% 100%, rgba(245, 158, 11, 0.1), transparent 34%);
}

.app-aurora,
.app-grid {
  position: absolute;
  pointer-events: none;
}

.app-aurora {
  width: 28rem;
  height: 28rem;
  border-radius: 999px;
  filter: blur(60px);
  opacity: 0.55;
  animation: drift 14s ease-in-out infinite;
}

.app-aurora-one {
  top: -8rem;
  left: -6rem;
  background: radial-gradient(circle, rgba(253, 230, 138, 0.5) 0%, rgba(251, 191, 36, 0.2) 44%, transparent 74%);
}

.app-aurora-two {
  right: -8rem;
  bottom: -10rem;
  width: 30rem;
  height: 30rem;
  background: radial-gradient(circle, rgba(255, 251, 235, 0.35) 0%, rgba(245, 158, 11, 0.16) 42%, transparent 78%);
  animation-delay: -6s;
}

.dark .app-aurora-one {
  background: radial-gradient(circle, rgba(14, 165, 233, 0.28) 0%, rgba(37, 99, 235, 0.14) 42%, transparent 72%);
}

.dark .app-aurora-two {
  background: radial-gradient(circle, rgba(56, 189, 248, 0.24) 0%, rgba(59, 130, 246, 0.08) 46%, transparent 76%);
}

.app-grid {
  inset: 0;
  background-image:
    linear-gradient(rgba(191, 161, 99, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(191, 161, 99, 0.08) 1px, transparent 1px);
  background-size: 42px 42px;
  mask-image: radial-gradient(circle at center, black 35%, transparent 82%);
  opacity: 0.55;
}

.dark .app-grid {
  background-image:
    linear-gradient(rgba(51, 65, 85, 0.35) 1px, transparent 1px),
    linear-gradient(90deg, rgba(51, 65, 85, 0.35) 1px, transparent 1px);
  opacity: 0.36;
}

.reminder-layer {
  position: absolute;
  inset: 1.25rem 1.25rem auto;
  z-index: 9999;
}

.reminder-card {
  position: relative;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  border-radius: 1.75rem;
  padding: 1rem 1.1rem;
  color: #fffef8;
  background: linear-gradient(135deg, #d97706, #f59e0b);
  border: 1px solid rgba(255, 255, 255, 0.3);
  box-shadow:
    0 20px 42px rgba(217, 119, 6, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.reminder-card__shine {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.22), transparent 40%),
    radial-gradient(circle at 80% 20%, rgba(255, 255, 255, 0.18), transparent 32%);
}

.reminder-card__content {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.9rem;
  min-width: 0;
}

.reminder-card__icon {
  width: 2.9rem;
  height: 2.9rem;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 1.1rem;
  background: rgba(255, 255, 255, 0.18);
  backdrop-filter: blur(10px);
}

.reminder-card__eyebrow {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  opacity: 0.82;
  margin-bottom: 0.28rem;
}

.reminder-card__title {
  position: relative;
  font-size: 1rem;
  font-weight: 900;
  line-height: 1.15;
  max-width: 14rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.reminder-card__close {
  position: relative;
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 999px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.92);
  transition: background-color 0.25s ease, transform 0.25s ease;
}

.reminder-card__close:hover {
  background: rgba(255, 255, 255, 0.12);
  transform: rotate(90deg);
}

.page-enter-active,
.page-leave-active {
  transition:
    opacity 0.22s ease,
    transform 0.22s ease;
}

.page-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.reminder-pop-enter-active {
  animation: reminder-in 0.62s cubic-bezier(0.19, 1, 0.22, 1);
}

.reminder-pop-leave-active {
  transition: all 0.3s ease;
}

.reminder-pop-leave-to {
  opacity: 0;
  transform: translateY(-18px) scale(0.96);
}

@keyframes drift {
  0%, 100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(18px, 14px, 0) scale(1.08);
  }
}

@keyframes reminder-in {
  0% {
    opacity: 0;
    transform: translateY(-50px) scale(0.82);
  }
  60% {
    opacity: 1;
    transform: translateY(6px) scale(1.02);
  }
  100% {
    transform: translateY(0) scale(1);
  }
}

@media (min-width: 640px) {
  .app-frame {
    padding: 1.6rem;
  }

  .app-shell {
    height: min(92vh, 58rem);
    border-radius: 3rem;
  }
}
</style>
