<template>
  <div class="top-options">
    <button>Compose</button>
    <hr />
    <button>Refresh</button>
    <hr />
  </div>
  <div class="all-wrapper">
    <select>
      <option>support@maltion.com</option>
      <option>appeals@maltion.com</option>
    </select>
    <div class="mail-interface">
      <div class="box-list">
        <button>Inbox</button>
        <button>Sent</button>
        <button>Spam</button>
        <button>Trash</button>
      </div>
      <div class="mail-list">
        <p>Mailbox is empty.</p>
      </div>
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
  margin-top: 30px;
}

.top-options {
  display: flex;
  background-color: var(--whites);
  width: 100%;
  height: 30px;
  position: absolute;
  top: 24px;
  left: 0;
  border-bottom: 1px solid var(--border-color);
  overflow: hidden;
}

.top-options button {
  border: none;
  background-color: inherit;
  border-radius: 0;
  box-shadow: none;
}

.top-options button:hover,
.top-options button:focus-visible {
  filter: brightness(0.8);
}

.top-options hr {
  width: 1px;
  height: 60%;
  margin: auto 0;
  background-color: var(--border-color);
}

.mail-list {
  background-color: var(--whites);
  border: 1px solid var(--border-color);
  display: flex;
  flex-grow: 1;
  flex-direction: column;
}

.mail-list p {
  font-size: 0.8rem;
  opacity: 0.6;
  margin: 10px auto;
}

select {
  border-radius: 5px;
}

.mail-interface {
  display: flex;
  flex-grow: 1;
  gap: 8px;
}

.box-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.box-list button {
  width: 100px;
  height: 40px;
}
</style>
