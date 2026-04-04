import { defineStore } from 'pinia'
import { useStorage } from '@vueuse/core'
import { type Tag } from '../types'

export const useTagStore = defineStore('tag', () => {
  const tags = useStorage<Tag[]>('memo-app-tags', [])

  const addTag = (name: string) => {
    // 检查是否已存在同名标签
    const existing = tags.value.find(t => t.name === name)
    if (existing) return existing

    const newTag: Tag = {
      id: crypto.randomUUID(),
      name,
    }
    tags.value.push(newTag)
    return newTag
  }

  const deleteTag = (id: string) => {
    const index = tags.value.findIndex(t => t.id === id)
    if (index !== -1) {
      tags.value.splice(index, 1)
    }
  }

  const updateTag = (id: string, name: string) => {
    const tag = tags.value.find(t => t.id === id)
    if (tag) {
      tag.name = name
    }
  }

  return {
    tags,
    addTag,
    deleteTag,
    updateTag
  }
})
