import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { type Folder } from '../types'

export const useFolderStore = defineStore('folder', () => {
  // 默认附带一些初始分类方案或者允许为空
  const folders = useStorage<Folder[]>('memo-app-folders', [])

  const addFolder = (name: string) => {
    const newFolder: Folder = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now()
    }
    folders.value.push(newFolder)
    return newFolder
  }

  const deleteFolder = (id: string) => {
    const index = folders.value.findIndex(f => f.id === id)
    if (index !== -1) {
      folders.value.splice(index, 1)
    }
  }

  const updateFolder = (id: string, name: string) => {
    const folder = folders.value.find(f => f.id === id)
    if (folder) {
      folder.name = name
    }
  }

  return {
    folders,
    addFolder,
    deleteFolder,
    updateFolder
  }
})
