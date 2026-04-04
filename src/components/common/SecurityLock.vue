<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSecurityStore } from '../../store/security'
import { LockClosedIcon, BackspaceIcon, XMarkIcon } from '@heroicons/vue/24/solid'

const router = useRouter()
const securityStore = useSecurityStore()
const input = ref('')
const error = ref(false)

const handlePress = (num: number | string) => {
  if (error.value) error.value = false
  if (input.value.length < 4) {
    input.value += num.toString()
    if (input.value.length === 4) {
      setTimeout(() => {
        // Unlock 返回被解锁记录的 ID
        const unlockedId = securityStore.unlock(input.value)
        if (unlockedId) {
          error.value = false
          input.value = ''
          // 解锁成功，立即路由跳转
          router.push(`/memo/${unlockedId}`)
        } else {
          error.value = true
          input.value = ''
          if ('vibrate' in navigator) navigator.vibrate(200)
        }
      }, 150)
    }
  }
}

const handleBackspace = () => {
  input.value = input.value.slice(0, -1)
}

const cancel = () => {
  securityStore.closeUnlock()
  input.value = ''
}

onMounted(() => {
  input.value = ''
})
</script>

<template>
  <Transition name="fade">
    <div v-if="securityStore.isLocked" class="fixed inset-0 z-[99999] bg-slate-900/95 backdrop-blur-md flex flex-col items-center justify-center p-8 select-none">
      <!-- Close Button -->
      <button @click="cancel" class="absolute top-8 right-8 text-slate-500 hover:text-white transition-colors p-2">
        <XMarkIcon class="w-8 h-8" />
      </button>

      <!-- Header -->
      <div class="mb-12 text-center">
        <div class="w-16 h-16 bg-amber-500 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-amber-500/40">
          <LockClosedIcon class="w-8 h-8 text-white" />
        </div>
        <h2 class="text-xl font-black text-white italic tracking-tight uppercase">受保护的内容</h2>
        <p :class="['text-[10px] mt-2 uppercase tracking-widest font-black', error ? 'text-red-500 animate-pulse' : 'text-slate-500']">
          {{ error ? '解锁失败，请重试' : '输入 PIN 码以查阅此备忘录' }}
        </p>
      </div>

      <!-- Dots -->
      <div class="flex space-x-5 mb-16">
        <div v-for="i in 4" :key="i" 
          :class="[
            'w-3 h-3 rounded-full border-2 transition-all duration-300',
            input.length >= i ? 'bg-amber-500 border-amber-500 scale-125' : 'border-slate-700 bg-transparent'
          ]"
        ></div>
      </div>

      <!-- Pad -->
      <div class="grid grid-cols-3 gap-6 max-w-[280px] w-full">
        <button 
          v-for="n in 9" :key="n"
          @click="handlePress(n)"
          class="w-16 h-16 rounded-full bg-slate-800 text-white text-xl font-black hover:bg-slate-700 active:bg-amber-500 transition-all flex items-center justify-center"
        >
          {{ n }}
        </button>
        <div class="w-16 h-16"></div>
        <button @click="handlePress(0)" class="w-16 h-16 rounded-full bg-slate-800 text-white text-xl font-black hover:bg-slate-700 active:bg-amber-500 transition-all flex items-center justify-center">0</button>
        <button @click="handleBackspace" class="w-16 h-16 rounded-full bg-transparent text-slate-500 flex items-center justify-center active:scale-90 transition-transform">
          <BackspaceIcon class="w-6 h-6" />
        </button>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: all 0.3s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: scale(1.1); }
* { -webkit-touch-callout: none; -webkit-user-select: none; }
</style>
