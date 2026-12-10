<script setup>
// Vue Admin — consomme l'orchestrateur : état des services (health checks via la
// Gateway) + historique des incidents (GET /orchestrator/api/v1/incidents).
import { computed, onMounted, ref } from 'vue'
import { fetchEtatServices, fetchHistoriqueIncidents } from '../api/orchestrateur.js'

const services = ref([])
const alertes = ref([])

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })
const estUp = (statut) => typeof statut === 'string' && statut.startsWith('UP')

const servicesActifs = computed(() => services.value.filter((s) => estUp(s.statut)).length)
const protocolesActifs = computed(() => new Set(services.value.map((s) => s.protocole).filter((p) => p && p !== '—')).size)

onMounted(async () => {
  try {
    services.value = await fetchEtatServices()
  } catch (e) {
    console.error(e)
  }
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
    <div class="page-head">
      <div>
        <h1>Administration</h1>
        <p class="sous-titre" style="margin-bottom: 0">Supervision des microservices et historique des incidents — servis par l'orchestrateur</p>
      </div>
      <span class="badge info">Gateway SOC</span>
    </div>

    <!-- Bandeau KPI -->
    <div class="grid-3" style="margin-bottom: 1.25rem">
      <div class="card" style="margin-bottom: 0">
        <div class="stat-top">
          <span class="muted" style="font-weight: 600">Services en ligne</span>
          <span class="icon-tile ok" style="width: 32px; height: 32px; border-radius: 10px" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </span>
        </div>
        <div style="font-size: 1.65rem; font-weight: 800; letter-spacing: -0.03em; margin-top: 0.25rem">
          {{ servicesActifs }} <span class="muted" style="font-size: 0.95rem; font-weight: 600">/ {{ services.length }}</span>
        </div>
      </div>

      <div class="card" style="margin-bottom: 0">
        <div class="stat-top">
          <span class="muted" style="font-weight: 600">Protocoles intégrés</span>
          <span class="icon-tile" style="width: 32px; height: 32px; border-radius: 10px" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="2" width="20" height="8" rx="2" />
              <rect x="2" y="14" width="20" height="8" rx="2" />
              <line x1="6" y1="6" x2="6.01" y2="6" />
              <line x1="6" y1="18" x2="6.01" y2="18" />
            </svg>
          </span>
        </div>
        <div style="font-size: 1.65rem; font-weight: 800; letter-spacing: -0.03em; margin-top: 0.25rem">
          {{ protocolesActifs }}
        </div>
      </div>

      <div class="card" style="margin-bottom: 0">
        <div class="stat-top">
          <span class="muted" style="font-weight: 600">Incidents enregistrés</span>
          <span class="icon-tile warning" style="width: 32px; height: 32px; border-radius: 10px" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
          </span>
        </div>
        <div style="font-size: 1.65rem; font-weight: 800; letter-spacing: -0.03em; margin-top: 0.25rem">
          {{ alertes.length }}
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title-group">
          <span class="icon-tile" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </span>
          <h2>État des services</h2>
        </div>
      </div>
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr><th>Service</th><th>Protocole</th><th>Statut</th><th>Latence</th></tr>
          </thead>
          <tbody>
            <tr v-for="s in services" :key="s.nom">
              <td><code>{{ s.nom }}</code></td>
              <td><span class="badge neutre">{{ s.protocole }}</span></td>
              <td><span class="badge" :class="estUp(s.statut) ? 'ok' : 'critical'">{{ s.statut }}</span></td>
              <td><strong>{{ s.latence }}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title-group">
          <span class="icon-tile warning" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </span>
          <h2>Historique des alertes</h2>
        </div>
      </div>
      <div class="table-wrap" v-if="alertes.length">
        <table class="table">
          <thead>
            <tr><th>Date</th><th>Gravité</th><th>Type</th><th>Patient</th><th>Message</th></tr>
          </thead>
          <tbody>
            <tr v-for="a in alertes" :key="a.id">
              <td>{{ formaterDate(a.date) }}</td>
              <td><span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'">{{ a.gravite }}</span></td>
              <td><span class="badge info">{{ a.type }}</span></td>
              <td><code>{{ a.patientId }}</code></td>
              <td>{{ a.message }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="vide">Aucune alerte reçue. Déclenchez une alerte critique depuis le Dashboard Médecin.</p>
    </div>
  </div>
</template>
