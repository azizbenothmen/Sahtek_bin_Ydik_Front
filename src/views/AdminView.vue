<script setup>
// Vue Admin — consomme l'orchestrateur : état des services + historique des alertes.
// Dépend du contrat /interventions de l'orchestrateur (proposé dans api/orchestrateur.js).
import { onMounted, ref } from 'vue'
import { fetchEtatServices, getHistoriqueAlertes } from '../api/orchestrateur.js'

const services = ref([])
const alertes = ref([])

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })

onMounted(async () => {
  services.value = await fetchEtatServices()
  alertes.value = getHistoriqueAlertes()
})
</script>

<template>
  <div>
    <h1>Administration</h1>
    <p class="sous-titre">État de la plateforme et historique des alertes — servis par l'orchestrateur</p>

    <div class="card">
      <h2>État des services</h2>
      <table class="table">
        <thead>
          <tr><th>Service</th><th>Protocole</th><th>Statut</th><th>Latence</th></tr>
        </thead>
        <tbody>
          <tr v-for="s in services" :key="s.nom">
            <td><code>{{ s.nom }}</code></td>
            <td>{{ s.protocole }}</td>
            <td><span class="badge" :class="s.statut === 'UP' ? 'ok' : 'critical'">{{ s.statut }}</span></td>
            <td>{{ s.latence }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <h2>Historique des alertes</h2>
      <table class="table" v-if="alertes.length">
        <thead>
          <tr><th>Date</th><th>Gravité</th><th>Type</th><th>Patient</th><th>Message</th></tr>
        </thead>
        <tbody>
          <tr v-for="a in alertes" :key="a.id">
            <td>{{ formaterDate(a.date) }}</td>
            <td><span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'">{{ a.gravite }}</span></td>
            <td>{{ a.type }}</td>
            <td>{{ a.patientId }}</td>
            <td>{{ a.message }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else class="vide">Aucune alerte reçue. Déclenchez une alerte critique depuis le Dashboard Médecin.</p>
    </div>
  </div>
</template>
