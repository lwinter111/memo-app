<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import { useStorage } from '@vueuse/core'
import { useMemoStore } from './store/memo'
import { BellIcon, XMarkIcon } from '@heroicons/vue/24/solid'
import SecurityLock from './components/common/SecurityLock.vue'

const memoStore = useMemoStore()
const isDark = useStorage('memo-app-dark-mode', false)

// 提醒系统核心状态
const activeReminder = ref<{ id: string, title: string } | null>(null)
let reminderInterval: number | null = null

const checkReminders = () => {
  const now = Date.now()
  const pendingReminders = memoStore.memos.filter(m => 
    m.reminderTime && 
    m.reminderTime <= now && 
    !m.reminderTriggered
  )

  if (pendingReminders.length > 0) {
    const latest = pendingReminders.sort((a, b) => b.reminderTime! - a.reminderTime!)[0]
    pendingReminders.forEach(m => {
      memoStore.updateMemo(m.id, { reminderTriggered: true })
    })

    activeReminder.value = { 
      id: latest.id, 
      title: latest.title || '无标题记录' 
    }

    if (Notification.permission === 'granted') {
      try {
        new Notification('备忘录提醒', { 
          body: latest.title || '您设定的提醒时间已到',
          icon: '/favicon.ico'
        })
      } catch (e) {
        console.error('Notification error:', e)
      }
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

// 注：第八阶段已将全局全量锁定移除，改为单篇锁定。
// 故删除了 visibilitychange 监听器。

onMounted(() => {
  updateDarkMode()
  
  // 引导权限请求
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
  <div class="h-full w-full max-w-md bg-white dark:bg-slate-900 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] sm:border-x border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col relative text-slate-800 dark:text-slate-200 sm:rounded-[3rem] sm:h-[92vh] sm:my-auto transition-all duration-700 var(--ios-easing)">
    <router-view v-slot="{ Component }">
      <transition name="page" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    
    <!-- 加锁验证 Overlay (受控单篇显示) -->
    <SecurityLock />

    <!-- 全局强提醒 Overlay -->
    <Transition name="bounce">
      <div v-if="activeReminder" class="absolute top-6 left-6 right-6 z-[9999] pointer-events-none">
        <div class="bg-indigo-600 dark:bg-indigo-500 text-white p-6 rounded-[2rem] shadow-2xl shadow-indigo-500/40 flex items-center justify-between pointer-events-auto border border-white/20 backdrop-blur-sm">
          <div class="flex items-center space-x-4">
            <div class="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center animate-bounce">
              <BellIcon class="w-7 h-7 text-white" />
            </div>
            <div class="overflow-hidden">
              <div class="text-[10px] uppercase font-black opacity-60 tracking-[0.2em] mb-1">时间到期提醒</div>
              <div class="font-black truncate max-w-[160px] text-lg leading-none">{{ activeReminder.title }}</div>
            </div>
          </div>
          <button @click="activeReminder = null" class="p-3 hover:bg-white/10 rounded-full transition-colors">
            <XMarkIcon class="w-6 h-6 text-white" />
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style>
/* 全局样式保持不变 */
.bounce-enter-active {
  animation: bounce-in 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.bounce-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  opacity: 0;
  transform: translateY(-20px) scale(0.9);
}

.page-enter-active, .page-leave-active {
  transition: all 0.1s var(--ios-easing);
}
.page-enter-from { opacity: 0; transform: translateY(15px); }
.page-leave-to { opacity: 0; transform: translateY(-15px); }

@keyframes bounce-in {
  0% { transform: translateY(-100px) scale(0.5); opacity: 0; }
  60% { transform: translateY(10px) scale(1.02); }
  100% { transform: translateY(0) scale(1); opacity: 1; }
}
</style>
