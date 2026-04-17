<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { CheckBadgeIcon, LockClosedIcon } from '@heroicons/vue/24/solid'
import { useMemoStore } from '../../store/memo'
import { useSecurityStore } from '../../store/security'
import { getTodayLocalDate } from '../../utils/date'

const props = defineProps<{
  folderId?: string | null
  tagIds?: string[]
  searchQuery?: string
}>()

const router = useRouter()
const memoStore = useMemoStore()
const securityStore = useSecurityStore()

const revealedIds = ref<Set<string>>(new Set())
let observer: IntersectionObserver | null = null

const stripHtml = (html: string) => {
  if (!html) return ''

  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script, style, xml, head').forEach((node) => node.remove())
  let text = doc.body.textContent || doc.body.innerText || ''
  text = text.replace(/<[^>]*>/g, '')
  text = text.replace(/&[a-z0-9#]+;/gi, ' ')
  return text.replace(/\xA0/g, ' ').replace(/\s+/g, ' ').trim()
}

const highlightFirstMatch = (text: string, query: string) => {
  if (!query || !text || query.trim() === '') return text

  const lowerText = text.toLowerCase()
  const lowerQuery = query.toLowerCase()
  const index = lowerText.indexOf(lowerQuery)

  if (index === -1) return text

  const before = text.slice(0, index)
  const match = text.slice(index, index + query.length)
  const after = text.slice(index + query.length)

  return `${before}<span class="memo-highlight">${match}</span>${after}`
}

const reObserve = () => {
  const items = document.querySelectorAll('.memo-list-item')
  items.forEach((element) => observer?.observe(element))
}

onMounted(() => {
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = (entry.target as HTMLElement).dataset.id
          if (id) {
            revealedIds.value.add(id)
          }
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
  )

  nextTick(() => {
    reObserve()
  })
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

const memosWithHighlight = computed(() => {
  const query = props.searchQuery?.trim() || ''
  let list = memoStore.memos

  if (props.folderId && props.folderId !== 'all') {
    list = list.filter((memo) => memo.folderId === props.folderId)
  }

  if (props.tagIds && props.tagIds.length > 0) {
    list = list.filter((memo) => props.tagIds!.every((tagId) => memo.tagIds?.includes(tagId)))
  }

  if (query) {
    const lowerQuery = query.toLowerCase()
    list = list.filter((memo) => {
      const pureTitle = memo.title || '未命名备忘录'
      const pureText = memo.isLocked ? '' : stripHtml(memo.content).toLowerCase()
      return pureTitle.toLowerCase().includes(lowerQuery) || pureText.includes(lowerQuery)
    })
  }

  const today = getTodayLocalDate()

  return [...list]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .map((memo, index) => {
      const isMasked = memo.isLocked
      const title = isMasked ? '已锁定内容' : memo.title || '未命名备忘录'
      const summary = isMasked
        ? '这条内容已上锁，输入 PIN 后再继续查看。'
        : stripHtml(memo.content) || '还没有正文内容，点开继续补充。'

      return {
        ...memo,
        highlightedTitle: query && !isMasked ? highlightFirstMatch(title, query) : title,
        highlightedSummary: query && !isMasked ? highlightFirstMatch(summary.slice(0, 96), query) : summary.slice(0, 96),
        isMasked,
        hasCheckedToday: memo.isTask && memo.checkInHistory.includes(today),
        displayIndex: index,
      }
    })
})

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp)
  const today = new Date()
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()

  if (isToday) {
    return `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`
  }

  return `${date.getMonth() + 1}月${date.getDate()}日`
}

const openMemo = (id: string, isMasked: boolean) => {
  if (isMasked) {
    securityStore.requestUnlock(id)
    return
  }

  router.push(`/memo/${id}`)
}

const handleQuickCheckIn = (id: string, event: Event) => {
  event.stopPropagation()
  memoStore.checkIn(id)
}
</script>

<template>
  <div class="memo-list">
    <div v-if="memosWithHighlight.length === 0" class="memo-empty">
      <div class="memo-empty__icon">
        <CheckBadgeIcon class="w-8 h-8" />
      </div>
      <div class="memo-empty__title">还没有符合条件的记录</div>
      <div class="memo-empty__text">换个关键词试试，或者新建一条备忘录。</div>
    </div>

    <TransitionGroup name="list" @after-enter="reObserve">
      <article
        v-for="memo in memosWithHighlight"
        :key="memo.id"
        :data-id="memo.id"
        @click="openMemo(memo.id, memo.isMasked)"
        :class="[
          'memo-list-item memo-card reveal-init',
          revealedIds.has(memo.id) ? 'reveal-active' : '',
          memo.isMasked ? 'memo-card--locked' : ''
        ]"
        :style="{ transitionDelay: `${memo.displayIndex * 40}ms` }"
      >
        <div class="memo-card__meta">
          <div class="memo-card__badges">
            <span v-if="memo.isTask" class="memo-badge memo-badge--task">
              {{ memo.hasCheckedToday ? '今日已打卡' : '打卡目标' }}
            </span>
            <span v-if="memo.isMasked" class="memo-badge memo-badge--locked">
              <LockClosedIcon class="w-3 h-3" />
              已锁定
            </span>
          </div>
          <span class="memo-card__time">{{ formatDate(memo.updatedAt) }}</span>
        </div>

        <h3 class="memo-card__title" v-html="memo.highlightedTitle"></h3>
        <p class="memo-card__summary" v-html="memo.highlightedSummary"></p>

        <div class="memo-card__footer">
          <div class="memo-card__footer-note">
            {{ memo.isMasked ? '受保护内容' : memo.isTask ? '继续坚持' : '点击继续编辑' }}
          </div>

          <button
            v-if="memo.isTask && !memo.isMasked"
            @click="handleQuickCheckIn(memo.id, $event)"
            :class="['quick-checkin', memo.hasCheckedToday ? 'quick-checkin--done' : '']"
          >
            <span class="quick-checkin__label">{{ memo.hasCheckedToday ? '已完成' : '打卡' }}</span>
            <span class="quick-checkin__count">{{ Array.from(new Set(memo.checkInHistory)).length }}</span>
          </button>
        </div>
      </article>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.memo-list {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  padding-bottom: 1rem;
  min-height: 45vh;
}

.memo-empty {
  padding: 2rem 1.25rem;
  border-radius: 1.6rem;
  text-align: center;
  color: #8f7349;
  background: rgba(255, 252, 244, 0.92);
  border: 1px solid rgba(235, 215, 178, 0.66);
}

.memo-empty__icon {
  width: 4rem;
  height: 4rem;
  margin: 0 auto 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 1.3rem;
  color: #c38d2b;
  background: rgba(253, 230, 138, 0.34);
}

.memo-empty__title {
  color: #36291b;
  font-size: 1rem;
  font-weight: 900;
}

.memo-empty__text {
  margin-top: 0.45rem;
  font-size: 0.86rem;
  line-height: 1.65;
}

.memo-card {
  padding: 1rem;
  border-radius: 1.6rem;
  border: 1px solid rgba(235, 216, 180, 0.7);
  background: linear-gradient(180deg, rgba(255, 253, 246, 0.96), rgba(255, 246, 227, 0.92));
  box-shadow:
    0 14px 28px rgba(184, 144, 72, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.76);
}

.memo-card--locked {
  background: linear-gradient(180deg, rgba(255, 249, 236, 0.96), rgba(255, 241, 214, 0.94));
}

.memo-card__meta,
.memo-card__badges,
.memo-card__footer {
  display: flex;
  align-items: center;
}

.memo-card__meta {
  justify-content: space-between;
  gap: 0.75rem;
}

.memo-card__badges {
  flex-wrap: wrap;
  gap: 0.45rem;
}

.memo-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.34rem 0.62rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 800;
}

.memo-badge--task {
  color: #9a6608;
  background: rgba(250, 204, 21, 0.2);
}

.memo-badge--locked {
  color: #9a6709;
  background: rgba(245, 158, 11, 0.12);
}

.memo-card__time {
  flex-shrink: 0;
  font-size: 0.72rem;
  font-weight: 700;
  color: #a48557;
}

.memo-card__title {
  margin: 0.85rem 0 0;
  font-size: 1.12rem;
  line-height: 1.25;
  font-weight: 900;
  color: #33271b;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.memo-card__summary {
  margin: 0.68rem 0 0;
  color: #7d6642;
  font-size: 0.9rem;
  line-height: 1.7;
  overflow: hidden;
  overflow-wrap: anywhere;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.memo-card__footer {
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1rem;
}

.memo-card__footer-note {
  font-size: 0.76rem;
  font-weight: 700;
  color: #af8e5a;
}

.quick-checkin {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.54rem 0.55rem 0.54rem 0.8rem;
  border-radius: 999px;
  color: #fffef8;
  background: linear-gradient(135deg, #d7a03d, #c88823);
  box-shadow: 0 10px 20px rgba(200, 136, 35, 0.2);
}

.quick-checkin--done {
  background: linear-gradient(135deg, #b0894a, #8d6a38);
}

.quick-checkin__label {
  font-size: 0.72rem;
  font-weight: 800;
}

.quick-checkin__count {
  min-width: 1.7rem;
  height: 1.7rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.2);
  font-size: 0.8rem;
  font-weight: 900;
}

.list-enter-active,
.list-leave-active {
  transition: all 0.28s var(--ios-easing);
}

.list-enter-from {
  opacity: 0;
  transform: translateY(16px);
}

.list-leave-to {
  opacity: 0;
  transform: translateY(-10px);
}

:deep(.memo-highlight) {
  padding: 0.05rem 0.32rem;
  border-radius: 999px;
  color: #8f5d00;
  background: rgba(253, 224, 71, 0.42);
}
</style>
