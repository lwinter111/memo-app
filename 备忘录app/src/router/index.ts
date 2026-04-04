import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/HomeView.vue')
    },
    {
      path: '/memo/:id',
      name: 'memo-editor',
      component: () => import('../views/MemoEditorView.vue'),
      props: true
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('../views/SettingsView.vue')
    },
    {
      path: '/stats/report',
      name: 'stats-report',
      component: () => import('../views/StatsReportView.vue')
    }
  ]
})

export default router
