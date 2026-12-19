<template>
  <div class="all-wrapper">
    <form>
      <div class="form-area">
        <label for="usernameBox">Content type:</label>
        <select>
          <option value="community">Community</option>
          <option value="thread">Thread</option>
          <option value="post">Post</option>
          <option value="dm">Direct message</option>
        </select>
      </div>
      <div class="form-area">
        <label for="idBox">Content ID:</label>
        <input type="number" name="idBox" placeholder="Enter the content ID" />
      </div>
      <hr />
      <div class="form-area">
        <button type="submit" style="margin-left: auto">Get from this window</button>
        <button type="submit">Submit and get options</button>
      </div>
    </form>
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
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-area {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
}

.form-area label {
  opacity: 0.6;
  font-size: 0.9rem;
  width: 100px;
  flex-shrink: 0;
}

hr {
  width: 100%;
  height: 1px;
  background-color: var(--border-color);
  margin: 5px auto;
}

select {
  flex-grow: 1;
  border-radius: 5px;
  width: 100%;
  padding: 5px 16px;
}
</style>
