<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useFolderStore } from '../store/folder'
import { useTagStore } from '../store/tag'
import { useMemoStore } from '../store/memo'
import { 
  PlusIcon, MagnifyingGlassIcon, FunnelIcon, 
  Cog6ToothIcon, ClockIcon
} from '@heroicons/vue/24/outline'
import MemoList from '../components/memo/MemoList.vue'

const router = useRouter()
const folderStore = useFolderStore()
const tagStore = useTagStore()
const memoStore = useMemoStore()

const activeFolder = ref<string | null>(null)
const selectedTagIds = ref<string[]>([])
const searchQuery = ref('')
const showFilterPanel = ref(false)

const createMemo = () => {
  router.push('/memo/new')
}

const toggleTag = (tagId: string) => {
  const index = selectedTagIds.value.indexOf(tagId)
  if (index === -1) {
    selectedTagIds.value.push(tagId)
  } else {
    selectedTagIds.value.splice(index, 1)
  }
}

const goToSettings = () => {
  router.push('/settings')
}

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

// 逻辑：获取最近编辑的 3 条备忘录
const recentMemos = computed(() => {
  return [...memoStore.memos]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 4)
    .map(m => ({
      ...m,
      pureContent: stripHtml(m.content).trim().replace(/\s+/g, ' ') || '无内容'
    }))
})

</script>

<template>
  <div class="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-900 relative transition-colors duration-300">
    <!-- Header -->
    <header class="px-5 py-4 pt-6 glass shrink-0 flex items-center justify-between z-50 sticky top-0 border-b border-white/20 dark:border-slate-800/50">
      <h1 class="text-3xl font-black text-slate-800 dark:text-white tracking-tight italic">备忘录</h1>
      <div class="flex items-center space-x-2">
        <button 
          @click="showFilterPanel = !showFilterPanel"
          :class="[
            'w-10 h-10 rounded-full flex items-center justify-center transition-colors',
            selectedTagIds.length > 0 
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30' 
              : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
          ]"
        >
          <FunnelIcon class="w-6 h-6" />
        </button>
        <button 
          @click="goToSettings"
          class="w-10 h-10 rounded-full glass flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-200 active:scale-95 transition-all"
        >
          <Cog6ToothIcon class="w-6 h-6" />
        </button>
      </div>
    </header>

    <!-- Search Bar -->
    <div class="px-5 pb-3 pt-2 bg-white dark:bg-slate-800">
      <div class="relative flex items-center">
        <MagnifyingGlassIcon class="w-5 h-5 absolute left-3 text-slate-400" />
        <input 
          type="text" 
          v-model="searchQuery"
          placeholder="搜索您的想法..."
          class="w-full bg-slate-100 dark:bg-slate-700 border-none rounded-2xl py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-blue-500/20 outline-none transition-all dark:text-white dark:placeholder-slate-500"
        />
      </div>
    </div>

    <!-- Main Scrollable Area -->
    <main class="flex-1 overflow-y-auto hide-scrollbar">


      <!-- Recent Items (Only if no search) -->
      <section v-if="!searchQuery && recentMemos.length > 0" class="py-2">
        <div class="px-5 mb-3 flex items-center justify-between">
          <h2 class="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center">
            <ClockIcon class="w-4 h-4 mr-1.5 text-blue-500" />
            快速访问
          </h2>
        </div>
        <div class="flex space-x-3 px-5 overflow-x-auto hide-scrollbar pb-4">
          <div 
            v-for="memo in recentMemos" 
            :key="memo.id"
            @click="router.push(`/memo/${memo.id}`)"
            class="min-w-[140px] max-w-[140px] bg-white dark:bg-slate-800 p-4 rounded-3xl border border-slate-100 dark:border-slate-700 shadow-sm active:scale-95 transition-all text-xs"
          >
            <div class="font-bold text-slate-800 dark:text-white truncate mb-1">{{ memo.title || '无标题' }}</div>
            <div class="text-slate-400 dark:text-slate-500 line-clamp-2 leading-relaxed">
              {{ memo.pureContent.slice(0, 30) }}
            </div>
          </div>
        </div>
      </section>

      <!-- Folder Tabs -->
      <div 
        class="sticky top-0 px-5 py-3 shrink-0 overflow-x-auto whitespace-nowrap hide-scrollbar flex space-x-2 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50 z-10"
      >
        <button 
          @click="activeFolder = null"
          :class="[
            'px-5 py-2 rounded-full text-xs font-black transition-all border uppercase tracking-wider',
            activeFolder === null 
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xl scale-105' 
              : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
          ]"
        >
          全部
        </button>
        <button 
          v-for="folder in folderStore.folders" 
          :key="folder.id"
          @click="activeFolder = folder.id"
          :class="[
            'px-5 py-2 rounded-full text-xs font-black transition-all border uppercase tracking-wider',
            activeFolder === folder.id 
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xl scale-105' 
              : 'bg-white dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
          ]"
        >
          {{ folder.name }}
        </button>
      </div>

      <!-- Tag Filter Panel (Collapsible) -->
      <Transition name="slide-down">
        <div v-if="showFilterPanel" class="px-5 py-4 bg-white dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 shadow-sm z-[5]">
          <div class="flex items-center justify-between mb-3">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">筛选标签</span>
            <button @click="selectedTagIds = []" class="text-xs text-blue-600 font-bold">重置</button>
          </div>
          <div class="flex flex-wrap gap-2">
            <button 
              v-for="tag in tagStore.tags" 
              :key="tag.id"
              @click="toggleTag(tag.id)"
              :class="[
                'px-4 py-1.5 rounded-xl text-xs font-medium transition-all border',
                selectedTagIds.includes(tag.id)
                  ? 'bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20'
                  : 'bg-slate-50 dark:bg-slate-700 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-600'
              ]"
            >
              {{ tag.name }}
            </button>
            <span v-if="tagStore.tags.length === 0" class="text-xs text-slate-400 italic">您还没有创建过标签</span>
          </div>
        </div>
      </Transition>

      <!-- Main List content -->
      <div class="px-5 py-4">
          <MemoList 
            :folderId="activeFolder" 
            :tagIds="selectedTagIds"
            :searchQuery="searchQuery"
          />
      </div>
    </main>

    <!-- FAB -->
    <button 
      @click="createMemo"
      class="absolute bottom-8 right-6 w-16 h-16 bg-gradient-to-br from-blue-600 to-indigo-700 text-white rounded-full shadow-[0_12px_24px_-6px_rgba(37,99,235,0.5)] flex items-center justify-center hover:scale-110 active:scale-90 transition-all z-[40]"
    >
      <PlusIcon class="w-9 h-9 drop-shadow-lg" />
    </button>
  </div>
</template>

<style scoped>
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}
.hide-scrollbar {
  -ms-overflow-style: none;  /* IE and Edge */
  scrollbar-width: none;  /* Firefox */
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
