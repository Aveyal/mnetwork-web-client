<script setup>
import { ref, inject } from 'vue'
import UserMenu from './userMenu.vue'
import ContentManager from './contentManager.vue'
import MailMenu from './mailMenu.vue'
import LogsMenu from './logsMenu.vue'

const createWindow = inject('adminCreateWindow')

function userManagerWindow() {
  createWindow({
    title: 'User manager',
    width: 600,
    height: 390,
    x: 60,
    y: 60,
    component: UserMenu,
  })
}

function contentManagerWindow() {
  createWindow({
    title: 'Content manager',
    width: 370,
    height: 160,
    x: 60,
    y: 60,
    component: ContentManager,
  })
}

function mailWindow() {
  createWindow({
    title: 'Maltion.com email',
    width: 370,
    height: 160,
    x: 60,
    y: 60,
    component: MailMenu,
  })
}

function logsWindow() {
  createWindow({
    title: 'Administrator logs',
    width: 400,
    height: 300,
    x: 60,
    y: 60,
    component: LogsMenu,
  })
}
</script>

<template>
  <div class="all-wrapper">
    <div class="option-list">
      <button @click="userManagerWindow">User manager</button>
      <button @click="contentManagerWindow">Content manager</button>
      <button @click="mailWindow">View appeals</button>
      <button @click="mailWindow">View support emails</button>
      <button @click="logsWindow">View logs</button>
      <button>Current page</button>
    </div>
    <div class="mod-mail-wrapper">
      <div class="mod-mail-title">
        <h3>New reports</h3>
        <div class="option">
          <input type="checkbox" name="show-all" />
          <label for="show-all">Show all</label>
        </div>
      </div>
      <div class="report-list">
        <p>No new reports.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.all-wrapper {
  display: flex;
  width: 100%;
  height: 100%;
  gap: 10px;
}

.option-list {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 150px;
}

button {
  min-height: 40px;
  cursor: pointer;
}

hr {
  width: 100%;
  height: 1px;
  background-color: var(--border-color);
  padding: 0;
  border: none;
  outline: none;
  margin: 10px auto;
}

.mod-mail-wrapper {
  flex-grow: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.mod-mail-title {
  display: flex;
  justify-content: space-between;
  width: 100%;
  align-items: center;
  flex-shrink: 0;
  min-width: fit-content;
  white-space: nowrap;
  margin-right: 20px;
  flex-shrink: 0;
}

.mod-mail-title .option {
  font-size: 0.8rem;
  gap: 4px;
  display: flex;
  align-items: center;
}

.report-list {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  flex-grow: 1;
  border-radius: 2px;
  overflow-x: auto;
  overflow-y: scroll;
  display: flex;
  flex-direction: column;
}

.report-list p {
  font-size: 0.8rem;
  margin: 10px auto;
  opacity: 0.6;
}
</style>
