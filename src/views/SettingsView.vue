<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { 
  ChevronLeftIcon, ArrowDownTrayIcon, ArrowUpTrayIcon, 
  TrashIcon, MoonIcon, SunIcon, ChartBarIcon 
} from '@heroicons/vue/24/outline'
import { useStorage } from '@vueuse/core'
import { useMemoStore } from '../store/memo'
import { useFolderStore } from '../store/folder'
import { useTagStore } from '../store/tag'
import { useStatsStore } from '../store/stats'
import { useSecurityStore } from '../store/security'
import { 
  LockClosedIcon, ShieldCheckIcon, ChevronRightIcon 
} from '@heroicons/vue/24/solid'
import ActivityHeatmap from '../components/stats/ActivityHeatmap.vue'

const router = useRouter()
const memoStore = useMemoStore()
const folderStore = useFolderStore()
const tagStore = useTagStore()
const statsStore = useStatsStore()
const securityStore = useSecurityStore()

const isDark = useStorage('memo-app-dark-mode', false)

const toggleDarkMode = () => {
  isDark.value = !isDark.value
  updateDarkMode()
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
})

const handleToggleSecurity = () => {
  if (securityStore.isEnabled) {
    if (confirm('确认要关闭隐私锁吗？这会清除您的解锁密码。')) {
      securityStore.disableLock()
    }
  } else {
    const pin = prompt('请设置 4 位数字解锁密码：')
    if (pin && /^\d{4}$/.test(pin)) {
      securityStore.setPasscode(pin)
      alert('隐私锁已开启！以后进入应用需要输入此密码。')
    } else if (pin) {
      alert('无效格式！请输入 4 位纯数字。')
    }
  }
}

const exportData = () => {
  const data = {
    memos: memoStore.memos,
    folders: folderStore.folders,
    tags: tagStore.tags,
    stats: statsStore.stats,
    version: '1.3.0',
    exportDate: new Date().toISOString()
  }
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `memo_backup_${new Date().toLocaleDateString()}.json`
  link.click()
  URL.revokeObjectURL(url)
}

const handleImport = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const content = e.target?.result as string
      const data = JSON.parse(content)
      
      if (confirm('导入数据将覆盖当前所有资料。是否继续？')) {
        if (data.memos) memoStore.memos = data.memos
        if (data.folders) folderStore.folders = data.folders
        if (data.tags) tagStore.tags = data.tags
        if (data.stats) statsStore.stats = data.stats
        alert('数据导入成功！')
        router.push('/')
      }
    } catch (err) {
      alert('无效的备份文件')
    }
  }
  reader.readAsText(file)
}

const clearAll = () => {
  if (confirm('确定要清除所有数据吗？此操作不可撤销！')) {
    memoStore.memos = []
    folderStore.folders = []
    tagStore.tags = []
    alert('所有数据已清除')
  }
}

// 统计逻辑
const today = statsStore.todayStats()


</script>

<template>
  <div class="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-900 transition-colors duration-300">
    <!-- Header -->
    <header class="px-5 py-4 pt-6 bg-white dark:bg-slate-800 shrink-0 flex items-center z-10 sticky top-0 border-b border-slate-100 dark:border-slate-700">
      <button @click="router.back()" class="p-2 -ml-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full transition-colors mr-2">
        <ChevronLeftIcon class="w-6 h-6" />
      </button>
      <h1 class="text-xl font-bold text-slate-800 dark:text-white tracking-tight">设置</h1>
    </header>

    <main class="flex-1 overflow-y-auto px-5 py-6">
      <div class="space-y-6">
        <!-- Dashboard / Stats -->
        <section>
          <h2 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1 flex items-center">
            <ChartBarIcon class="w-3.5 h-3.5 mr-1" />
            自律看板
          </h2>
          <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-5">
            <div class="flex items-center justify-between mb-4">
              <div>
                <span class="text-2xl font-black text-slate-800 dark:text-white">{{ today.count }}</span>
                <span class="text-xs text-slate-400 ml-1">今日累计记录</span>
              </div>
              <button 
                @click="router.push('/stats/report')"
                class="flex items-center text-[10px] font-black text-blue-600 bg-blue-50 dark:bg-blue-900/30 px-3 py-1.5 rounded-full uppercase tracking-widest hover:bg-blue-100 transition-colors"
              >
                查看报表
                <ChevronRightIcon class="w-3 h-3 ml-1" />
              </button>
            </div>
            


            
            <!-- Activity Heatmap Integration -->
            <div class="mt-2 pt-4 border-t border-slate-50 dark:border-slate-700/50">
              <ActivityHeatmap />
            </div>
          </div>
        </section>

        <!-- Privacy & Security -->
        <section>
          <h2 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1 flex items-center">
            <ShieldCheckIcon class="w-3.5 h-3.5 mr-1 text-green-500" />
            隐私安全
          </h2>
          <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
            <button 
              @click="handleToggleSecurity"
              class="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <div class="flex items-center text-slate-700 dark:text-slate-200">
                <LockClosedIcon :class="['w-5 h-5 mr-3', securityStore.isEnabled ? 'text-green-500' : 'text-slate-400']" />
                <div class="text-left">
                  <div class="font-medium">隐私保护锁 (PIN)</div>
                  <div class="text-[10px] text-slate-400 uppercase tracking-wider">{{ securityStore.isEnabled ? '已启用 - 4位数字保护' : '未开启 - 保护您的笔记隐私' }}</div>
                </div>
              </div>
              <div :class="['w-10 h-5 rounded-full relative transition-colors', securityStore.isEnabled ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700']">
                <div 
                  class="absolute top-1 w-3 h-3 bg-white rounded-full transition-all shadow-sm"
                  :style="{ left: securityStore.isEnabled ? '24px' : '4px' }"
                ></div>
              </div>
            </button>
          </div>
        </section>

        <!-- General Settings -->
        <section>
          <h2 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">通用设置</h2>
          <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
            <!-- Dark Mode Toggle -->
            <button 
              @click="toggleDarkMode"
              class="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-50 dark:border-slate-700"
            >
              <div class="flex items-center text-slate-700 dark:text-slate-200">
                <component :is="isDark ? MoonIcon : SunIcon" class="w-5 h-5 mr-3 text-amber-500" />
                <span class="font-medium">外观模式 ({{ isDark ? '暗色' : '浅色' }})</span>
              </div>
              <div class="w-10 h-5 bg-slate-200 dark:bg-blue-600 rounded-full relative">
                <div 
                  class="absolute top-1 w-3 h-3 bg-white rounded-full transition-all"
                  :style="{ left: isDark ? '24px' : '4px' }"
                ></div>
              </div>
            </button>

          </div>
        </section>

        <!-- Backup Section -->
        <section>
          <h2 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">数据管家</h2>
          <div class="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden">
            <button 
              @click="exportData"
              class="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors border-b border-slate-50 dark:border-slate-700"
            >
              <div class="flex items-center text-slate-700 dark:text-slate-200">
                <ArrowDownTrayIcon class="w-5 h-5 mr-3 text-blue-500" />
                <span class="font-medium">导出全量备份</span>
              </div>
              <ChevronLeftIcon class="w-4 h-4 text-slate-300 dark:text-slate-600 rotate-180" />
            </button>

            <label class="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer border-b border-slate-50 dark:border-slate-700">
              <div class="flex items-center text-slate-700 dark:text-slate-200">
                <ArrowUpTrayIcon class="w-5 h-5 mr-3 text-green-500" />
                <span class="font-medium">导入备份恢复</span>
              </div>
              <input type="file" accept=".json" class="hidden" @change="handleImport" />
              <ChevronLeftIcon class="w-4 h-4 text-slate-300 dark:text-slate-600 rotate-180" />
            </label>

            <button 
              @click="clearAll"
              class="w-full flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <div class="flex items-center text-red-600">
                <TrashIcon class="w-5 h-5 mr-3" />
                <span class="font-medium">清除当前所有数据</span>
              </div>
              <ChevronLeftIcon class="w-4 h-4 text-slate-300 dark:text-slate-600 rotate-180" />
            </button>
          </div>
        </section>
      </div>
    </main>

    <!-- Footer Credit -->
    <footer class="p-8 text-center shrink-0">
      <span class="text-[9px] text-slate-300 dark:text-slate-600 font-bold uppercase tracking-[0.2em] leading-relaxed">
        Personal Memo System<br/>
        Focused on Self-Discipline & Experience
      </span>
    </footer>
  </div>
</template>
