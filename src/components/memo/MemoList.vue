<script setup lang="ts">
import { computed, onMounted, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useMemoStore } from '../../store/memo'
import { useSecurityStore } from '../../store/security'
import { CheckBadgeIcon, LockClosedIcon } from '@heroicons/vue/24/solid'

const revealedIds = ref<Set<string>>(new Set())
let observer: IntersectionObserver | null = null

onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = (entry.target as HTMLElement).dataset.id
        if (id) revealedIds.value.add(id)
      }
    })
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

  // 初始观察
  nextTick(() => {
    reObserve()
  })
})

const reObserve = () => {
  const items = document.querySelectorAll('.memo-list-item')
  items.forEach(el => observer?.observe(el))
}

const props = defineProps<{
  folderId?: string | null
  tagIds?: string[]
  searchQuery?: string
}>()

const router = useRouter()
const memoStore = useMemoStore()
const securityStore = useSecurityStore()

// 辅助函数：剥离 HTML 标签（终极原子级去标版）
const stripHtml = (html: string) => {
  if (!html) return ''
  
  // 第一步：利用 DOMParser 提取正常内容
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const scripts = doc.querySelectorAll('script, style, xml, Head')
  scripts.forEach(s => s.remove())
  let text = doc.body.textContent || doc.body.innerText || ''
  
  // 第二步：暴力熔断——针对残留的 HTML 源码进行正则强效清理
  text = text.replace(/<[^>]*>/g, '') // 移除所有标签
  text = text.replace(/&[a-z0-9#]+;/gi, ' ') // 移除所有 HTML 实体（如 &nbsp;）转为空格

  // 第三步：深度清理不间断空格及多余空白
  return text.replace(/\xA0/g, ' ').replace(/\s+/g, ' ').trim()
}

// 采用更稳健的非正则替换方案，仅高亮第一次出现的关键词
const highlightFirstMatch = (text: string, query: string) => {
  if (!query || !text || query.trim() === '') return text
  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const index = lowerText.indexOf(lowerQuery)
  
  if (index === -1) return text
  
  const before = text.slice(0, index)
  const match = text.slice(index, index + query.length)
  const after = text.slice(index + query.length)
  
  return `${before}<span class="bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-200 rounded-sm font-bold">${match}</span>${after}`
}

// 核心计算属性：处理筛选与高亮数据
const memosWithHighlight = computed(() => {
  const query = props.searchQuery?.trim() || ''
  
  let list = memoStore.memos

  if (props.folderId && props.folderId !== 'all') {
    list = list.filter(m => m.folderId === props.folderId)
  }

  if (props.tagIds && props.tagIds.length > 0) {
    list = list.filter(m => 
      props.tagIds!.every(tagId => m.tagIds?.includes(tagId))
    )
  }

  if (query) {
    const q = query.toLowerCase()
    list = list.filter(m => {
      // 如果笔记已加锁，搜索时仅匹配标题，保护正文隐私
      const pureTitle = m.title || '无标题记录'
      const pureText = m.isLocked ? '' : stripHtml(m.content).toLowerCase()
      return pureTitle.toLowerCase().includes(q) || pureText.includes(q)
    })
  }

  // 映射最终渲染数据
  return [...list]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map(m => {
      const isLocked = m.isLocked
      const pureTitle = isLocked ? '********' : (m.title || '无标题记录')
      const summaryText = isLocked ? '记录内容已锁定，请输入密码查阅' : (stripHtml(m.content) || '无内容')
      const clippedSummary = summaryText.slice(0, 50).replace(/\n/g, ' ') + (summaryText.length > 50 ? '...' : '')
      
      return {
        ...m,
        highlightedTitle: query && !isLocked ? highlightFirstMatch(pureTitle, query) : pureTitle,
        highlightedSummary: query && !isLocked ? highlightFirstMatch(clippedSummary, query) : clippedSummary,
        isMasked: isLocked
      }
    })
})

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const today = new Date()
  const isToday = date.getDate() === today.getDate() &&
                   date.getMonth() === today.getMonth() &&
                   date.getFullYear() === today.getFullYear()
  if (isToday) return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  return `${date.getMonth() + 1}/${date.getDate()}`
}

const openMemo = (id: string, isMasked: boolean) => {
  if (isMasked) {
    securityStore.requestUnlock(id)
  } else {
    router.push(`/memo/${id}`)
  }
}

const handleQuickCheckIn = (id: string, e: Event) => {
  e.stopPropagation()
  memoStore.checkIn(id)
}
</script>

<template>
  <div class="flex flex-col space-y-3 pb-24 min-h-[50vh]">
    <div v-if="memosWithHighlight.length === 0" class="text-center py-24 px-10 text-slate-400">
      <div class="mb-4 text-slate-200">
        <CheckBadgeIcon class="w-16 h-16 mx-auto opacity-20" />
      </div>
      <div class="text-sm font-bold opacity-60">未找到符合条件的记录</div>
    </div>
    
    <TransitionGroup 
      name="list"
      @after-enter="reObserve"
    >
      <div 
        v-for="memo in memosWithHighlight" 
        :key="memo.id"
        :data-id="memo.id"
        @click="openMemo(memo.id, memo.isMasked)"
        :class="[
          'memo-list-item bg-white dark:bg-slate-800 p-5 rounded-[2.5rem] ios-card border transition-all flex items-center justify-between group reveal-init',
          revealedIds.has(memo.id) ? 'reveal-active' : '',
          memo.isMasked ? 'border-amber-100 dark:border-amber-900/30 bg-amber-50/10' : 'border-slate-100 dark:border-slate-700/50 hover:border-blue-400/30'
        ]"
      >
        <div class="flex-1 overflow-hidden pr-4">
          <div class="flex items-center space-x-2 mb-1.5">
             <div v-if="memo.isTask" class="bg-blue-600 w-1.5 h-1.5 rounded-full animate-pulse"></div>
             <LockClosedIcon v-if="memo.isMasked" class="w-4 h-4 text-amber-500 shrink-0" />
             <h3 
              class="font-black text-slate-800 dark:text-white text-lg tracking-tight truncate"
              v-html="memo.highlightedTitle"
             ></h3>
          </div>
          <div 
            class="text-slate-400 dark:text-slate-500 text-sm truncate leading-relaxed"
            v-html="memo.highlightedSummary"
          ></div>
          
          <div class="mt-3 flex items-center justify-between">
            <span class="text-slate-300 dark:text-slate-600 text-[10px] font-bold uppercase tracking-widest">
              {{ formatDate(memo.updatedAt) }}
            </span>
            <div v-if="memo.tagIds?.length && !memo.isMasked" class="flex space-x-1">
               <div v-for="tagId in memo.tagIds.slice(0, 3)" :key="tagId" class="w-1 h-1 bg-blue-500/40 rounded-full"></div>
            </div>
          </div>
        </div>

        <div v-if="memo.isTask && !memo.isMasked" class="shrink-0 flex flex-col items-center ml-2 border-l border-slate-50 dark:border-white/5 pl-4">
          <button @click="handleQuickCheckIn(memo.id, $event)" class="w-14 h-14 bg-slate-50 dark:bg-slate-700/30 rounded-2xl flex flex-col items-center justify-center hover:bg-blue-600 hover:text-white transition-all active:scale-90">
            <span class="text-[10px] font-black uppercase tracking-tighter mb-1 leading-none">打卡</span>
            <span class="text-xs font-black">{{ Array.from(new Set(memo.checkInHistory)).length }}</span>
          </button>
        </div>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.list-enter-active, .list-leave-active { transition: all 0.3s var(--ios-easing); }
.list-enter-from { opacity: 0; transform: scale(0.9) translateY(30px); }
.list-leave-to { opacity: 0; transform: scale(0.9) translateY(-30px); }
:deep(mark) { background: transparent; color: inherit; }
</style>
