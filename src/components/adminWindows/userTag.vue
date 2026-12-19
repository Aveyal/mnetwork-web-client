<script setup>
const props = defineProps({
  user_id: { type: Number, required: true },
  username: { type: String, required: true },
  displayName: { type: String },
})
</script>

<template>
  <button class="user-tag">
    <img src="@/assets/default-profile-picture.svg" class="pfp" />
    <div class="user-text">
      <h4>{{ props.displayName ? props.displayName : `@${props.username}` }}</h4>
      <h5>@{{ props.username }}#{{ props.user_id }}</h5>
    </div>
  </button>
</template>

<style scoped>
.user-tag {
  display: flex;
  padding: 5px 8px;
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  border-radius: 4px;
  align-items: center;
  min-height: fit-content;
  flex-shrink: 0;
  gap: 8px;
}

.pfp {
  width: 32px;
  height: 32px;
}

.user-text {
  display: flex;
  flex-direction: column;
}

h4 {
  font-size: 0.9rem;
  font-weight: 500;
}

h5 {
  font-size: 0.8rem;
  font-weight: 400;
  opacity: 0.6;
}
</style>
