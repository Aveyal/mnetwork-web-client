<script setup>
import { ref, inject } from 'vue'
import {
  popup,
  popupAlert,
  markdownPrompt,
  popupPrompt,
  passwordPrompt,
  popupConfirm,
} from '@/utils/popup'
import { onMounted, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import { session, initializeSession } from '@/utils/user'
import { useRouter } from 'vue-router'
import UserTag from '@/components/UserTag.vue'
import ContextMenu from '@/components/ContextMenu.vue'

const router = useRouter()
const route = useRoute()

const communityId = route.params.communityId
const fetchedCommunity = ref({})
const fetchedCommunityManagers = ref([])

const overviewTabButton = ref(null)
const permissionsTabButton = ref(null)
const managersTabButton = ref(null)
const advancedTabButton = ref(null)

const overviewTab = ref(null)
const permissionsTab = ref(null)
const managersTab = ref(null)
const advancedTab = ref(null)

const communityNameInput = ref(null)

const lockCommunityCheckbox = ref(null)
const allowThreadCreationCheckbox = ref(null)

const showInfoTag = inject('showInfoTag')
const iAmTheOwner = ref(false)

const selectedManager = ref(null)
const managerContextMenu = ref(null)

const managerMenuItems = [
  { label: 'Remove manager', action: 'remove' },
  { type: 'separator' },
  { label: "Go to user's profile", action: 'profile' },
  { label: "Go to user's profile in a new tab", action: 'profile-new-tab' },
]

const nameChangeHandler = async () => {
  try {
    const newName = communityNameInput.value.value
    if (newName.length < 3 || newName.length > 64) {
      popupAlert('Error', "Your community's name must be between 3 and 64 characters long", {
        type: 'error',
      })
      return
    }
    const body = {
      community_id: communityId,
      value: newName,
    }
    const response = await fetch('https://api.maltion.com/mnetwork/update-community-name', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    const response_data = await response.json()
    if (response.ok) {
      fetchedCommunity.value.community.name = newName
      showInfoTag(
        response_data?.message ??
          response_data?.detail ??
          "Your community's name has been changed successfully.",
      )
    } else {
      popup('Error', response_data?.detail || 'An unknown error has occurred.', { type: 'error' })
    }
  } catch (error) {
    popupAlert(
      'Error',
      "An error has occurred while changing the community's description. Check your browser's inspect console for details",
      { type: 'error' },
    )
  }
}

const descriptionChangeHandler = async () => {
  try {
    const newDescription = await markdownPrompt(
      'Enter new description',
      fetchedCommunity.value.community.description,
      {
        minimumLength: 0,
        maximumLength: 1000,
      },
    )
    if (newDescription === null) {
      showInfoTag("Your community's description was not changed.")
      return
    }
    const body = {
      community_id: communityId,
      value: newDescription,
    }
    const response = await fetch('https://api.maltion.com/mnetwork/update-community-description', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    const response_data = await response.json()
    if (response.ok) {
      fetchedCommunity.value.community.description = newDescription
      showInfoTag(
        response_data?.message ??
          response_data?.detail ??
          "Your community's description has been changed successfully.",
      )
    } else {
      popup('Error', response_data?.detail || 'An unknown error has occurred.', { type: 'error' })
    }
  } catch (error) {
    popupAlert(
      'Error',
      "An error has occurred while changing the community's description. Check your browser's inspect console for details",
      { type: 'error' },
    )
  }
}

function switchTab(tabName) {
  const tabs = {
    overview: overviewTab,
    permissions: permissionsTab,
    managers: managersTab,
    advanced: advancedTab,
  }

  const buttons = {
    overview: overviewTabButton,
    permissions: permissionsTabButton,
    managers: managersTabButton,
    advanced: advancedTabButton,
  }

  Object.values(tabs).forEach((tab) => {
    if (tab.value) {
      tab.value.style.display = 'none'
    }
  })

  Object.values(buttons).forEach((button) => {
    button.value?.classList.remove('selected')
  })

  tabs[tabName].value.style.display = 'flex'
  buttons[tabName].value?.classList.add('selected')
}

async function fetchCommunityDetails() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-community?community=${communityId}`,
      { credentials: 'include' },
    ) // this is one of the things i hate most about my api. Why would I ever think community?community looks good? omg. But I'm also too lazy to properly fix it.
    const response_data = await response.json()
    if (response.ok) {
      fetchedCommunity.value = response_data
      communityNameInput.value.value = response_data.community.name
      lockCommunityCheckbox.value.checked = Boolean(response_data.settings.locked)
      allowThreadCreationCheckbox.value.checked = Boolean(response_data.settings.can_add)

      if (
        fetchedCommunity?.value?.community?.author_name?.toLowerCase() ==
        session?.username?.toLowerCase()
      ) {
        iAmTheOwner.value = true
      }
    } else {
      popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
        type: 'error',
      })
    }
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for detatils.",
      { type: 'error' },
    )
  }
}

async function fetchCommunityManagers() {
  try {
    const response = await fetch(
      `https://api.maltion.com/mnetwork/get-community-managers?id=${communityId}`,
    )
    const response_data = await response.json()
    if (response.ok) {
      fetchedCommunityManagers.value = response_data.managers
    } else {
      popupAlert('Error', response_data.detail || 'An unknown error has occurred.', {
        type: 'error',
      })
    }
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for detatils.",
      { type: 'error' },
    )
  }
}

async function updateCommunityPermissions(e) {
  try {
    if (e) e.preventDefault()
    const body = {
      community_id: communityId,
      locked: lockCommunityCheckbox.value.checked,
      can_add: allowThreadCreationCheckbox.value.checked,
    }
    const response = await fetch('https://api.maltion.com/mnetwork/update-community-settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    const response_data = await response.json()
    if (response.ok) {
      ;((fetchedCommunity.value.settings.locked = lockCommunityCheckbox.value.checked),
        (fetchedCommunity.value.settings.can_add = allowThreadCreationCheckbox.value.checked))
      showInfoTag(
        response_data?.message ??
          response_data?.detail ??
          "Your community's permissions settings have been updated successfully.",
      )
    } else {
      popup('Error', response_data?.detail || 'An unknown error has occurred.', { type: 'error' })
    }
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for detatils.",
      { type: 'error' },
    )
  }
}

async function addManager() {
  try {
    const invitedUser = await popupPrompt(
      'Add manager',
      'Enter the username of the person you want as manager. Note that for this to work they must be following this community first.',
    )
    if (invitedUser === null) {
      return
    }
    if (invitedUser.length < 3 || invitedUser.length > 20) {
      showInfoTag("Manager's username must be between 3 and 20 characters long")
      return
    }
    const body = {
      community_id: communityId,
      invitedUser: invitedUser,
    }
    const response = await fetch('https://api.maltion.com/mnetwork/invite-to-manage', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    const response_data = await response.json()
    if (response.ok) {
      fetchCommunityManagers()
      showInfoTag(
        response_data?.message ??
          response_data?.detail ??
          `@${invitedUser.toLowerCase()} has been added as manager successfully.`,
      )
    } else {
      popupAlert('Error', response_data?.detail || 'An unknown error has occurred.', {
        type: 'error',
      })
    }
  } catch (error) {
    console.error(error)
    popupAlert(
      'Error',
      "An error has occurred. Check your browser's Inspect console for detatils.",
      { type: 'error' },
    )
  }
}

function discardNewPermissions() {
  lockCommunityCheckbox.value.checked = fetchedCommunity.value.settings.locked
  allowThreadCreationCheckbox.value.checked = fetchedCommunity.value.settings.can_add
  showInfoTag('Permission changes were discarded.')
}

async function transferCommunityOwnership() {
  const new_owner = await popupPrompt(
    'Transfer community ownership',
    'Enter the username of the new owner',
  )
  if (new_owner === null) return
  if (new_owner.length < 3 || new_owner.length > 20) {
    popupAlert('Error', 'The username of the new owner must be between 3 and 20 characters long.', {
      type: 'error',
    })
    return
  }
  await passwordPrompt('mnetwork/transfer-community-ownership', {
    community_id: communityId,
    new_owner: new_owner,
  })
}

async function deleteCommunity() {
  if (
    !(await popupConfirm(
      'Delete community',
      `This operation cannot be undone. All communities, threads, and posts of "${fetchedCommunity.value.community.name}" will be lost forever, with no way of recovering them. There won't be more warnings after the authorization prompt. Are you sure you want to continue?`,
      { type: 'warning' },
    ))
  )
    return
  await passwordPrompt('mnetwork/delete-community', {
    community_id: communityId,
  })
}

async function handleManagerMenuSelect({ action }) {
  if (!selectedManager.value) {
    popupAlert('Error', 'You have to select a member first.', { type: 'error' })
    return
  }
  switch (action) {
    case 'remove': {
      try {
        const body = {
          community_id: communityId,
          invitedUser: selectedManager.value.username,
        }
        const response = await fetch('https://api.maltion.com/mnetwork/remove-manager', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          credentials: 'include',
          body: JSON.stringify(body),
        })
        const response_data = await response.json()
        if (response.ok) {
          const index = fetchedCommunityManagers.value.findIndex(
            (manager) =>
              manager.username.toLowerCase() == selectedManager.value.username.toLowerCase(),
          )
          if (index != -1) fetchedCommunityManagers.value.splice(index, 1)[0]
          showInfoTag(
            response_data.message ||
              `@${selectedManager?.value?.username?.toLowerCase ?? 'unknown'} is no longer a manager of this community.`,
          )
        } else {
          popupAlert(
            'Error',
            response_data?.detail || response_data?.message || 'An unknown error has occurred.',
            { type: 'error' },
          )
        }
      } catch (error) {
        console.error(error)
        popupAlert(
          'Error',
          "An error has occurred. Check your browser's Inspect console for detatils.",
          { type: 'error' },
        )
      }
      break
    }

    case 'profile': {
      router.push(`/users/${selectedManager.value.username}`)
      break
    }

    case 'profile-new-tab': {
      window.open(`/users/${selectedManager.value.username}`)
      break
    }

    default:
      break
  }
}

function openManagerCMenu(event, user) {
  selectedManager.value = user
  selectedManager.value.username = user.username
  managerContextMenu.value.open(event)
}

onMounted(async () => {
  if (!session.initialized) await initializeSession()
  fetchCommunityDetails()
  fetchCommunityManagers()
})
</script>

<template>
  <div class="detail-header">
    <h2>{{ fetchedCommunity?.community?.name || 'Loading...' }}</h2>
    <p>{{ $t('title.community_settings') }}</p>
  </div>
  <div class="tab-control-wrapper">
    <button
      class="tab-button selected"
      tabindex="0"
      @click="switchTab('overview')"
      ref="overviewTabButton"
    >
      {{ $t('subtitle.overview') }}
    </button>
    <button
      class="tab-button"
      tabindex="0"
      @click="switchTab('permissions')"
      ref="permissionsTabButton"
      v-if="fetchedCommunity.manager"
    >
      {{ $t('subtitle.permissions') }}
    </button>
    <button class="tab-button" tabindex="0" @click="switchTab('managers')" ref="managersTabButton">
      {{ $t('subtitle.managers') }}
    </button>
    <button
      class="tab-button dangerous-tab"
      tabindex="0"
      @click="switchTab('advanced')"
      ref="advancedTabButton"
      v-if="iAmTheOwner"
    >
      {{ $t('subtitle.danger_zone') }}
    </button>
  </div>
  <div class="content-wrapper" ref="overviewTab" style="display: flex">
    <h3>{{ $t('title.comm_information') }}</h3>
    <table :class="{ hide: !fetchedCommunity.manager }">
      <tbody>
        <tr>
          <th>{{ $t('field.community_name') }}</th>
          <td>
            <input
              type="text"
              placeholder="Enter a name for this community"
              ref="communityNameInput"
              @change="nameChangeHandler"
            />
          </td>
        </tr>
        <tr>
          <th>{{ $t('field.community_description') }}</th>
          <td>
            <button @click="descriptionChangeHandler">{{ $t('actions.edit_description') }}</button>
          </td>
        </tr>
      </tbody>
    </table>
    <table>
      <tbody>
        <tr>
          <th>{{ $t('field.community_id') }}</th>
          <td>{{ communityId }}</td>
        </tr>
        <tr>
          <th>{{ $t('field.community_owner') }}</th>
          <td>
            <RouterLink :to="`/users/${fetchedCommunity?.community?.author_name?.toLowerCase()}`">{{
              fetchedCommunity?.community?.author_name
                ? `@${fetchedCommunity?.community?.author_name?.toLowerCase()}`
                : 'Unknown'
            }}</RouterLink>
          </td>
        </tr>
        <tr>
          <th>{{ $t('field.creation_date') }}</th>
          <td>{{ fetchedCommunity?.community?.timestamp?.replace('T', ' ') || 'Unknown' }}</td>
        </tr>
        <tr>
          <th>{{ $t('field.last_activity_time') }}</th>
          <td>{{ fetchedCommunity?.community?.last_activity?.replace('T', ' ') || 'Unknown' }}</td>
        </tr>
        <tr>
          <th>{{ $t('field.last_activity_action') }}</th>
          <td>{{ fetchedCommunity?.community?.activity_detail || 'Unknown' }}</td>
        </tr>
        <tr>
          <th>{{ $t('field.followers') }}</th>
          <td>{{ fetchedCommunity?.community?.follows || 'Unknown' }}</td>
        </tr>
        <tr>
          <th>{{ $t('field.total_unique_views') }}</th>
          <td>{{ fetchedCommunity?.community?.views || 'Unknown' }}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="content-wrapper" ref="permissionsTab">
    <h3>{{ $t('subtitle.permissions') }}</h3>
    <form class="permission-list" @submit="updateCommunityPermissions">
      <h4>{{ $t('title.general') }}</h4>
      <div class="checkbox-wrapper">
        <div class="checkbox">
          <input type="checkbox" name="lock-community-checkbox" ref="lockCommunityCheckbox" />
          <label for="lock-community-checkbox">{{ $t('actions.lock_community') }}</label>
        </div>
        <h5>
          {{ $t('hint.lock_community') }}
        </h5>
      </div>
      <div class="checkbox-wrapper">
        <div class="checkbox">
          <input
            type="checkbox"
            name="allow-thread-creation-checkbox"
            ref="allowThreadCreationCheckbox"
          />
          <label for="allow-thread-creation-checkbox">{{
            $t('actions.allow_thread_creation')
          }}</label>
        </div>
        <h5>
          {{ $t('hint.allow_thread_creation') }}
        </h5>
      </div>
      <div class="button-row">
        <button type="button" @click="discardNewPermissions">
          {{ $t('actions.discard_changes') }}
        </button>
        <button type="submit">{{ $t('actions.apply_changes') }}</button>
      </div>
    </form>
  </div>

  <div class="content-wrapper" ref="managersTab">
    <div class="tab-title">
      <div class="tab-text">
        <h3>{{ $t('subtitle.managers') }}</h3>
        <p v-if="iAmTheOwner">{{ $t('hint.right_click_manager_for_options') }}</p>
        <p v-else>{{ $t('hint.managers_not_owner') }}</p>
      </div>
      <button @click="addManager" v-if="iAmTheOwner">{{ $t('actions.add_manager') }}</button>
    </div>
    <div class="manager-list">
      <UserTag
        v-for="manager in fetchedCommunityManagers"
        :key="manager.id"
        :displayName="manager?.displayName"
        :username="manager?.username"
        @contextmenu.prevent="openManagerCMenu($event, manager)"
      />
      <p class="empty-content" v-if="fetchedCommunityManagers.length == 0">
        {{ $t('hint.no_managers') }}
      </p>
    </div>
  </div>

  <div class="content-wrapper" ref="advancedTab">
    <h3>{{ $t('subtitle.danger_zone') }}</h3>
    <div class="danger-zone red-zone">
      <div class="ui-icon warning-icon"></div>
      <div class="text-part">
        <h3>{{ $t('title.scary_warning') }}</h3>
        <p>
          {{ $t('msg.scary_warning') }}
        </p>
      </div>
    </div>
    <div class="danger-zone">
      <div class="danger-option">
        <div class="option-text">
          <h4>{{ $t('title.transfer_comm_ownership') }}</h4>
          <p>{{ $t('hint.transfer_comm_ownership') }}</p>
        </div>
        <button class="secondary-button" @click="transferCommunityOwnership">
          {{ $t('actions.transfer_ownership') }}
        </button>
      </div>
      <div class="danger-option">
        <div class="option-text">
          <h4>{{ $t('title.delete_community') }}</h4>
          <p>
            {{ $t('hint.delete_community') }}
          </p>
        </div>
        <button class="primary-button danger-button" @click="deleteCommunity">
          {{ $t('actions.delete_community') }}
        </button>
      </div>
    </div>
  </div>

  <ContextMenu
    ref="managerContextMenu"
    :items="managerMenuItems"
    @select="handleManagerMenuSelect"
  />
</template>

<style scoped>
.detail-header {
  display: flex;
  flex-direction: column;
  margin-bottom: 20px;
}

.content-wrapper {
  display: none;
  flex-direction: column;
  width: 100%;
  padding: 5px 0;
  gap: 2px;
}

.tab-control-wrapper {
  display: flex;
  gap: 10px;
  padding: 10px 0;
  border-bottom: 1px solid var(--border-color);
  background-color: var(--body-color-translucid);
  backdrop-filter: blur(10px);
  top: var(--header-height);
  z-index: 80;
  width: var(--content-width);
}

.tab-control-wrapper button {
  background: none;
  border: none;
  padding: 10px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  box-shadow: none;
  font-weight: 500;
  border-radius: 10px;
  user-select: none;
  color: var(--text-color);
}

.tab-control-wrapper button:hover,
.tab-control-wrapper button:focus-visible {
  color: var(--primary);
  outline: none;
}

.tab-control-wrapper .dangerous-tab:hover,
.tab-control-wrapper .dangerous-tab:focus-visible {
  color: #f30;
}

.tab-control-wrapper button:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: 2px;
}

.tab-control-wrapper button.selected {
  color: var(--primary);
  background-color: var(--selected);
}

.tab-control-wrapper .dangerous-tab.selected {
  color: #f50;
  background-color: #f501;
}

.empty-content {
  width: calc(100% - 60px);
  text-align: center;
  margin: auto;
  padding: 30px;
  opacity: 0.5;
  font-size: 14px;
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  padding: 0;
  background: var(--whites);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
  font-size: 14px;
  margin-bottom: 10px;
}

th,
td {
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-color);
}

th {
  width: 35%;
  text-align: left;
  font-weight: 600;
  color: var(--text-color);
  opacity: 0.75;
}

td {
  text-align: right;
  font-weight: 500;
  color: var(--text-color);
  overflow-wrap: anywhere;
}

td input[type='text'] {
  width: calc(100% - 10px);
}

tr:last-child th,
tr:last-child td {
  border-bottom: none;
}

tbody tr {
  transition: background-color 0.2s ease;
}

.content-wrapper h3 {
  margin: 20px 0;
  color: var(--text-subcolor);
}

.content-wrapper h4 {
  color: var(--text-subcolor);
}

tr a {
  text-decoration: none;
}

tr a:hover,
tr a:focus-visible {
  text-decoration: underline;
}

.permission-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.checkbox-wrapper {
  display: flex;
  flex-direction: column;
}

.checkbox-wrapper h5 {
  margin-left: 24px;
  font-weight: 400;
  font-size: 0.8rem;
  opacity: 0.5;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
}

.checkbox input {
  width: 16px;
  height: 16px;
}

.button-row {
  display: flex;
  gap: 5px;
  justify-content: flex-end;
  width: 100%;
  margin: 50px 0;
}

button {
  padding: 5px 10px;
}

.tab-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 20px 0;
}

.tab-title h3 {
  margin: 0;
}

.tab-title .tab-text {
  margin: auto 0;
}

.content-wrapper p {
  font-size: 0.9rem;
  opacity: 0.5;
}

.manager-list {
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--border-color);
}

.danger-zone {
  display: flex;
  flex-direction: column;
  gap: 50px;
}

.red-zone {
  border-radius: 10px;
  padding: 20px;
  background-color: #f501;
  border: 1px solid #f504;
  display: flex;
  flex-direction: row;
  gap: 30px;
  align-items: center;
  margin-bottom: 50px;
}

.red-zone .text-part {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.red-zone .text-part h3,
.red-zone .text-part p {
  margin: 0;
}

.warning-icon {
  -webkit-mask-image: url('@/assets/warning.svg');
  mask-image: url('@/assets/warning.svg');
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
  background-color: #fa1;
}

.danger-option {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.option-text {
  max-width: 70%;
}

.primary-button,
.secondary-button {
  padding: 8px 20px;
  border: none;
  border-radius: 100vh;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
  font-size: 16px;
  user-select: none;
  cursor: pointer;
  transition: 0.08s ease-in;
  display: flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  gap: 5px;
}

.danger-button {
  background-color: #f30;
}

.danger-button:hover,
.danger-button:focus-visible {
  box-shadow: 0 0 10px 5px #f303;
}

.hide {
  display: none;
}

.show {
  display: flex;
}
</style>
