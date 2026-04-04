import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useStorage } from '@vueuse/core'

export const useSecurityStore = defineStore('security', () => {
  const passcode = useStorage('memo-app-passcode', '') // 4位数字
  const isEnabled = useStorage('memo-app-lock-enabled', false)
  
  // 核心变更：不再全局锁定应用，而是控制某个特定备忘录的解锁状态
  const pendingUnlockId = ref<string | null>(null)
  const isLocked = ref(false) // 这里仅作为 UI 层的 PIN 码显示控制

  const setPasscode = (newPass: string) => {
    passcode.value = newPass
    isEnabled.value = true
  }

  const disableLock = () => {
    passcode.value = ''
    isEnabled.value = false
    pendingUnlockId.value = null
    isLocked.value = false
  }

  const requestUnlock = (memoId: string) => {
    if (isEnabled.value) {
      pendingUnlockId.value = memoId
      isLocked.value = true
    }
  }

  const unlock = (input: string) => {
    if (input === passcode.value) {
      isLocked.value = false
      const unlockedId = pendingUnlockId.value
      pendingUnlockId.value = null
      return unlockedId // 返回解锁成功的 ID 供后续跳转
    }
    return null
  }

  const closeUnlock = () => {
    isLocked.value = false
    pendingUnlockId.value = null
  }

  return {
    passcode,
    isEnabled,
    isLocked,
    pendingUnlockId,
    setPasscode,
    disableLock,
    requestUnlock,
    unlock,
    closeUnlock
  }
})
