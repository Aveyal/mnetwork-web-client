import { createRouter, createWebHistory } from 'vue-router'
import NProgress from 'nprogress'
import 'nprogress/nprogress.css'

let mlpClient = null

export function setMLPClient(client) {
  mlpClient = client
}

NProgress.configure({
  showSpinner: false,
  speed: 300,
  trickleSpeed: 300,
})

// mlpClient?.send("navigate", `/dm/${username.toLowerCase()}`);

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('../views/homeView.vue'),
    },
    {
      path: '/communities',
      name: 'communities',
      component: () => import('../views/communitiesView.vue'),
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('../views/notificationsView.vue'),
    },
    {
      path: '/friends',
      name: 'friends',
      component: () => import('../views/friendsView.vue'),
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/profileView.vue'),
    },
    {
      path: '/guest-profile',
      name: 'guest-profile',
      component: () => import('../views/guestProfileView.vue'),
    },
    {
      path: '/community',
      redirect: (to) => {
        const { id } = to.query
        if (id) {
          return {
            name: 'community',
            params: { communityId: id },
            query: {},
          }
        }
        return { name: 'communities', query: {} }
      },
    },
    {
      path: '/thread',
      redirect: (to) => {
        const { id } = to.query
        if (id) {
          return {
            name: 'thread',
            params: { threadId: id },
            query: {},
          }
        }
        return { name: 'threads', query: {} }
      },
    },
    {
      path: '/communities/:communityId',
      name: 'community',
      component: () => import('../views/communityView.vue'),
    },
    {
      path: '/communities/:communityId/settings',
      name: 'community-settings',
      component: () => import('../views/communitySettings.vue'),
    },
    {
      path: '/dm/:username',
      name: 'dm',
      component: () => import('../views/chatView.vue'),
    },
    {
      path: '/threads/:threadId',
      name: 'thread',
      component: () => import('../views/threadView.vue'),
    },
    {
      path: '/new-thread',
      name: 'newThread',
      component: () => import('../views/newThreadView.vue'),
    },
    {
      path: '/new-community',
      name: 'newCommunity',
      component: () => import('../views/newCommunityView.vue'),
    },
    {
      path: '/users/:username',
      name: 'userProfile',
      component: () => import('../views/profileView.vue'),
    },
    {
      path: '/new-room',
      name: 'newRoom',
      component: () => import('../views/newRoomView.vue'),
    },
    {
      path: '/rooms/:hostId',
      name: 'room',
      component: () => import('../views/roomView.vue'),
    },
    {
      path: '/search',
      name: 'search',
      component: () => import('../views/searchView.vue'),
    },

    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/notFoundView.vue'),
    },
  ],
})

router.beforeEach((to, from, next) => {
  NProgress.start()
  next()
})

router.afterEach((to) => {
  NProgress.done()
  mlpClient?.send('navigate', to.fullPath.toLowerCase())
})

router.onError(() => {
  NProgress.done()
})

export default router
