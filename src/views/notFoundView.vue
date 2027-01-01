<template>
  <section>
    <div class="detail-header">
      <h1>404 Not Found</h1>
      <p>That's an HTTPs client error (so it's your fault).</p>
      <p>Try using the search bar to find that content.</p>
    </div>
    <img src="@/assets/serverErrorPNG.png" />
  </section>
</template>

<style scoped>
section {
  display: flex;
  align-items: center;
}

.detail-header {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-bottom: 20px;
  padding-bottom: 40px;
}

img {
  width: 100px;
  margin: 30px auto;
}
</style>
