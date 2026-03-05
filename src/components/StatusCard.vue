<template>
  <div class="card card-medium panel">
    <div class="card-header">
      <h3>预估 Token</h3>
    </div>
    <div class="card-body center-content">
      <div class="big-stat">{{ tokenCount.toLocaleString() }}</div>
      <div class="sub-stat">Total Usage</div>
    </div>
  </div>
</template>

<script setup>
defineProps(['tokenCount'])
</script>

<style scoped>
.card { padding: 24px; display: flex; flex-direction: column; }
.card-medium { grid-column: span 1; grid-row: span 1; }
.card-header { margin-bottom: 20px; }
.card-header h3 { font-size: 0.95rem; font-weight: 600; color: var(--text-sub); text-transform: uppercase; letter-spacing: 0.05em; }
.center-content { display: flex; flex-direction: column; justify-content: center; align-items: center; height: 100%; }
.big-stat { font-size: 3rem; font-weight: 700; letter-spacing: -0.05em; color: var(--text-main); }
.sub-stat { color: var(--text-sub); font-size: 0.9rem; }
</style>