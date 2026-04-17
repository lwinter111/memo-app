<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ArrowDownTrayIcon,
  ArrowUpTrayIcon,
  ChartBarIcon,
  ChevronLeftIcon,
  FolderIcon,
  MoonIcon,
  SunIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'
import { useStorage } from '@vueuse/core'
import { useFolderStore } from '../store/folder'
import { useMemoStore } from '../store/memo'
import { useSecurityStore } from '../store/security'
import { useStatsStore } from '../store/stats'
import { useTagStore } from '../store/tag'
import {
  ChevronRightIcon,
  LockClosedIcon,
  ShieldCheckIcon,
} from '@heroicons/vue/24/solid'
import ActivityHeatmap from '../components/stats/ActivityHeatmap.vue'

const router = useRouter()
const memoStore = useMemoStore()
const folderStore = useFolderStore()
const tagStore = useTagStore()
const statsStore = useStatsStore()
const securityStore = useSecurityStore()

const isDark = useStorage('memo-app-dark-mode', false)
const newFolderName = ref('')

const screenClass = computed(() => ({
  'settings-screen--dark': isDark.value,
}))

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

const toggleDarkMode = () => {
  isDark.value = !isDark.value
  updateDarkMode()
}

const handleToggleSecurity = () => {
  if (securityStore.isEnabled) {
    if (confirm('确定要关闭隐私锁吗？这会清除当前 PIN。')) {
      securityStore.disableLock()
    }
    return
  }

  const pin = prompt('请设置 4 位数字 PIN：')
  if (pin && /^\d{4}$/.test(pin)) {
    securityStore.setPasscode(pin)
    alert('隐私锁已开启。')
  } else if (pin) {
    alert('PIN 格式不正确，请输入 4 位数字。')
  }
}

const exportData = () => {
  const data = {
    memos: memoStore.memos,
    folders: folderStore.folders,
    tags: tagStore.tags,
    stats: statsStore.stats,
    version: '1.4.0',
    exportDate: new Date().toISOString(),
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
  reader.onload = (loadEvent) => {
    try {
      const content = loadEvent.target?.result as string
      const data = JSON.parse(content)

      if (confirm('导入会覆盖当前所有本地数据，是否继续？')) {
        if (data.memos) memoStore.memos = data.memos
        if (data.folders) folderStore.folders = data.folders
        if (data.tags) tagStore.tags = data.tags
        if (data.stats) statsStore.stats = data.stats
        alert('数据导入成功。')
        router.push('/')
      }
    } catch {
      alert('备份文件格式无效。')
    } finally {
      target.value = ''
    }
  }

  reader.readAsText(file)
}

const clearAll = () => {
  if (!confirm('确定要清除所有本地数据吗？此操作不可撤销。')) return

  memoStore.memos = []
  folderStore.folders = []
  tagStore.tags = []
  statsStore.stats = {
    dailyGoal: 3,
    history: [],
  }
  securityStore.disableLock()

  alert('所有本地数据已清除。')
}

const createFolder = () => {
  const folder = folderStore.addFolder(newFolderName.value)
  if (folder) {
    newFolderName.value = ''
  }
}

const removeFolder = (id: string) => {
  if (confirm('删除文件夹后，相关备忘录会自动移动到“未分类”。是否继续？')) {
    folderStore.deleteFolder(id)
  }
}

const today = statsStore.todayStats()
</script>

<template>
  <div :class="['settings-screen', screenClass]">
    <header class="settings-header">
      <button @click="router.back()" class="back-button" aria-label="返回">
        <ChevronLeftIcon class="w-6 h-6" />
      </button>
      <h1 class="settings-title">设置</h1>
    </header>

    <main class="settings-content hide-scrollbar">
      <section class="section-block">
        <div class="section-heading">
          <ChartBarIcon class="w-4 h-4" />
          <span>今日概览</span>
        </div>

        <div class="warm-card">
          <div class="overview-row">
            <div>
              <div class="overview-value">{{ today.count }}</div>
              <div class="overview-label">今日新增记录</div>
            </div>
            <button @click="router.push('/stats/report')" class="pill-link">
              查看报表
              <ChevronRightIcon class="w-3 h-3" />
            </button>
          </div>

          <div class="divider"></div>
          <ActivityHeatmap />
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <ShieldCheckIcon class="w-4 h-4" />
          <span>隐私安全</span>
        </div>

        <div class="warm-card warm-card--list">
          <button @click="handleToggleSecurity" class="setting-row">
            <div class="setting-row__left">
              <span class="setting-icon setting-icon--amber">
                <LockClosedIcon class="w-4 h-4" />
              </span>
              <div>
                <div class="setting-row__title">本地应用锁</div>
                <div class="setting-row__desc">
                  {{ securityStore.isEnabled ? '已开启，查看锁定内容时需要输入 PIN。' : '未开启，仅提供本地访问保护。' }}
                </div>
              </div>
            </div>
            <div :class="['toggle-switch', securityStore.isEnabled ? 'toggle-switch--active' : '']">
              <div class="toggle-switch__dot"></div>
            </div>
          </button>
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <FolderIcon class="w-4 h-4" />
          <span>文件夹</span>
        </div>

        <div class="warm-card">
          <div class="folder-create-row">
            <input
              v-model="newFolderName"
              @keyup.enter="createFolder"
              type="text"
              placeholder="新建文件夹，例如：工作 / 学习"
              class="warm-input"
            />
            <button @click="createFolder" class="primary-button">添加</button>
          </div>

          <div class="folder-list">
            <div
              v-for="folder in folderStore.folders"
              :key="folder.id"
              class="folder-row"
            >
              <div class="folder-row__left">
                <span class="setting-icon">
                  <FolderIcon class="w-4 h-4" />
                </span>
                <div>
                  <div class="folder-row__title">{{ folder.name }}</div>
                  <div class="folder-row__meta">
                    {{ memoStore.memos.filter((memo) => memo.folderId === folder.id).length }} 条记录
                  </div>
                </div>
              </div>

              <button @click="removeFolder(folder.id)" class="ghost-delete-button">
                <TrashIcon class="w-4 h-4" />
              </button>
            </div>

            <div v-if="folderStore.folders.length === 0" class="empty-tip">
              还没有文件夹。创建后就可以在编辑页给备忘录归类。
            </div>
          </div>
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <component :is="isDark ? MoonIcon : SunIcon" class="w-4 h-4" />
          <span>外观</span>
        </div>

        <div class="warm-card warm-card--list">
          <button @click="toggleDarkMode" class="setting-row">
            <div class="setting-row__left">
              <span class="setting-icon setting-icon--amber">
                <component :is="isDark ? MoonIcon : SunIcon" class="w-4 h-4" />
              </span>
              <div>
                <div class="setting-row__title">外观模式</div>
                <div class="setting-row__desc">{{ isDark ? '当前为深色模式。' : '当前为浅色模式。' }}</div>
              </div>
            </div>
            <div :class="['toggle-switch', isDark ? 'toggle-switch--active' : '']">
              <div class="toggle-switch__dot"></div>
            </div>
          </button>
        </div>
      </section>

      <section class="section-block">
        <div class="section-heading">
          <ArrowDownTrayIcon class="w-4 h-4" />
          <span>数据管理</span>
        </div>

        <div class="warm-card warm-card--list">
          <button @click="exportData" class="setting-row setting-row--split">
            <div class="setting-row__left">
              <span class="setting-icon">
                <ArrowDownTrayIcon class="w-4 h-4" />
              </span>
              <div class="setting-row__title">导出完整备份</div>
            </div>
            <ChevronRightIcon class="w-4 h-4 setting-row__arrow" />
          </button>

          <label class="setting-row setting-row--split setting-row--label">
            <div class="setting-row__left">
              <span class="setting-icon">
                <ArrowUpTrayIcon class="w-4 h-4" />
              </span>
              <div class="setting-row__title">导入备份恢复</div>
            </div>
            <input type="file" accept=".json" class="hidden" @change="handleImport" />
            <ChevronRightIcon class="w-4 h-4 setting-row__arrow" />
          </label>

          <button @click="clearAll" class="setting-row setting-row--split setting-row--danger">
            <div class="setting-row__left">
              <span class="setting-icon setting-icon--danger">
                <TrashIcon class="w-4 h-4" />
              </span>
              <div class="setting-row__title">清除所有本地数据</div>
            </div>
            <ChevronRightIcon class="w-4 h-4 setting-row__arrow" />
          </button>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.settings-screen {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: linear-gradient(180deg, #fffdf7 0%, #fbf6e8 100%);
  color: #3b2d1f;
}

.settings-screen--dark {
  background: #0f172a;
  color: #e5e7eb;
}

.settings-header {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 1.05rem 1rem 0.95rem;
}

.back-button {
  width: 2.45rem;
  height: 2.45rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #72593a;
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(233, 214, 178, 0.9);
}

.settings-screen--dark .back-button {
  color: #e2e8f0;
  background: rgba(30, 41, 59, 0.88);
  border-color: rgba(148, 163, 184, 0.16);
}

.settings-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 900;
  color: #2f2418;
}

.settings-screen--dark .settings-title {
  color: #f8fafc;
}

.settings-content {
  flex: 1;
  overflow-y: auto;
  padding: 0.2rem 1rem 1.5rem;
}

.section-block + .section-block {
  margin-top: 1rem;
}

.section-heading {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin-bottom: 0.65rem;
  font-size: 0.78rem;
  font-weight: 800;
  color: #a17d47;
}

.settings-screen--dark .section-heading {
  color: #cbd5e1;
}

.warm-card {
  padding: 1rem;
  border-radius: 1.6rem;
  border: 1px solid rgba(234, 214, 178, 0.72);
  background: linear-gradient(180deg, rgba(255, 253, 245, 0.96), rgba(255, 246, 226, 0.94));
  box-shadow:
    0 16px 30px rgba(183, 143, 70, 0.08),
    inset 0 1px 0 rgba(255, 255, 255, 0.78);
}

.settings-screen--dark .warm-card {
  border-color: rgba(148, 163, 184, 0.14);
  background: linear-gradient(180deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.94));
  box-shadow: none;
}

.warm-card--list {
  padding: 0;
  overflow: hidden;
}

.overview-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.overview-value {
  font-size: 2rem;
  line-height: 1;
  font-weight: 900;
  color: #2f2418;
}

.overview-label {
  margin-top: 0.35rem;
  font-size: 0.82rem;
  color: #9b7b49;
}

.settings-screen--dark .overview-value {
  color: #f8fafc;
}

.settings-screen--dark .overview-label {
  color: #cbd5e1;
}

.pill-link {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.6rem 0.8rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 800;
  color: #fffdf7;
  background: linear-gradient(135deg, #d9a03c, #c78723);
}

.divider {
  height: 1px;
  margin: 1rem 0 0.95rem;
  background: rgba(230, 208, 170, 0.58);
}

.settings-screen--dark .divider {
  background: rgba(148, 163, 184, 0.12);
}

.setting-row {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem;
}

.setting-row + .setting-row {
  border-top: 1px solid rgba(230, 208, 170, 0.58);
}

.settings-screen--dark .setting-row + .setting-row {
  border-top-color: rgba(148, 163, 184, 0.12);
}

.setting-row__left {
  display: flex;
  align-items: center;
  gap: 0.8rem;
}

.setting-row__title {
  font-size: 0.92rem;
  font-weight: 800;
}

.setting-row__desc {
  margin-top: 0.2rem;
  font-size: 0.76rem;
  line-height: 1.55;
  color: #9f7f4c;
}

.settings-screen--dark .setting-row__desc {
  color: #cbd5e1;
}

.setting-row__arrow {
  color: #b69461;
}

.setting-icon {
  width: 2rem;
  height: 2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.9rem;
  color: #b17a16;
  background: rgba(253, 230, 138, 0.32);
}

.setting-icon--amber {
  color: #9a6809;
}

.setting-icon--danger {
  color: #dc2626;
  background: rgba(254, 226, 226, 0.9);
}

.toggle-switch {
  width: 2.8rem;
  height: 1.6rem;
  position: relative;
  border-radius: 999px;
  background: rgba(206, 188, 154, 0.85);
}

.toggle-switch__dot {
  position: absolute;
  top: 0.2rem;
  left: 0.2rem;
  width: 1.2rem;
  height: 1.2rem;
  border-radius: 999px;
  background: #fffdf7;
  transition: transform 0.22s ease;
}

.toggle-switch--active {
  background: linear-gradient(135deg, #d9a03c, #c78723);
}

.toggle-switch--active .toggle-switch__dot {
  transform: translateX(1.2rem);
}

.folder-create-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.warm-input {
  flex: 1;
  border: 1px solid rgba(227, 203, 160, 0.92);
  background: rgba(255, 255, 255, 0.78);
  border-radius: 1rem;
  padding: 0.88rem 0.95rem;
  color: inherit;
}

.settings-screen--dark .warm-input {
  background: rgba(15, 23, 42, 0.8);
  border-color: rgba(148, 163, 184, 0.14);
}

.primary-button {
  padding: 0.88rem 1rem;
  border-radius: 1rem;
  font-size: 0.84rem;
  font-weight: 800;
  color: #fffdf7;
  background: linear-gradient(135deg, #d9a03c, #c78723);
}

.folder-list {
  margin-top: 0.9rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.folder-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.9rem;
  border-radius: 1.2rem;
  background: rgba(255, 255, 255, 0.55);
}

.settings-screen--dark .folder-row {
  background: rgba(15, 23, 42, 0.62);
}

.folder-row__left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.folder-row__title {
  font-size: 0.9rem;
  font-weight: 800;
}

.folder-row__meta {
  margin-top: 0.18rem;
  font-size: 0.75rem;
  color: #9f7f4c;
}

.settings-screen--dark .folder-row__meta {
  color: #cbd5e1;
}

.ghost-delete-button {
  width: 2.2rem;
  height: 2.2rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  color: #c2410c;
  background: rgba(254, 226, 226, 0.78);
}

.empty-tip {
  padding: 1rem 0.2rem 0.2rem;
  text-align: center;
  font-size: 0.8rem;
  color: #a17d47;
}

.settings-screen--dark .empty-tip {
  color: #cbd5e1;
}

.setting-row--split {
  padding: 1rem;
}

.setting-row--label {
  cursor: pointer;
}

.setting-row--danger .setting-row__title {
  color: #dc2626;
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
