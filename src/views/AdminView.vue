<script setup>
// Vue Admin — consomme l'orchestrateur : état des services (health checks via la
// Gateway) + historique des incidents (GET /orchestrator/api/v1/incidents).
import { onMounted, ref } from 'vue'
import { fetchEtatServices, fetchHistoriqueIncidents } from '../api/orchestrateur.js'

const services = ref([])
const alertes = ref([])

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })

onMounted(async () => {
  services.value = await fetchEtatServices()
  // Historique réel des incidents traités par l'orchestrateur (les plus récents d'abord)
  try {
    const incidents = await fetchHistoriqueIncidents()
    alertes.value = incidents.map((i) => ({
      id: i.alertId ?? i.incidentId,
      gravite: i.severity,
      type: i.alertType,
      patientId: i.patientId,
      message: i.consolidatedSummary ?? i.failureReason ?? '',
      date: i.detectedAt,
    }))
  } catch {
    alertes.value = []
  }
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
