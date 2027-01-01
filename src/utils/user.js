import { reactive } from 'vue'
import defaultProfilePicture from '@/assets/default-profile-picture.svg'
import { submitAPI } from './api'

const APIURL = 'https://api.maltion.com'
let profilePictureCache = {}

export const session = reactive({
  loggedIn: false,
  displayName: 'Guest',
  username: 'Guest',
  guestName: null,
  guestId: null,
  vip: false,
  profilePicture: defaultProfilePicture,
  initialized: false,
  online_friends: [],
  room_friends: [],
  friend_list: [],
  incoming_friend_requests: [],
  outgoing_friend_requests: [],
  notification_count: 0,
  trust: 0, // 0: unverified (eg: new accounts), 1: verified email (eg: most accounts), 9: invited for moderation (eg: currently no one), 10: moderator (eg: ajs, aveyal, rd_lone_ops), 100: administrator (eg: maltion, exdash)
})

export function is_friend_online(user_id) {
  return session.online_friends.some((friend) => friend.user_id === user_id)
}

export async function getProfilePicture(username) {
  const timestamp = new Date().getTime()
  let newUsername = username
  try {
    newUsername = username.toLowerCase()
  } catch (error) {
    console.warn(error.stack)
  }
  const baseUrl = `https://uploads.maltion.com/pfp/${newUsername}`
  const extensions = ['jpg', 'gif']
  const defaultIcon = 'https://network.maltion.com/resources/DefaultIcon.png'

  if (profilePictureCache[username.toLowerCase()]) {
    return profilePictureCache[username.toLowerCase()]
  }

  const checkUrl = (url) => {
    return new Promise((resolve) => {
      const img = new Image()
      img.onload = () => resolve(true)
      img.onerror = () => resolve(false)
      img.src = url
    })
  }

  for (const ext of extensions) {
    const url = `${baseUrl}.${ext}?cb=${timestamp}`
    const exists = await checkUrl(url)
    if (exists) {
      profilePictureCache[username.toLowerCase()] = url
      return url
    }
  }

  profilePictureCache[username.toLowerCase()] = defaultIcon
  return defaultIcon
}

export async function populateFriendList() {
  try {
    const response1 = await fetch('https://api.maltion.com/friends', {
      credentials: 'include',
    })

    const response2 = await fetch('https://api.maltion.com/friend-requests', {
      credentials: 'include',
    })

    const data1 = await response1.json()
    const data2 = await response2.json()

    if (response1.ok && response2.ok) {
      session.friend_list = data1
      session.outgoing_friend_requests = data2.outgoing
      session.incoming_friend_requests = data2.incoming
    } else {
      return data1.detail || data2.detail
    }
  } catch (error) {
    return error
  }
}

export async function createGuestProfile(nickname) {
  try {
    const body = { nickname: nickname }
    const response = await fetch('https://api.maltion.com/create-guest-profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (response.ok) {
      session.guestName = nickname
      return 0
    } else {
      const response_data = await response.json()
      return response_data
    }
  } catch (error) {
    return error
  }
}

/*
export async function updateNotificationCount() {
  try {
    const response = await fetch("https://api.maltion.com/notifications-preview", { credentials: "include" });
    const response_data = await response.json();
    if (response.ok) {
      session.notification_count = response_data.notifications;
    } else {
      console.warn(response_data.detail);
    }
  } catch (error) {
    console.error(error);
  }
}*/

export async function initializeSession(forceLogin = false) {
  try {
    const response = await fetch(`${APIURL}/get-user-info`, {
      credentials: 'include',
    })

    if (response.ok) {
      const responseData = await response.json()

      if (responseData.userinfo) {
        session.loggedIn = true
        session.username = responseData.userinfo.username?.toLowerCase()
        session.displayName = responseData.userinfo.displayName
        session.vip = responseData.userinfo.premium
        session.trust = responseData.userinfo.trust
        session.profilePicture = await getProfilePicture(session.username)
      } else {
        session.loggedIn = false
      }
      if (responseData.guestinfo) {
        session.guestId = responseData.guestinfo[0]
        session.guestName = responseData.guestinfo[1]
      }

      if (forceLogin && !session.loggedIn) {
        window.location.href = 'https://accounts.maltion.com/login?next=mnetwork'
      }

      if (
        session.friend_list.length == 0 &&
        (session.incoming_friend_requests.length == 0 || session.outgoing_friend_requests == 0)
      ) {
        populateFriendList()
      }
      // updateNotificationCount(); // commented out for some reason i dont remember but you know what they said if it works dont fix it

      await getSettings()

      return true
    }

    session.loggedIn = false
    return false
  } catch (error) {
    console.error(error)
  } finally {
    session.initialized = true
  }
}

export async function getUserById(id) {
  try {
    const response = await fetch(`https://api.maltion.com/get-user-by-id?id=${id}`)
    const response_data = await response.json()
    return response_data?.username
  } catch (error) {
    console.error(error)
  }
}

export async function setProfilePicture(username, image) {
  image.src = await getProfilePicture(username)
}

export async function getSettings() {
  const response = await submitAPI('get-settings', 'GET', 'include')
  if (response.ok) session.settings = await response.json()
  session.settings ??= {}
  session.settings.bgm_volume ??= 5
  session.settings.theme ??= 'light'
  changeTheme(session.settings.theme)
}

export function changeTheme(theme) {
  let link = document.getElementById('theme-stylesheet')

  if (!link) {
    link = document.createElement('link')
    link.id = 'theme-stylesheet'
    link.rel = 'stylesheet'
    document.head.appendChild(link)
  }

  link.href = `/themes/${theme}.css`
}

export function applyCachedTheme() {
  session.settings = JSON.parse(localStorage.getItem('settings'))
  changeTheme(session?.settings?.theme ?? 'light')
}
