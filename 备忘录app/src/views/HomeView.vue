<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  Cog6ToothIcon,
  MagnifyingGlassIcon,
  PlusIcon,
} from '@heroicons/vue/24/outline'
import MemoList from '../components/memo/MemoList.vue'
import { useMemoStore } from '../store/memo'
import { useTagStore } from '../store/tag'

const router = useRouter()
const memoStore = useMemoStore()
const tagStore = useTagStore()

const selectedTagIds = ref<string[]>([])
const searchQuery = ref('')

const greeting = computed(() => {
  const hour = new Date().getHours()
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})

const todayLabel = computed(() =>
  new Date().toLocaleDateString('zh-CN', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
)

const totalTasks = computed(() => memoStore.memos.filter((memo) => memo.isTask).length)
const lockedCount = computed(() => memoStore.memos.filter((memo) => memo.isLocked).length)
const completedCheckIns = computed(() =>
  memoStore.memos.reduce((sum, memo) => sum + new Set(memo.checkInHistory || []).size, 0)
)

const toggleTag = (tagId: string) => {
  const index = selectedTagIds.value.indexOf(tagId)

  if (index === -1) {
    selectedTagIds.value.push(tagId)
    return
  }

  selectedTagIds.value.splice(index, 1)
}

const createMemo = () => {
  router.push('/memo/new')
}
</script>

<template>
  <div class="home-screen">
    <main class="home-scroll hide-scrollbar">
      <section class="home-hero">
        <div class="home-hero__top">
          <div>
            <div class="home-hero__eyebrow">{{ greeting }}</div>
            <h1 class="home-hero__title">我的备忘录</h1>
            <p class="home-hero__subtitle">{{ todayLabel }}</p>
          </div>

          <button
            @click="router.push('/settings')"
            class="icon-button"
            aria-label="打开设置"
          >
            <Cog6ToothIcon class="w-5 h-5" />
          </button>
        </div>

        <div class="summary-grid">
          <article class="summary-card">
            <div class="summary-card__value">{{ memoStore.memos.length }}</div>
            <div class="summary-card__label">全部记录</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__value">{{ totalTasks }}</div>
            <div class="summary-card__label">打卡目标</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__value">{{ completedCheckIns }}</div>
            <div class="summary-card__label">累计打卡</div>
          </article>
          <article class="summary-card">
            <div class="summary-card__value">{{ lockedCount }}</div>
            <div class="summary-card__label">已上锁</div>
          </article>
        </div>

        <label class="search-box">
          <MagnifyingGlassIcon class="search-box__icon" />
          <input
            v-model="searchQuery"
            type="text"
            class="search-box__input"
            placeholder="搜索标题或内容"
          />
        </label>
      </section>

      <section v-if="tagStore.tags.length > 0" class="tag-panel">
        <div class="tag-panel__header">
          <h2 class="section-title">标签筛选</h2>
          <button
            v-if="selectedTagIds.length > 0"
            @click="selectedTagIds = []"
            class="tag-panel__reset"
          >
            清空
          </button>
        </div>

        <div class="tag-list hide-scrollbar">
          <button
            v-for="tag in tagStore.tags"
            :key="tag.id"
            @click="toggleTag(tag.id)"
            :class="['tag-chip', selectedTagIds.includes(tag.id) ? 'tag-chip--active' : '']"
          >
            {{ tag.name }}
          </button>
        </div>
      </section>

      <section class="memo-panel">
        <div class="memo-panel__header">
          <h2 class="section-title">全部记录</h2>
          <span class="memo-panel__count">{{ memoStore.memos.length }} 条</span>
        </div>

        <MemoList :tagIds="selectedTagIds" :searchQuery="searchQuery" />
      </section>
    </main>

    <button @click="createMemo" class="create-fab" aria-label="新建备忘录">
      <PlusIcon class="w-5 h-5" />
      <span>新建</span>
    </button>
  </div>
</template>

<style scoped>
.home-screen {
  position: relative;
  display: flex;
  flex-direction: column;
  height: 100%;
  color: #403224;
}

.home-scroll {
  flex: 1;
  overflow-y: auto;
  padding: 1rem 1rem 6rem;
}

.home-hero,
.tag-panel,
.memo-panel {
  border-radius: 1.8rem;
  border: 1px solid rgba(232, 212, 171, 0.58);
  background: linear-gradient(180deg, rgba(255, 252, 243, 0.96), rgba(255, 247, 231, 0.92));
  box-shadow:
    0 16px 36px rgba(185, 147, 77, 0.12),
    inset 0 1px 0 rgba(255, 255, 255, 0.75);
}

.home-hero {
  padding: 1.15rem;
}

.home-hero__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.home-hero__eyebrow {
  font-size: 0.74rem;
  font-weight: 800;
  color: #b88b3b;
}

.home-hero__title {
  margin: 0.2rem 0 0;
  font-size: 1.8rem;
  line-height: 1.1;
  font-weight: 900;
  color: #2f2418;
}

.home-hero__subtitle {
  margin: 0.35rem 0 0;
  color: #8f7349;
  font-size: 0.9rem;
}

.icon-button {
  width: 2.8rem;
  height: 2.8rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border-radius: 999px;
  color: #7a6240;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(234, 216, 181, 0.9);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.72);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
  margin-top: 1rem;
}

.summary-card {
  padding: 0.9rem 0.95rem;
  border-radius: 1.3rem;
  background: rgba(255, 255, 255, 0.66);
  border: 1px solid rgba(243, 228, 197, 0.92);
}

.summary-card__value {
  font-size: 1.25rem;
  line-height: 1;
  font-weight: 900;
  color: #3a2d1f;
}

.summary-card__label {
  margin-top: 0.35rem;
  font-size: 0.78rem;
  font-weight: 700;
  color: #96784c;
}

.search-box {
  display: flex;
  align-items: center;
  gap: 0.7rem;
  margin-top: 0.95rem;
  padding: 0.95rem 1rem;
  border-radius: 1.2rem;
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(243, 228, 197, 0.92);
}

.search-box__icon {
  width: 1.1rem;
  height: 1.1rem;
  flex-shrink: 0;
  color: #9d7c48;
}

.search-box__input {
  width: 100%;
  border: none;
  background: transparent;
  color: #403224;
  font-size: 0.94rem;
}

.search-box__input::placeholder {
  color: #b49a72;
}

.tag-panel,
.memo-panel {
  margin-top: 0.95rem;
  padding: 1rem;
}

.tag-panel__header,
.memo-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.section-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 900;
  color: #35281b;
}

.tag-panel__reset,
.memo-panel__count {
  font-size: 0.75rem;
  font-weight: 700;
  color: #a07d46;
}

.tag-list {
  display: flex;
  gap: 0.6rem;
  overflow-x: auto;
  padding-top: 0.9rem;
}

.tag-chip {
  flex-shrink: 0;
  padding: 0.7rem 0.95rem;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
  color: #7f6643;
  background: rgba(255, 255, 255, 0.74);
  border: 1px solid rgba(239, 221, 185, 0.95);
}

.tag-chip--active {
  color: #fffef8;
  background: linear-gradient(135deg, #dca43b, #c58a24);
  border-color: transparent;
}

.create-fab {
  position: absolute;
  right: 1.2rem;
  bottom: 1.3rem;
  z-index: 20;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.95rem 1.1rem;
  border-radius: 999px;
  color: #fffdf5;
  background: linear-gradient(135deg, #d9a03c, #c78723);
  box-shadow:
    0 16px 28px rgba(199, 135, 35, 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.22);
}

.create-fab span {
  font-size: 0.84rem;
  font-weight: 800;
}
</style>
