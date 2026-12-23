<script setup>
import { ref, onMounted } from 'vue'
import { initializeSession, session } from '@/utils/user'
import CommunityTag from '@/components/CommunityTag.vue'
import { useI18n } from 'vue-i18n'
const { t } = useI18n()

const featuredCommunities = ref([])
const followedCommunities = ref([])
const myCommunities = ref([])
let loadedSections = 0

async function fetchCommunities(endpoint, targetRef) {
  try {
    const response = await fetch(endpoint, {
      credentials: 'include',
    })
    if (response.ok) {
      const data = await response.json()
      targetRef.value = data
    } else {
      console.error('Failed to fetch featured communities')
    }
  } catch (err) {
    console.error('Error fetching featured communities:', err)
  }
  loadedSections++
}

onMounted(async () => {
  if (!session.initialized) await initializeSession()
  fetchCommunities('https://api.maltion.com/mnetwork/featured-communities', featuredCommunities)
  if (session.initialized && session.loggedIn)
    fetchCommunities(
      'https://api.maltion.com/mnetwork/get-followed-communities',
      followedCommunities,
    )
  if (session.initialized && session.loggedIn)
    fetchCommunities('https://api.maltion.com/mnetwork/my-communities', myCommunities)
})
</script>

<template>
  <section class="low-margin">
    <div class="detail-header">
      <div class="content">
        <h2>{{ $t('title.mnetwork_communities') }}</h2>
        <p>
          {{ $t('msg.mnetwork_comm_desc1') }}
        </p>
        <p v-if="!session.loggedIn">
          <i18n-t keypath="msg.mnetwork_comm_desc2.msg" tag="span" style="color: inherit">
            <template #signin>
              <a href="https://accounts.maltion.com/login?next=mnetwork">
                {{ t('msg.mnetwork_comm_desc2.signin') }}
              </a>
            </template>

            <template #signup>
              <a href="https://accounts.maltion.com/register">
                {{ t('msg.mnetwork_comm_desc2.signup') }}
              </a>
            </template>
          </i18n-t>
        </p>
      </div>
      <div class="ui-icon community-icon big-icon"></div>
    </div>
  </section>
  <section v-if="followedCommunities.length > 0 && session.loggedIn">
    <div class="detail-header">
      <div class="content">
        <h2>{{ $t('title.communities_you_follow') }}</h2>
      </div>
    </div>
    <div class="community-container-container">
      <div class="community-container" v-if="followedCommunities">
        <CommunityTag
          v-for="community in followedCommunities"
          :key="community.id"
          :name="community.name"
          :description="community.description"
          :last-activity-timestamp="community.last_activity"
          :last-activity-detail="community.activity_detail"
          :id="community.id"
        />
      </div>
    </div>
  </section>
  <section>
    <div class="detail-header">
      <div class="content">
        <h2>{{ $t('title.featured_communities') }}</h2>
      </div>
    </div>
    <p v-if="loadedSections < 3 && featuredCommunities > 0" class="load-msg">Loading...</p>
    <p v-if="loadedSections >= 3 && featuredCommunities.length == 0" class="load-msg">
      {{ $t('hint.no_featured_communities') }}
    </p>
    <div class="community-container-container">
      <div class="community-container" v-if="featuredCommunities">
        <CommunityTag
          v-for="community in featuredCommunities"
          :key="community.id"
          :name="community.name"
          :description="community.description"
          :last-activity-timestamp="community.last_activity"
          :last-activity-detail="community.activity_detail"
          :id="community.id"
        />
      </div>
    </div>
  </section>
  <section v-if="session.loggedIn">
    <div class="detail-header">
      <div class="content">
        <h2>{{ $t('title.your_communities') }}</h2>
      </div>
      <div class="options">
        <RouterLink class="primary-button" to="/new-community">
          <div class="ui-icon add-icon"></div>
          {{ $t('actions.new_community') }}
        </RouterLink>
      </div>
    </div>
    <p v-if="loadedSections < 3" class="load-msg">{{ $t('hint.loading') }}</p>
    <p v-if="loadedSections >= 3 && myCommunities.length == 0" class="load-msg">
      {{ $t('hint.no_own_communities') }}
    </p>
    <div class="community-container-container">
      <div class="community-container" v-if="myCommunities">
        <CommunityTag
          v-for="community in myCommunities"
          :key="community.id"
          :name="community.name"
          :description="community.description"
          :last-activity-timestamp="community.last_activity"
          :last-activity-detail="community.activity_detail"
          :id="community.id"
        />
      </div>
    </div>
  </section>
  <div class="nothing"></div>
</template>

<style scoped>
section {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 32px;
}

.community-container-container {
  position: relative;
}

.community-container {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
}

h2 {
  font-weight: 400;
}

.detail-header {
  margin-bottom: 0;
  padding: 0 16px;
  width: calc(var(--content-width) - 32px);
  display: flex;
  align-items: center;
  gap: 20px;
}

section.low-margin {
  margin-bottom: 0;
}

hr {
  margin: 0 auto;
  width: 98%;
}

.load-msg {
  margin: 50px auto;
}

.big-icon {
  width: 100px;
  height: 100px;
}

.content p {
  color: #888;
  font-size: 14px;
}

.content p a {
  color: var(--primary);
  text-decoration: none;
}

.content p a:hover {
  text-decoration: underline;
}
</style>
