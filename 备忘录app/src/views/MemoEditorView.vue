<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import MemoEditor from '../components/memo/MemoEditor.vue'

const props = defineProps<{
  id: string
}>()

const router = useRouter()
const isNew = computed(() => props.id === 'new')

const goBack = () => {
  router.replace('/')
}
</script>

<template>
  <div class="flex flex-col h-full w-full bg-white relative">
    <MemoEditor :memoId="isNew ? undefined : id" @back="goBack" />
  </div>
</template>
