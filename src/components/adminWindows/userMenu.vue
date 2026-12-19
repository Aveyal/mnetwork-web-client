<script setup>
import { inject, ref, nextTick } from 'vue'
import WarningMenu from './warningMenu.vue'
import MnetworkBrowser from './mnetworkBrowser.vue'
import UserContentMenu from './userContentMenu.vue'
import NetworkMenu from './networkMenu.vue'
import BanTool from './banTool.vue'
import { setProfilePicture } from '@/utils/user.js'
import { submitAPI } from '@/utils/api.js'

const username = ref(null)
const fetchedUser = ref(null)
const profilePicture = ref(null)

const createWindow = inject('adminCreateWindow')
const alertW = inject('adminAlert')
const nextId = inject('adminWindowNextId')

async function fetchUser() {
  if (username.value.length < 3 || username.value.length > 20) {
    alertW('Invalid username', 'Username must be between 3 and 20 characters', 'error')
  }
  try {
    const response = await fetch(
      `https://api.maltion.com/admin/get-user-info?username=${encodeURIComponent(username.value)}`,
      { credentials: 'include' },
    )
    const data = await response.json()
    if (response.ok) {
      fetchedUser.value = data
      await nextTick()
      setProfilePicture(username.value.toLowerCase(), profilePicture.value)
    } else {
      alertW('Error', data?.detail ?? 'An unknown error has occurred.', 'error')
    }
  } catch (error) {
    console.error(error)
    alertW('Error', error.message, 'error')
  }
}

function warningUtilityWindow() {
  createWindow({
    title: `Warnings of @${fetchedUser.value.username}`,
    width: 400,
    height: 400,
    x: 100,
    y: 100,
    component: WarningMenu,
    props: {
      user_id: fetchedUser.value.id,
      username: fetchedUser.value.username,
    },
  })
}

function contentUtilityWindow() {
  createWindow({
    title: `Content of @${fetchedUser.value.username}`,
    width: 400,
    height: 400,
    x: 100,
    y: 100,
    component: UserContentMenu,
    props: {
      user_id: fetchedUser.value.id,
      username: fetchedUser.value.username,
    },
  })
}

function viewProfile() {
  createWindow({
    title: 'Browser',
    width: 1000,
    height: 390,
    x: 100,
    y: 100,
    component: MnetworkBrowser,
    props: {
      href: `users/${username.value}`,
    },
  })
}

function viewNetwork() {
  createWindow({
    title: 'Network options',
    width: 1000,
    height: 390,
    x: 100,
    y: 100,
    component: NetworkMenu,
  })
}

function banTool() {
  createWindow({
    title: `Ban @${fetchedUser.value.username}`,
    width: 400,
    height: 200,
    x: 100,
    y: 100,
    component: BanTool,
    props: {
      window: nextId.value,
      initialUsername: fetchedUser.value.username,
      submitFunction: fetchUser,
    },
  })
}

async function unban() {
  const response = await submitAPI(
    'admin/unban',
    'POST',
    'include',
    {
      username: fetchedUser.value.username,
    },
    true,
  )
  if (!response.ok) {
    const data = await response.json()
    alertW('Error', data?.detail ?? 'An unknown error has occurred while unbanning', 'error')
  }
  ;((username.value = fetchedUser.value.username), fetchUser())
}
</script>

<template>
  <div class="all-wrapper">
    <p>Enter a username and click submit to show options and information about them.</p>
    <p>Certain actions may not be allowed for users with a higher trust value than you.</p>
    <form @submit.prevent @submit="fetchUser">
      <input type="text" placeholder="Enter a username here" v-model="username" /><button
        type="submit"
      >
        Submit
      </button>
    </form>
    <div class="found-user" v-if="fetchedUser || true">
      <div class="profile-wrapper">
        <div class="profile">
          <img src="@/assets/default-profile-picture.svg" class="pfp" ref="profilePicture" />
          <div class="profile-text">
            <h4>{{ fetchedUser?.displayName }}</h4>
            <h5>@{{ fetchedUser?.username }}#{{ fetchedUser?.id }}</h5>
          </div>
        </div>
        <h4>Biography</h4>
        <textarea
          v-if="fetchedUser"
          class="biography-box"
          placeholder="This user has no biography."
          v-model="fetchedUser.biography"
        ></textarea>
        <h4>All user info</h4>
        <textarea
          class="biography-box"
          readonly
          :value="JSON.stringify(fetchedUser, null, 2)"
        ></textarea>
      </div>
      <div class="user-options">
        <button @click="warningUtilityWindow">Warnings</button>
        <button @click="contentUtilityWindow">Content</button>
        <button @click="viewNetwork">Network</button>
        <button @click="viewProfile">
          <div class="ui-icon community-icon" />
          <span>Public profile</span>
        </button>
        <hr />
        <button @click="banTool" v-if="!fetchedUser?.current_ban?.active">Ban account</button>
        <button @click="unban" v-else>Unban account</button>
        <button disabled title="You must be an administrator to delete Maltion.com accounts">
          Delete account
        </button>
      </div>
    </div>
    <div class="enter-username" v-else>
      <p>Enter a username to start</p>
    </div>
  </div>
</template>

<style scoped>
.all-wrapper {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  gap: 10px;
}

form {
  width: 100%;
  display: flex;
  gap: 4px;
}

input {
  width: auto;
  flex-grow: 1;
}

input:focus-visible {
  outline: none;
  border-color: var(--primary);
}

.found-user {
  display: flex;
  flex-grow: 1;
  gap: 8px;
}

p {
  font-size: 0.84rem;
  opacity: 0.6;
}

.pfp {
  width: 64px;
  height: 64px;
}

.profile-wrapper,
.enter-username {
  display: flex;
  flex-direction: column;
  background-color: var(--whites);
  padding: 10px;
  border: 1px solid var(--border-color);
  flex-grow: 1;
  width: 80%;
  overflow: auto;
  gap: 8px;
}

.enter-username {
  width: auto;
  align-items: center;
  justify-content: center;
}

.profile {
  display: flex;
  gap: 8px;
}

.profile h4 {
  font-size: 1rem;
}

.profile h5 {
  font-size: 0.9rem;
  opacity: 0.6;
  font-weight: 400;
}

.user-options {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  width: 50%;
  gap: 4px;
}

.user-options button {
  height: 30px;
  padding: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 4px;
}

.user-options button .ui-icon {
  mask-size: 100% 100%;
  -webkit-mask-size: 100% 100%;
  width: 16px;
  height: 16px;
}

.biography-box {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  padding: 6px 8px;
  border-radius: 4px;
  font-size: 0.8rem;
  height: 100px;
  resize: vertical;
}
</style>
