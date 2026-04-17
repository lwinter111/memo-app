<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  BellIcon,
  ChevronLeftIcon,
  ClockIcon,
  FlagIcon,
  LockOpenIcon as LockOpenIconOutline,
  PlusIcon,
  TagIcon,
  TrashIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'
import {
  BellIcon as BellIconSolid,
  CalendarIcon,
  CheckCircleIcon,
  LockClosedIcon as LockClosedIconSolid,
} from '@heroicons/vue/24/solid'
import { useStorage, watchDebounced } from '@vueuse/core'
import Editor from '@tinymce/tinymce-vue'
import { useFolderStore } from '../../store/folder'
import { useMemoStore } from '../../store/memo'
import { useSecurityStore } from '../../store/security'
import { useTagStore } from '../../store/tag'
import { getTodayLocalDate } from '../../utils/date'
import CheckInCalendar from '../common/CheckInCalendar.vue'

const props = defineProps<{
  memoId?: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
}>()

const router = useRouter()
const memoStore = useMemoStore()
const folderStore = useFolderStore()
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
const isTask = ref(false)
const targetDays = ref(30)
const targetDaysInput = ref('30')
const checkInHistory = ref<string[]>([])
const showDetailsEditor = ref(false)
const isLocked = ref(false)
const reminderInput = ref('')
const checkInFeedback = ref('')
const checkInFeedbackTone = ref<'success' | 'info'>('success')

let feedbackTimer: number | null = null

const editorKey = computed(
  () => `editor-${isDark.value ? 'dark' : 'light'}-${isTask.value ? 'task' : 'memo'}`
)

const folderSelectValue = computed({
  get: () => folderId.value ?? '',
  set: (value: string) => {
    folderId.value = value || null
  },
})

const safeTargetDays = computed(() => Math.max(1, Number(targetDays.value) || 1))
const totalCheckInDays = computed(() => new Set(checkInHistory.value).size)
const remainingDays = computed(() => Math.max(0, safeTargetDays.value - totalCheckInDays.value))
const progressPercent = computed(() =>
  Math.min((totalCheckInDays.value / safeTargetDays.value) * 100, 100)
)
const startDate = computed(() => {
  if (checkInHistory.value.length === 0) return '还未开始'
  const sorted = [...checkInHistory.value].sort()
  return sorted[0]
})
const hasCheckedInToday = computed(() => checkInHistory.value.includes(getTodayLocalDate()))
const hasFolders = computed(() => folderStore.folders.length > 0)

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
    targetDaysInput.value = String(existingMemo.targetDays || 30)
    checkInHistory.value = [...(existingMemo.checkInHistory || [])]
    isLocked.value = existingMemo.isLocked || false

    if (reminderTime.value) {
      const date = new Date(reminderTime.value)
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
      reminderInput.value = date.toISOString().slice(0, 16)
    }
  }
}

const sanitizeTargetDays = (value: string) => {
  const parsed = Number.parseInt(value, 10)
  if (Number.isNaN(parsed)) return 1
  return Math.min(999, Math.max(1, parsed))
}

const saveMemo = () => {
  const trimmedTitle = title.value.trim()
  const trimmedContent = content.value.trim()
  const pureText = trimmedContent.replace(/<[^>]*>?/gm, '').trim()

  if (!trimmedTitle && !pureText && !isTask.value) {
    if (currentId.value) {
      memoStore.deleteMemo(currentId.value)
      currentId.value = null
    }
    return
  }

  const memoData = {
    title: trimmedTitle,
    content: trimmedContent,
    folderId: folderId.value,
    tagIds: selectedTagIds.value,
    reminderTime: reminderTime.value,
    reminderTriggered: reminderTriggered.value,
    isTask: isTask.value,
    targetDays: safeTargetDays.value,
    checkInHistory: checkInHistory.value,
    isLocked: isLocked.value,
  }

  if (currentId.value) {
    memoStore.updateMemo(currentId.value, memoData)
  } else {
    const newMemo = memoStore.addMemo(memoData)
    currentId.value = newMemo.id
  }
}

const showFeedback = (message: string, tone: 'success' | 'info') => {
  checkInFeedback.value = message
  checkInFeedbackTone.value = tone

  if (feedbackTimer) {
    window.clearTimeout(feedbackTimer)
  }

  feedbackTimer = window.setTimeout(() => {
    checkInFeedback.value = ''
    feedbackTimer = null
  }, 1800)
}

const handleCheckIn = () => {
  if (!currentId.value) saveMemo()
  if (!currentId.value) return

  const result = memoStore.checkIn(currentId.value)
  const latestMemo = memoStore.getMemoById(currentId.value)
  if (latestMemo) {
    checkInHistory.value = [...latestMemo.checkInHistory]
  }

  if (result === 'added') {
    showFeedback('今天打卡成功，继续保持。', 'success')
    return
  }

  if (result === 'already') {
    showFeedback('今天已经打过卡了。', 'info')
  }
}

const toggleLock = () => {
  if (!securityStore.isEnabled) {
    const pin = prompt('开启隐私锁前，请先设置 4 位数字 PIN：')
    if (pin && /^\d{4}$/.test(pin)) {
      securityStore.setPasscode(pin)
      isLocked.value = true
      alert('PIN 设置成功，这条备忘录已上锁。')
    } else if (pin) {
      alert('PIN 格式不正确，请输入 4 位数字。')
    }
    return
  }

  isLocked.value = !isLocked.value
}

const goBack = () => {
  saveMemo()
  emit('back')
}

const handleDelete = () => {
  if (currentId.value) {
    memoStore.deleteMemo(currentId.value)
  }
  emit('back')
}

const addNewTag = () => {
  const name = newTagName.value.trim()
  if (!name) return

  const tag = tagStore.addTag(name)
  if (tag && !selectedTagIds.value.includes(tag.id)) {
    selectedTagIds.value.push(tag.id)
  }
  newTagName.value = ''
}

const toggleTag = (id: string) => {
  const index = selectedTagIds.value.indexOf(id)
  if (index > -1) {
    selectedTagIds.value.splice(index, 1)
  } else {
    selectedTagIds.value.push(id)
  }
}

const getTagName = (id: string) => tagStore.tags.find((tag) => tag.id === id)?.name || ''

watch(reminderInput, (newValue) => {
  const nextTime = newValue ? new Date(newValue).getTime() : null
  if (nextTime !== reminderTime.value) {
    reminderTime.value = nextTime
    reminderTriggered.value = false
  }
})

watch(targetDaysInput, (value) => {
  targetDays.value = sanitizeTargetDays(value)
})

watch(
  () => folderStore.folders.map((folder) => folder.id),
  (folderIds) => {
    if (folderId.value && !folderIds.includes(folderId.value)) {
      folderId.value = null
    }
  }
)

watchDebounced(
  [title, content, folderId, selectedTagIds, reminderTime, isTask, targetDays, reminderTriggered, isLocked],
  saveMemo,
  { debounce: 1200, maxWait: 4000, deep: true }
)

onBeforeUnmount(() => {
  if (feedbackTimer) {
    window.clearTimeout(feedbackTimer)
  }
  saveMemo()
})

const getEditorContentStyle = (dark: boolean) => `
  body {
    font-family: "Georgia", "PingFang SC", "Microsoft YaHei", serif;
    font-size: 17px;
    line-height: 1.9;
    letter-spacing: 0.01em;
    color: ${dark ? '#e5e7eb' : '#3d3121'};
    background-color: ${dark ? '#111827' : '#fffdf7'};
    padding: 16px 18px 40px;
  }
  p { margin: 0 0 1em; }
  strong, b {
    font-weight: 900;
    color: ${dark ? '#fff8dc' : '#2c1f11'};
  }
  h1, h2, h3 {
    line-height: 1.35;
    color: ${dark ? '#fff8dc' : '#2c1f11'};
    margin: 0 0 0.7em;
  }
  h1 {
    font-size: 2rem;
    font-weight: 700;
  }
  h2 {
    font-size: 1.6rem;
    font-weight: 700;
  }
  h3 {
    font-size: 1.28rem;
    font-weight: 700;
  }
  .inline-heading-1,
  .inline-heading-2,
  .inline-heading-3 {
    color: ${dark ? '#fff8dc' : '#2c1f11'};
    font-weight: 700;
  }
  .inline-heading-1 {
    font-size: 1.75em;
  }
  .inline-heading-2 {
    font-size: 1.45em;
  }
  .inline-heading-3 {
    font-size: 1.2em;
  }
  blockquote {
    margin: 1em 0;
    padding-left: 1em;
    border-left: 3px solid ${dark ? '#f59e0b' : '#d97706'};
    color: ${dark ? '#fcd34d' : '#a16207'};
  }
`

const registerBlockButtons = (editor: any) => {
  const headingFormats = ['inlineHeadingOne', 'inlineHeadingTwo', 'inlineHeadingThree']

  const clearInlineHeadings = () => {
    headingFormats.forEach((formatName) => {
      editor.formatter.remove(formatName)
    })
  }

  editor.ui.registry.addToggleButton('paragraphBlock', {
    text: '正文',
    onAction: () => {
      clearInlineHeadings()
    },
    onSetup: (api: any) => {
      const handler = () => {
        const hasHeading = headingFormats.some((formatName) => editor.formatter.match(formatName))
        api.setActive(!hasHeading)
      }

      editor.on('NodeChange', handler)
      return () => editor.off('NodeChange', handler)
    },
  })

  const createToggle = (name: string, label: string, formatName: string) => {
    editor.ui.registry.addToggleButton(name, {
      text: label,
      onAction: () => {
        const isActive = editor.formatter.match(formatName)

        clearInlineHeadings()
        if (!isActive) {
          editor.formatter.apply(formatName)
        }
      },
      onSetup: (api: any) => {
        const handler = () => {
          api.setActive(editor.formatter.match(formatName))
        }

        editor.on('NodeChange', handler)
        return () => editor.off('NodeChange', handler)
      },
    })
  }

  createToggle('headingOne', '标题1', 'inlineHeadingOne')
  createToggle('headingTwo', '标题2', 'inlineHeadingTwo')
  createToggle('headingThree', '标题3', 'inlineHeadingThree')
}

const initOptions = ref({
  height: '100%',
  menubar: false,
  base_url: '/tinymce',
  suffix: '.min',
  license_key: 'gpl',
  plugins: ['advlist', 'autolink', 'lists', 'link', 'charmap', 'preview', 'searchreplace', 'visualblocks', 'code', 'fullscreen', 'insertdatetime', 'media', 'table', 'help', 'wordcount'],
  toolbar: 'undo redo | paragraphBlock headingOne headingTwo headingThree | bold italic underline forecolor backcolor | removeformat | bullist numlist',
  toolbar_mode: 'wrap',
  toolbar_sticky: true,
  toolbar_sticky_offset: 60,
  quickbars_selection_toolbar: false,
  quickbars_insert_toolbar: false,
  forced_root_block: 'p',
  formats: {
    inlineHeadingOne: { inline: 'span', classes: 'inline-heading-1' },
    inlineHeadingTwo: { inline: 'span', classes: 'inline-heading-2' },
    inlineHeadingThree: { inline: 'span', classes: 'inline-heading-3' },
  },
  setup: registerBlockButtons,
  content_style: getEditorContentStyle(isDark.value),
  language: 'zh_CN',
  placeholder: '在这里写下你的想法、计划或今天最想记住的事情...',
  skin: isDark.value ? 'oxide-dark' : 'oxide',
  content_css: isDark.value ? 'dark' : 'default',
  branding: false,
  promotion: false,
  statusbar: false,
  mobile: {
    toolbar_mode: 'wrap',
    toolbar: 'undo redo | paragraphBlock headingOne headingTwo headingThree | bold italic underline forecolor backcolor | removeformat | bullist numlist',
  },
})

watch(isDark, (value) => {
  initOptions.value.content_style = getEditorContentStyle(value)
  initOptions.value.skin = value ? 'oxide-dark' : 'oxide'
  initOptions.value.content_css = value ? 'dark' : 'default'
})
</script>

<template>
  <div class="memo-editor-shell">
    <header class="memo-editor-header">
      <button @click="goBack" class="header-icon-button" aria-label="返回">
        <ChevronLeftIcon class="w-6 h-6 stroke-2" />
      </button>

      <div class="header-actions">
        <button
          @click="isTask = !isTask"
          :class="['header-icon-button', isTask ? 'header-icon-button--active header-icon-button--warm' : '']"
          title="打卡模式"
        >
          <FlagIcon class="w-5 h-5" />
        </button>
        <button
          @click="showReminderPicker = !showReminderPicker"
          :class="['header-icon-button', reminderTime ? 'header-icon-button--active' : '']"
          title="提醒"
        >
          <BellIconSolid v-if="reminderTime" class="w-5 h-5" />
          <BellIcon v-else class="w-5 h-5" />
        </button>
        <button
          @click="showTagSelector = !showTagSelector"
          :class="['header-icon-button', showTagSelector ? 'header-icon-button--active' : '']"
          title="标签"
        >
          <TagIcon class="w-5 h-5" />
        </button>
        <button
          @click="toggleLock"
          :class="['header-icon-button', isLocked ? 'header-icon-button--active header-icon-button--amber' : '']"
          title="隐私锁"
        >
          <LockClosedIconSolid v-if="isLocked" class="w-5 h-5" />
          <LockOpenIconOutline v-else class="w-5 h-5" />
        </button>
        <button
          v-if="currentId"
          @click="handleDelete"
          class="header-icon-button header-icon-button--danger"
          title="删除"
        >
          <TrashIcon class="w-5 h-5" />
        </button>
      </div>
    </header>

    <Transition name="slide-down">
      <div v-if="showReminderPicker" class="floating-panel reminder-panel">
        <label class="floating-panel__label">提醒时间</label>
        <div class="floating-row">
          <input
            type="datetime-local"
            v-model="reminderInput"
            class="panel-input"
          />
          <button v-if="reminderTime" @click="reminderInput = ''" class="panel-reset-button">清空</button>
        </div>
      </div>
    </Transition>

    <main class="editor-scroll hide-scrollbar">
      <section v-if="isTask" class="task-hero-wrap">
        <div class="task-hero-card">
          <div class="task-hero-card__shine"></div>
          <div class="task-hero-card__top">
            <div>
              <div class="task-hero-card__eyebrow">当前打卡目标</div>
              <h2 class="task-hero-card__title">{{ title || '给今天一个小目标' }}</h2>
            </div>
            <div class="task-hero-card__badge">
              <CheckCircleIcon class="w-8 h-8" />
            </div>
          </div>

          <div class="task-stats-grid">
            <div class="task-stat-box">
              <div class="task-stat-box__label">
                <CalendarIcon class="w-3.5 h-3.5" />
                开始于
              </div>
              <div class="task-stat-box__value">{{ startDate }}</div>
            </div>
            <div class="task-stat-box">
              <div class="task-stat-box__label">
                <ClockIcon class="w-3.5 h-3.5" />
                已坚持
              </div>
              <div class="task-stat-box__value">{{ totalCheckInDays }} 天</div>
            </div>
          </div>

          <div class="task-action-row">
            <div>
              <div class="task-remaining">距离目标还剩 {{ remainingDays }} 天</div>
              <div class="task-encourage">
                {{ hasCheckedInToday ? '今天已经完成打卡了。' : '每天前进一点点，也是在积累。' }}
              </div>
            </div>

            <button
              @click="handleCheckIn"
              :class="['task-checkin-button', hasCheckedInToday ? 'task-checkin-button--done' : '']"
            >
              <span class="task-checkin-button__main">{{ hasCheckedInToday ? '今日已打卡' : '立即打卡' }}</span>
              <span class="task-checkin-button__sub">{{ hasCheckedInToday ? '明天继续' : '+1 进度' }}</span>
            </button>
          </div>

          <Transition name="fade-up">
            <div
              v-if="checkInFeedback"
              :class="['checkin-feedback', checkInFeedbackTone === 'success' ? 'checkin-feedback--success' : 'checkin-feedback--info']"
            >
              {{ checkInFeedback }}
            </div>
          </Transition>

          <div class="task-progress-track">
            <div class="task-progress-fill" :style="{ width: `${progressPercent}%` }"></div>
          </div>
        </div>

        <div class="target-settings-card">
          <div class="target-settings-card__header">
            <div class="target-settings-card__title">目标设定</div>
            <div class="target-settings-card__hint">支持自定义天数</div>
          </div>

          <div class="target-settings-row">
            <input
              v-model="targetDaysInput"
              type="number"
              min="1"
              max="999"
              class="target-days-input"
            />
            <span class="target-days-unit">天</span>
          </div>
        </div>

        <div class="calendar-wrap">
          <CheckInCalendar :history="checkInHistory" />
        </div>

        <div class="details-toggle-row">
          <button @click="showDetailsEditor = !showDetailsEditor" class="toggle-editor-button">
            {{ showDetailsEditor ? '收起正文编辑' : '展开正文编辑' }}
          </button>
        </div>
      </section>

      <section v-if="!isTask || showDetailsEditor" class="editor-content-wrap">
        <div class="memo-title-panel">
          <input
            type="text"
            v-model="title"
            placeholder="输入标题"
            class="memo-title-input"
          />

          <div class="meta-grid">
            <div class="meta-field">
              <span class="meta-field__label">文件夹归类</span>

              <template v-if="hasFolders">
                <select v-model="folderSelectValue" class="memo-folder-select">
                  <option value="">未分类</option>
                  <option v-for="folder in folderStore.folders" :key="folder.id" :value="folder.id">
                    {{ folder.name }}
                  </option>
                </select>
                <div class="meta-field__hint">可选，用来把这条备忘录归到你自己建的文件夹里。</div>
              </template>

              <div v-else class="folder-empty-card">
                <button @click="router.push('/settings')" class="folder-empty-card__button">
                  新建文件夹
                </button>
              </div>
            </div>
          </div>

          <div v-if="selectedTagIds.length > 0" class="selected-tag-wrap">
            <div
              v-for="id in selectedTagIds"
              :key="id"
              class="selected-tag-chip"
            >
              {{ getTagName(id) }}
              <button @click="toggleTag(id)" class="selected-tag-chip__remove">
                <XMarkIcon class="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        <div class="editor-panel">
          <Editor
            :key="editorKey"
            v-model="content"
            tinymce-script-src="/tinymce/tinymce.min.js"
            license-key="gpl"
            :init="initOptions"
          />
        </div>
      </section>
    </main>

    <Transition name="slide-down">
      <div v-if="showTagSelector" class="floating-panel tag-panel">
        <div class="floating-row floating-row--top">
          <input
            v-model="newTagName"
            @keyup.enter="addNewTag"
            type="text"
            placeholder="新建标签"
            class="panel-input"
          />
          <button @click="addNewTag" class="panel-add-button">
            <PlusIcon class="w-5 h-5" />
          </button>
        </div>
        <div class="tag-list-wrap">
          <button
            v-for="tag in tagStore.tags"
            :key="tag.id"
            @click="toggleTag(tag.id)"
            :class="['tag-chip-button', selectedTagIds.includes(tag.id) ? 'tag-chip-button--active' : '']"
          >
            {{ tag.name }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.memo-editor-shell {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: linear-gradient(180deg, #fffdf7 0%, #fbf6e8 100%);
  color: #3d3121;
}

.dark .memo-editor-shell {
  background: #0f172a;
  color: #e5e7eb;
}

.memo-editor-header {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.7rem 0.85rem;
  background: rgba(255, 252, 244, 0.92);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(234, 179, 8, 0.08);
}

.dark .memo-editor-header {
  background: rgba(15, 23, 42, 0.92);
  border-bottom-color: rgba(148, 163, 184, 0.08);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.2rem;
}

.header-icon-button {
  width: 2.6rem;
  height: 2.6rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.95rem;
  color: #8a6b33;
  background: rgba(255, 248, 228, 0.7);
  transition: all 0.25s ease;
}

.header-icon-button:hover {
  transform: translateY(-1px);
  background: rgba(254, 243, 199, 0.9);
}

.header-icon-button--active {
  color: #fffef8;
  background: linear-gradient(135deg, #d97706, #f59e0b);
  box-shadow: 0 10px 20px rgba(217, 119, 6, 0.22);
}

.header-icon-button--warm {
  background: linear-gradient(135deg, #eab308, #f59e0b);
}

.header-icon-button--amber {
  background: linear-gradient(135deg, #f59e0b, #d97706);
}

.header-icon-button--danger {
  color: #ef4444;
}

.floating-panel {
  margin: 0 1rem 0.8rem;
  padding: 1rem;
  border-radius: 1.5rem;
  background: rgba(255, 250, 235, 0.94);
  border: 1px solid rgba(251, 191, 36, 0.15);
  box-shadow: 0 16px 30px rgba(186, 146, 70, 0.12);
}

.dark .floating-panel {
  background: rgba(15, 23, 42, 0.95);
  border-color: rgba(148, 163, 184, 0.12);
}

.floating-panel__label {
  display: inline-block;
  margin-bottom: 0.55rem;
  font-size: 0.72rem;
  font-weight: 900;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: #b45309;
}

.floating-row {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.floating-row--top {
  margin-bottom: 0.9rem;
}

.panel-input {
  flex: 1;
  border: 1px solid rgba(217, 119, 6, 0.16);
  background: rgba(255, 255, 255, 0.8);
  border-radius: 1rem;
  padding: 0.75rem 0.9rem;
  color: inherit;
}

.dark .panel-input {
  background: rgba(15, 23, 42, 0.8);
  border-color: rgba(148, 163, 184, 0.12);
}

.panel-reset-button,
.panel-add-button {
  border-radius: 1rem;
  padding: 0.75rem 0.85rem;
  font-weight: 800;
  color: #fffef8;
  background: linear-gradient(135deg, #d97706, #f59e0b);
}

.editor-scroll {
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.task-hero-wrap {
  padding: 1rem 1rem 0.55rem;
}

.task-hero-card {
  position: relative;
  overflow: hidden;
  padding: 1.35rem;
  border-radius: 2.2rem;
  background: linear-gradient(145deg, #f8d56a, #f4bc4f 58%, #e8aa38);
  color: #fffdf5;
  box-shadow: 0 26px 52px rgba(217, 119, 6, 0.24);
}

.task-hero-card__shine {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.2), transparent 38%),
    radial-gradient(circle at 85% 14%, rgba(255, 255, 255, 0.2), transparent 28%);
}

.task-hero-card__top,
.task-stats-grid,
.task-action-row,
.checkin-feedback,
.task-progress-track {
  position: relative;
  z-index: 1;
}

.task-hero-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.1rem;
}

.task-hero-card__eyebrow {
  font-size: 0.68rem;
  font-weight: 900;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  opacity: 0.84;
}

.task-hero-card__title {
  margin: 0.45rem 0 0;
  font-size: 2.2rem;
  line-height: 1.02;
  font-weight: 900;
  letter-spacing: -0.05em;
  text-shadow: 0 2px 10px rgba(120, 53, 15, 0.12);
}

.task-hero-card__badge {
  width: 4rem;
  height: 4rem;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
}

.task-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem;
  margin-bottom: 1.1rem;
}

.task-stat-box {
  padding: 1rem;
  border-radius: 1.4rem;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.task-stat-box__label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.74rem;
  font-weight: 800;
  opacity: 0.86;
}

.task-stat-box__value {
  margin-top: 0.45rem;
  font-size: 1.35rem;
  font-weight: 900;
}

.task-action-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.9rem;
}

.task-remaining {
  font-size: 0.95rem;
  font-weight: 900;
  letter-spacing: 0.04em;
}

.task-encourage {
  margin-top: 0.35rem;
  font-size: 0.78rem;
  opacity: 0.88;
}

.task-checkin-button {
  min-width: 8.4rem;
  padding: 1rem 1rem 0.95rem;
  border-radius: 1.55rem;
  background: rgba(255, 255, 255, 0.96);
  color: #b45309;
  box-shadow: 0 16px 28px rgba(120, 53, 15, 0.12);
}

.task-checkin-button--done {
  color: #7c5a19;
  background: rgba(255, 248, 220, 0.96);
}

.task-checkin-button__main {
  display: block;
  font-size: 1rem;
  font-weight: 900;
  line-height: 1;
}

.task-checkin-button__sub {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.78rem;
  font-weight: 800;
  opacity: 0.75;
}

.checkin-feedback {
  margin-bottom: 0.85rem;
  padding: 0.85rem 0.95rem;
  border-radius: 1rem;
  font-size: 0.84rem;
  font-weight: 800;
}

.checkin-feedback--success {
  color: #fffdf7;
  background: rgba(122, 75, 6, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.checkin-feedback--info {
  color: #fff7de;
  background: rgba(92, 64, 18, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.14);
}

.task-progress-track {
  height: 0.75rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.22);
  overflow: hidden;
}

.task-progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #fff7cc, #fffef8);
  box-shadow: 0 0 20px rgba(255, 255, 255, 0.5);
  transition: width 0.35s ease;
}

.target-settings-card,
.editor-content-wrap {
  margin-top: 1rem;
  border-radius: 1.6rem;
  background: rgba(255, 250, 235, 0.94);
  border: 1px solid rgba(245, 158, 11, 0.12);
}

.target-settings-card {
  padding: 1rem 1.1rem;
}

.target-settings-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.target-settings-card__title {
  font-size: 0.9rem;
  font-weight: 900;
  color: #8a6b33;
}

.target-settings-card__hint {
  font-size: 0.8rem;
  color: #b45309;
  font-weight: 700;
}

.target-settings-row {
  margin-top: 0.8rem;
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.target-days-input {
  width: 6rem;
  border: 1px solid rgba(217, 119, 6, 0.16);
  background: #fffef8;
  border-radius: 1rem;
  padding: 0.72rem 0.85rem;
  font-size: 1.2rem;
  font-weight: 900;
  color: #92400e;
}

.target-days-unit {
  font-size: 0.92rem;
  font-weight: 800;
  color: #92400e;
}

.calendar-wrap {
  margin-top: 1rem;
}

.details-toggle-row {
  display: flex;
  justify-content: center;
  padding: 0.95rem 0 0.2rem;
}

.toggle-editor-button {
  font-size: 0.76rem;
  font-weight: 900;
  color: #b45309;
}

.editor-content-wrap {
  margin: 0 1rem 1rem;
  overflow: hidden;
}

.memo-title-panel {
  padding: 1rem 1.1rem 0.8rem;
}

.memo-title-input {
  width: 100%;
  border: none;
  background: transparent;
  color: #3d3121;
  font-size: 2rem;
  font-weight: 900;
  letter-spacing: -0.05em;
}

.memo-title-input::placeholder {
  color: #d6c3a0;
}

.meta-grid {
  margin-top: 0.9rem;
}

.meta-field {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.meta-field__label {
  font-size: 0.76rem;
  font-weight: 900;
  color: #a16207;
}

.meta-field__hint {
  font-size: 0.76rem;
  line-height: 1.6;
  color: #b18b54;
}

.memo-folder-select {
  width: 100%;
  border: 1px solid rgba(217, 119, 6, 0.12);
  background: rgba(255, 255, 255, 0.84);
  border-radius: 1rem;
  padding: 0.82rem 0.9rem;
  color: #3d3121;
}

.folder-empty-card {
  display: flex;
  justify-content: flex-start;
  padding: 0.25rem 0 0;
  border-radius: 1rem;
}

.folder-empty-card__button {
  flex-shrink: 0;
  padding: 0.65rem 0.8rem;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 800;
  color: #fffdf7;
  background: linear-gradient(135deg, #d9a03c, #c78723);
}

.selected-tag-wrap {
  margin-top: 0.85rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.selected-tag-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.45rem 0.7rem;
  border-radius: 999px;
  background: rgba(254, 243, 199, 0.78);
  color: #a16207;
  font-size: 0.72rem;
  font-weight: 800;
}

.selected-tag-chip__remove {
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.editor-panel {
  min-height: 28rem;
  background: rgba(255, 255, 255, 0.72);
  border-top: 1px solid rgba(245, 158, 11, 0.08);
}

.tag-panel {
  position: absolute;
  top: 4rem;
  left: 0;
  right: 0;
  z-index: 40;
}

.tag-list-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 0.55rem;
}

.tag-chip-button {
  padding: 0.55rem 0.8rem;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  color: #8a6b33;
  font-size: 0.75rem;
  font-weight: 800;
}

.tag-chip-button--active {
  background: linear-gradient(135deg, #d97706, #f59e0b);
  color: #fffef8;
}

.slide-down-enter-active,
.slide-down-leave-active,
.fade-up-enter-active,
.fade-up-leave-active {
  transition: all 0.28s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

.fade-up-enter-from,
.fade-up-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

:deep(.tox-tinymce) {
  border: none !important;
  height: 100% !important;
  min-height: 420px;
}

:deep(.tox .tox-toolbar),
:deep(.tox .tox-toolbar__primary),
:deep(.tox .tox-toolbar__overflow) {
  background: #fff7e5 !important;
  border-bottom: 1px solid rgba(245, 158, 11, 0.12) !important;
}

:deep(.tox .tox-tbtn) {
  color: #7c5a19 !important;
}

:deep(.tox .tox-tbtn--enabled),
:deep(.tox .tox-tbtn--enabled:hover) {
  background: rgba(245, 158, 11, 0.14) !important;
}
</style>
