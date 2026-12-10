<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="layout">
    <header class="topbar">
      <div class="brand">Smart Healthcare</div>
      <nav class="nav">
        <RouterLink to="/patient">Espace Patient</RouterLink>
        <RouterLink to="/medecin">Dashboard Médecin</RouterLink>
        <RouterLink to="/admin">Administration</RouterLink>
      </nav>
    </header>
    <main class="content">
      <RouterView />
    </main>
    <footer class="footer">Projet SOC — Plateforme Smart Healthcare · données de démonstration</footer>
  </div>
</template>
