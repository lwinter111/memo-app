import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { type Folder } from '../types'
import { useMemoStore } from './memo'

export const useFolderStore = defineStore('folder', () => {
  const memoStore = useMemoStore()
  const folders = useStorage<Folder[]>('memo-app-folders', [])

  const addFolder = (name: string) => {
    const normalizedName = name.trim()
    const existing = folders.value.find(
      (folder) => folder.name.toLowerCase() === normalizedName.toLowerCase()
    )

    if (existing || !normalizedName) return existing ?? null

    const newFolder: Folder = {
      id: crypto.randomUUID(),
      name: normalizedName,
      createdAt: Date.now()
    }

    folders.value.push(newFolder)
    return newFolder
  }

  const deleteFolder = (id: string) => {
    const index = folders.value.findIndex((folder) => folder.id === id)
    if (index === -1) return

    folders.value.splice(index, 1)
    memoStore.memos = memoStore.memos.map((memo) =>
      memo.folderId === id
        ? { ...memo, folderId: null, updatedAt: Date.now() }
        : memo
    )
  }

  const updateFolder = (id: string, name: string) => {
    const folder = folders.value.find((item) => item.id === id)
    const normalizedName = name.trim()

    if (folder && normalizedName) {
      folder.name = normalizedName
    }
  }

  return {
    folders,
    addFolder,
    deleteFolder,
    updateFolder
  }
})
