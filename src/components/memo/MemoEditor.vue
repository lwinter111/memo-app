<script setup lang="ts">
import { ref, onBeforeUnmount, watch, computed } from 'vue'
import { 
  ChevronLeftIcon, TrashIcon, TagIcon, 
  PlusIcon, XMarkIcon, BellIcon, FlagIcon, ClockIcon,
  LockOpenIcon as LockOpenIconOutline
} from '@heroicons/vue/24/outline'
import { 
  BellIcon as BellIconSolid, CheckCircleIcon, CalendarIcon,
  LockClosedIcon as LockClosedIconSolid 
} from '@heroicons/vue/24/solid'
import { watchDebounced, useStorage } from '@vueuse/core'
import { useMemoStore } from '../../store/memo'
import { useTagStore } from '../../store/tag'
import { useSecurityStore } from '../../store/security'
import Editor from '@tinymce/tinymce-vue'
import CheckInCalendar from '../common/CheckInCalendar.vue'

const props = defineProps<{
  memoId?: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
}>()

const memoStore = useMemoStore()
const tagStore = useTagStore()
const securityStore = useSecurityStore()
const isDark = useStorage('memo-app-dark-mode', false)

const title = ref('')
const content = ref('')
const currentId = ref<string | null>(props.memoId || null)
const folderId = ref<string | null>(null)
const selectedTagIds = ref<string[]>([])
const showTagSelector = ref(false)
const newTagName = ref('')
const reminderTime = ref<number | null>(null)
const reminderTriggered = ref(false)
const showReminderPicker = ref(false)

// 打卡任务系统相关状态
const isTask = ref(false)
const targetDays = ref(30)
const checkInHistory = ref<string[]>([])
const showCalendar = ref(false)
const isLocked = ref(false)

// 闹钟输入
const reminderInput = ref('')

// 为了确保 TinyMCE 重新加载皮肤和样式，给它加一个 key
const editorKey = computed(() => `editor-${isDark.value ? 'dark' : 'light'}-${isTask.value ? 'task' : 'memo'}`)

// 初始化
if (currentId.value) {
  const existingMemo = memoStore.getMemoById(currentId.value)
  if (existingMemo) {
    title.value = existingMemo.title
    content.value = existingMemo.content
    folderId.value = existingMemo.folderId
    selectedTagIds.value = [...(existingMemo.tagIds || [])]
    reminderTime.value = existingMemo.reminderTime || null
    reminderTriggered.value = existingMemo.reminderTriggered || false
    isTask.value = existingMemo.isTask || false
    targetDays.value = existingMemo.targetDays || 30
    checkInHistory.value = [...(existingMemo.checkInHistory || [])]
    isLocked.value = existingMemo.isLocked || false
    if (reminderTime.value) {
      const d = new Date(reminderTime.value)
      d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
      reminderInput.value = d.toISOString().slice(0, 16)
    }
  }
}

const saveMemo = () => {
  const t = title.value.trim()
  const c = content.value.trim()
  const pureText = c.replace(/<[^>]*>?/gm, '').trim()
  
  if (!t && !pureText && !isTask.value) {
    if (currentId.value) {
      memoStore.deleteMemo(currentId.value)
      currentId.value = null
    }
    return
  }
  
  const memoData = { 
    title: t, 
    content: c, 
    folderId: folderId.value,
    tagIds: selectedTagIds.value,
    reminderTime: reminderTime.value,
    reminderTriggered: reminderTriggered.value,
    isTask: isTask.value,
    targetDays: Number(targetDays.value),
    checkInHistory: checkInHistory.value,
    isLocked: isLocked.value
  }

  if (currentId.value) {
    memoStore.updateMemo(currentId.value, memoData)
  } else {
    const newMemo = memoStore.addMemo(memoData)
    currentId.value = newMemo.id
  }
}

const handleCheckIn = () => {
  if (!currentId.value) {
    saveMemo()
  }
  if (currentId.value) {
    memoStore.checkIn(currentId.value)
    const m = memoStore.getMemoById(currentId.value)
    if (m) {
      checkInHistory.value = [...m.checkInHistory]
    }
  }
}

const toggleLock = () => {
  if (!securityStore.isEnabled) {
    const pin = prompt('开启隐私锁前，请先设置 4 位解锁 PIN 码：')
    if (pin && /^\d{4}$/.test(pin)) {
      securityStore.setPasscode(pin)
      isLocked.value = true
      alert('PIN 码设置成功，此条备忘录已加锁。')
    } else if (pin) {
      alert('格式错误！请输入 4 位纯数字。')
    }
  } else {
    isLocked.value = !isLocked.value
  }
}

watch(reminderInput, (newVal) => {
  const newTime = newVal ? new Date(newVal).getTime() : null
  if (newTime !== reminderTime.value) {
     reminderTime.value = newTime
     reminderTriggered.value = false 
  }
})

watchDebounced(
  [title, content, selectedTagIds, reminderTime, isTask, targetDays, reminderTriggered, isLocked],
  () => { saveMemo() },
  { debounce: 1500, maxWait: 5000, deep: true }
)

const handleDelete = () => {
  if (currentId.value) memoStore.deleteMemo(currentId.value)
  emit('back')
}

onBeforeUnmount(() => { saveMemo() })

const goBack = () => {
  saveMemo()
  emit('back')
}

const addNewTag = () => {
  const name = newTagName.value.trim()
  if (name) {
    const tag = tagStore.addTag(name)
    if (!selectedTagIds.value.includes(tag.id)) selectedTagIds.value.push(tag.id)
    newTagName.value = ''
  }
}

const toggleTag = (id: string) => {
  const idx = selectedTagIds.value.indexOf(id)
  if (idx > -1) selectedTagIds.value.splice(idx, 1)
  else selectedTagIds.value.push(id)
}

const getTagName = (id: string) => tagStore.tags.find(t => t.id === id)?.name || ''

// 统计计算
const totalCheckInDays = computed(() => new Set(checkInHistory.value).size)
const startDate = computed(() => {
  if (checkInHistory.value.length === 0) return '尚未打卡'
  const sorted = [...checkInHistory.value].sort()
  return sorted[0]
})
const remainingDays = computed(() => Math.max(0, targetDays.value - totalCheckInDays.value))

const initOptions = ref({
  height: '100%',
  menubar: false,
  base_url: '/tinymce',
  suffix: '.min',
  license_key: 'gpl',
  plugins: ['advlist', 'autolink', 'lists', 'link', 'charmap', 'preview', 'searchreplace', 'visualblocks', 'code', 'fullscreen', 'insertdatetime', 'media', 'table', 'help', 'wordcount'],
  toolbar: 'undo redo | blocks | bold italic forecolor | alignleft aligncenter alignright alignjustify | bullist numlist outdent indent | removeformat | help',
  content_style: `body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto; font-size: 16px; line-height: 1.6; color: ${isDark.value ? '#e2e8f0' : '#334155'}; background-color: ${isDark.value ? '#0f172a' : '#ffffff'}; }`,
  language: 'zh_CN',
  placeholder: '在这里记录您的想法或目标细节...',
  skin: isDark.value ? 'oxide-dark' : 'oxide',
  content_css: isDark.value ? 'dark' : 'default',
  branding: false,
  promotion: false,
  mobile: { toolbar_mode: 'sliding', toolbar: 'undo redo | bold italic | bullist numlist | styles' }
})

watch(isDark, (val) => {
  initOptions.value.content_style = `body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto; font-size: 16px; line-height: 1.6; color: ${val ? '#e2e8f0' : '#334155'}; background-color: ${val ? '#0f172a' : '#ffffff'}; }`
  initOptions.value.skin = val ? 'oxide-dark' : 'oxide'
  initOptions.value.content_css = val ? 'dark' : 'default'
})
</script>

<template>
  <div class="flex flex-col h-full bg-white dark:bg-slate-900 z-20 overflow-hidden transition-colors duration-300">
    <!-- Header -->
    <header class="px-3 py-2 flex items-center justify-between shrink-0 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700">
      <div class="flex items-center">
        <button @click="goBack" class="p-2 text-blue-600 dark:text-blue-400 font-bold hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-all">
          <ChevronLeftIcon class="w-6 h-6 stroke-2" />
        </button>
      </div>

      <div class="flex items-center space-x-1">
        <!-- 任务模式开关 -->
        <button 
          @click="isTask = !isTask"
          :class="[
            'p-2 rounded-xl transition-all',
            isTask ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
          ]"
        >
          <FlagIcon class="w-6 h-6" />
        </button>
        <button 
          @click="showReminderPicker = !showReminderPicker"
          :class="['p-2 rounded-xl transition-all', reminderTime ? 'bg-amber-100 text-amber-600' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700']"
        >
          <BellIconSolid v-if="reminderTime" class="w-6 h-6" />
          <BellIcon v-else class="w-6 h-6" />
        </button>
        <button 
          @click="showTagSelector = !showTagSelector"
          :class="['p-2 rounded-xl transition-all', showTagSelector ? 'bg-blue-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700']"
        >
          <TagIcon class="w-6 h-6" />
        </button>
        <button 
          @click="toggleLock"
          :class="[
            'p-2 rounded-xl transition-all',
            isLocked ? 'bg-amber-100 text-amber-600 shadow-md' : 'text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700'
          ]"
        >
          <LockClosedIconSolid v-if="isLocked" class="w-6 h-6" />
          <LockOpenIconOutline v-else class="w-6 h-6" />
        </button>
        <button v-if="currentId" @click="handleDelete" class="text-red-500 p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all">
          <TrashIcon class="w-6 h-6" />
        </button>
      </div>
    </header>

    <!-- 提醒选择器 (Collapse) -->
    <Transition name="slide-down">
      <div v-if="showReminderPicker" class="px-6 py-4 bg-amber-50 dark:bg-amber-900/10 border-b border-amber-100 dark:border-amber-900/20 flex flex-col space-y-2">
        <label class="text-[10px] font-black text-amber-600 uppercase tracking-widest leading-none">设定到期提醒</label>
        <div class="flex items-center space-x-2">
           <input type="datetime-local" v-model="reminderInput" class="flex-1 bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-900/50 rounded-xl px-3 py-2 text-sm outline-none dark:text-white"/>
           <button v-if="reminderTime" @click="reminderInput = ''" class="text-amber-600 p-2">重置</button>
        </div>
      </div>
    </Transition>

    <main class="flex-1 overflow-y-auto overflow-x-hidden hide-scrollbar flex flex-col">
      <!-- 任务激励展示区 (如果是任务模式) -->
      <section v-if="isTask" class="px-5 py-6 shrink-0">
        <div class="bg-gradient-to-br from-indigo-700 to-indigo-500 rounded-[2.5rem] p-6 text-white shadow-xl shadow-indigo-500/20 mb-6 relative overflow-hidden">
          <div class="relative z-10">
            <div class="flex items-center justify-between mb-6">
               <div class="flex flex-col">
                 <span class="text-[10px] uppercase font-black opacity-60 tracking-[0.2em] mb-1">正在坚持打卡</span>
                 <h2 class="text-3xl font-black italic truncate max-w-[200px]">{{ title || '待定目标' }}</h2>
               </div>
               <div class="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-md">
                  <CheckCircleIcon class="w-8 h-8 text-white animate-pulse" />
               </div>
            </div>

            <!-- 数据行 -->
            <div class="grid grid-cols-2 gap-4 mb-6">
              <div class="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                <div class="text-xs font-bold opacity-60 uppercase tracking-wider flex items-center mb-1">
                  <CalendarIcon class="w-3 h-3 mr-1" /> 始于
                </div>
                <div class="text-lg font-black">{{ startDate }}</div>
              </div>
              <div class="bg-white/10 rounded-2xl p-4 backdrop-blur-sm border border-white/10">
                <div class="text-xs font-bold opacity-60 uppercase tracking-wider flex items-center mb-1">
                  <ClockIcon class="w-3 h-3 mr-1" /> 已坚持
                </div>
                <div class="text-lg font-black">{{ totalCheckInDays }} <span class="text-xs font-bold opacity-60">天</span></div>
              </div>
            </div>

            <div class="flex items-end justify-between mb-6 px-1">
              <div>
                <div class="text-xs font-bold opacity-60 uppercase tracking-widest mb-1">目标还剩：{{ remainingDays }} 天</div>
                <div class="text-[10px] opacity-40 uppercase font-black tracking-[0.2em] italic">Keep Grinding!</div>
              </div>
              <button 
                @click="handleCheckIn" 
                class="px-8 py-3 bg-white text-indigo-700 font-black rounded-2xl active:scale-90 transition-transform scale-110 shadow-lg"
              >
                打卡 +1
              </button>
            </div>

            <!-- 进度条 -->
            <div class="w-full h-2 bg-white/10 rounded-full overflow-hidden">
               <div class="h-full bg-white transition-all duration-1000" :style="{ width: Math.min((totalCheckInDays/targetDays)*100, 100) + '%' }"></div>
            </div>
          </div>
          <!-- 光影装饰 -->
          <div class="absolute -right-10 -bottom-10 w-40 h-40 bg-white/10 blur-3xl rounded-full"></div>
        </div>

        <!-- 任务设置 -->
        <div class="flex items-center justify-between px-4 mb-6">
           <div class="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">目标设定</div>
           <select v-model="targetDays" class="bg-slate-100 dark:bg-slate-800 text-xs font-bold p-1 rounded-lg text-indigo-600 outline-none border-none">
              <option :value="7">7 天 (习惯养成)</option>
              <option :value="21">21 天 (塑造期)</option>
              <option :value="30">30 天 (巩固期)</option>
              <option :value="100">100 天 (蜕变期)</option>
           </select>
        </div>

        <!-- 可视化日历 -->
        <div class="mb-8">
           <CheckInCalendar :history="checkInHistory" />
        </div>
        
        <!-- 管理模式切换按钮 -->
        <div class="flex justify-center pb-4">
           <button @click="showCalendar = !showCalendar" class="text-[10px] font-black uppercase text-slate-300 tracking-[0.2em] hover:text-indigo-500 transition-colors">
              {{ showCalendar ? '收起详情编辑' : '编辑目标详情' }}
           </button>
        </div>
      </section>

      <!-- 编辑区及富文本 -->
      <div v-if="!isTask || showCalendar" class="flex-1 flex flex-col min-h-0">
        <div class="px-6 py-4 space-y-4 shrink-0">
          <input 
            type="text" 
            v-model="title"
            placeholder="输入标题"
            class="text-2xl font-black text-slate-800 dark:text-white placeholder-slate-200 dark:placeholder-slate-800 outline-none w-full bg-transparent border-none"
          />
          
          <!-- 已选标签预览 -->
          <div v-if="selectedTagIds.length > 0" class="flex flex-wrap gap-1.5 pt-1">
            <div v-for="id in selectedTagIds" :key="id" class="bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 px-2.5 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center">
              {{ getTagName(id) }}
              <button @click="toggleTag(id)" class="ml-1 opacity-50 hover:opacity-100"><XMarkIcon class="w-3 h-3" /></button>
            </div>
          </div>
        </div>

        <!-- 富文本核心 -->
        <div class="flex-1 border-t border-slate-50 dark:border-slate-800 bg-white dark:bg-slate-900">
          <Editor 
            :key="editorKey"
            v-model="content" 
            tinymce-script-src="/tinymce/tinymce.min.js" 
            license-key="gpl" 
            :init="initOptions" 
          />
        </div>
      </div>
    </main>

    <!-- 标签选择器 (Collapse) -->
    <Transition name="slide-down">
      <div v-if="showTagSelector" class="absolute top-[52px] left-0 right-0 z-[60] px-6 py-4 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shadow-xl rounded-b-[2rem]">
        <div class="flex items-center space-x-2 mb-4">
          <input v-model="newTagName" @keyup.enter="addNewTag" type="text" placeholder="新建标签..." class="flex-1 bg-slate-50 dark:bg-slate-700 border-none rounded-xl px-3 py-2 text-sm outline-none dark:text-white"/>
          <button @click="addNewTag" class="bg-blue-600 text-white p-2 rounded-xl"><PlusIcon class="w-5 h-5" /></button>
        </div>
        <div class="flex flex-wrap gap-2 max-h-40 overflow-y-auto hide-scrollbar">
          <button v-for="tag in tagStore.tags" :key="tag.id" @click="toggleTag(tag.id)" :class="['px-3 py-1.5 rounded-xl text-xs font-bold border transition-all', selectedTagIds.includes(tag.id) ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-700 text-slate-500 border-transparent']">
            {{ tag.name }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.hide-scrollbar::-webkit-scrollbar { display: none; }
.hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.slide-down-enter-active,
.slide-down-leave-active { transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); }
.slide-down-enter-from,
.slide-down-leave-to { opacity: 0; transform: translateY(-20px); }

:deep(.tox-tinymce) { border: none !important; height: 100% !important; min-height: 400px; }
</style>
