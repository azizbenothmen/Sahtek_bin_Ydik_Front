<script setup>
// Vue Médecin — consomme le service GraphQL (dashboard) + les alertes temps réel.
// Le bouton "Simuler une alerte critique" joue le rôle du capteur IoT (capteur.py) :
// alerte CRITIQUE reçue en direct → orchestration (SOAP → REST → consolidation)
// → la fiche d'intervention enrichie s'affiche.
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { fetchPatients, fetchPatient, fetchFicheIntervention } from '../api/graphql.js'
import { subscribeToAlertes, simulerAlerteCritique } from '../api/alerts.js'

const listePatients = ref([])
const filtreService = ref('')
const filtreRisque = ref('')
const idSelectionne = ref('')
const patientChoisi = ref(null)
const alertesLive = ref([])
const fiche = ref(null)
const chargementFiche = ref(false)

let desabonner = null

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'medium' })
const formaterHeure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
const initiales = (p) => (p.prenom[0] ?? '') + (p.nom[0] ?? '')

// Dernière constante mesurée → affichée en tuiles
const derniereConstante = computed(() => patientChoisi.value?.constantes?.[0] ?? null)

async function chargerListe() {
  listePatients.value = await fetchPatients({
    service: filtreService.value || undefined,
    niveauRisque: filtreRisque.value || undefined,
  })
}

async function choisirPatient(p) {
  idSelectionne.value = p.id
  patientChoisi.value = await fetchPatient(p.id)
}

async function onAlerte(alerte) {
  alertesLive.value.unshift(alerte)
  // L'orchestrateur lance le workflow, puis la fiche consolidée est récupérée via GraphQL
  chargementFiche.value = true
  fiche.value = await fetchFicheIntervention(alerte.id)
  chargementFiche.value = false
}

// Déclenche le VRAI workflow via l'orchestrateur : l'incident revient par SSE
// (incident-report), on affiche alors la fiche consolidée côté GraphQL.
async function declencherDemo() {
  fiche.value = null
  await simulerAlerteCritique('P-0001', {
    alertId: 'A-1003',
    alertType: 'TACHYCARDIE',
    message: 'Fréquence cardiaque critique — démo frontend',
  })
}

onMounted(async () => {
  await chargerListe()
  desabonner = subscribeToAlertes(onAlerte)
})

onUnmounted(() => desabonner?.())
</script>

<template>
  <div>
    <div class="page-head">
      <div>
        <h1>Dashboard Médecin</h1>
        <p class="sous-titre" style="margin-bottom: 0">Vue consolidée du service GraphQL · alertes télémétrie en direct</p>
      </div>
      <button class="btn danger" @click="declencherDemo">Simuler une alerte critique</button>
    </div>

    <div v-if="chargementFiche" class="flash">
      Alerte critique reçue — orchestration en cours : vérification des droits CNAM (SOAP) → rendez-vous d'urgence (REST) → consolidation (GraphQL)...
    </div>

    <div v-if="fiche" class="card fiche">
      <div class="fiche-head">
        <h2 style="color: var(--critical)">Fiche d'intervention d'urgence</h2>
        <span class="badge critical">{{ fiche.id }}</span>
      </div>
      <div class="kv"><span class="k">Patient</span><span>{{ fiche.patient.prenom }} {{ fiche.patient.nom }} ({{ fiche.patient.id }}) — {{ fiche.patient.service }}</span></div>
      <div class="kv"><span class="k">Alerte</span><span><span class="badge critical">{{ fiche.alerte.type }}</span> {{ fiche.alerte.message }}</span></div>
      <div class="kv"><span class="k">Couverture assurance</span><span><span class="badge ok">Validée · CNAM</span> taux de remboursement {{ fiche.tauxRemboursement }} %</span></div>
      <div class="kv"><span class="k">Rendez-vous d'urgence</span><span>{{ fiche.rendezVousUrgence }}</span></div>
      <div class="kv"><span class="k">Créée le</span><span>{{ formaterDate(fiche.creeLe) }}</span></div>
    </div>

    <div class="grid grid-2">
      <div class="card" style="margin-bottom: 0">
        <h2>Patients</h2>
        <div class="filters">
          <select v-model="filtreService" @change="chargerListe">
            <option value="">Tous les services</option>
            <option>Cardiologie</option>
            <option>Pneumologie</option>
            <option>Neurologie</option>
          </select>
          <select v-model="filtreRisque" @change="chargerListe">
            <option value="">Tous risques</option>
            <option value="HIGH">Risque élevé</option>
            <option value="MEDIUM">Risque modéré</option>
            <option value="LOW">Risque faible</option>
          </select>
        </div>

        <div
          v-for="p in listePatients"
          :key="p.id"
          class="patient-row"
          :class="{ actif: p.id === idSelectionne }"
          @click="choisirPatient(p)"
        >
          <div class="avatar">{{ initiales(p) }}</div>
          <div style="flex: 1; min-width: 0">
            <div style="font-weight: 600; font-size: 0.95rem">{{ p.prenom }} {{ p.nom }} <span class="muted" style="font-weight: 400">· {{ p.age }} ans</span></div>
            <div class="muted">{{ p.service }} — {{ p.pathologie }}</div>
          </div>
          <span :class="'risque risque-' + p.niveauRisque">{{ p.niveauRisque }}</span>
        </div>
        <p v-if="!listePatients.length" class="vide">Aucun patient ne correspond aux filtres.</p>
      </div>

      <div>
        <div class="card">
          <h2 style="display: flex; align-items: center">Alertes <span class="live"><span class="live-dot"></span>En direct</span></h2>
          <p class="muted" style="margin: 0 0 0.6rem">Flux temps réel du capteur IoT — gRPC → orchestrateur → SSE.</p>
          <div v-for="a in alertesLive" :key="a.id" class="ligne">
            <span><span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'">{{ a.gravite }}</span> {{ a.message }}</span>
            <span class="muted" style="flex: none">{{ formaterHeure(a.date) }}</span>
          </div>
          <p v-if="!alertesLive.length" class="vide">En attente d'alertes...</p>
        </div>

        <div class="card" v-if="patientChoisi">
          <div style="display: flex; align-items: center; gap: 0.9rem; margin-bottom: 0.4rem">
            <div class="avatar" style="width: 52px; height: 52px; font-size: 1rem">{{ initiales(patientChoisi) }}</div>
            <div>
              <h2 style="margin: 0">{{ patientChoisi.prenom }} {{ patientChoisi.nom }}</h2>
              <span class="muted">{{ patientChoisi.age }} ans · {{ patientChoisi.service }} · {{ patientChoisi.pathologie }}</span>
            </div>
          </div>

          <h3>Constantes vitales</h3>
          <div class="stats" v-if="derniereConstante">
            <div class="stat">
              <div class="valeur">{{ derniereConstante.frequenceCardiaque }}<span>bpm</span></div>
              <div class="etiquette">Fréquence cardiaque</div>
              <div class="heure">{{ formaterHeure(derniereConstante.date) }}</div>
            </div>
            <div class="stat">
              <div class="valeur">{{ derniereConstante.spo2 }}<span>%</span></div>
              <div class="etiquette">SpO₂</div>
              <div class="heure">{{ formaterHeure(derniereConstante.date) }}</div>
            </div>
            <div class="stat">
              <div class="valeur">{{ derniereConstante.temperature }}<span>°C</span></div>
              <div class="etiquette">Température</div>
              <div class="heure">{{ formaterHeure(derniereConstante.date) }}</div>
            </div>
          </div>

          <h3>Historique des mesures</h3>
          <table class="table">
            <thead>
              <tr><th>Heure</th><th>FC (bpm)</th><th>SpO₂</th><th>T° (°C)</th></tr>
            </thead>
            <tbody>
              <tr v-for="(c, i) in patientChoisi.constantes" :key="i">
                <td>{{ formaterHeure(c.date) }}</td>
                <td>{{ c.frequenceCardiaque }}</td>
                <td>{{ c.spo2 }} %</td>
                <td>{{ c.temperature }}</td>
              </tr>
            </tbody>
          </table>

          <h3>Alertes récentes</h3>
          <div v-for="a in patientChoisi.alertes" :key="a.id" class="ligne">
            <span><span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'">{{ a.gravite }}</span> {{ a.message }}</span>
            <span class="muted" style="flex: none">{{ formaterHeure(a.date) }}</span>
          </div>
          <p v-if="!patientChoisi.alertes.length" class="vide">Aucune alerte.</p>

          <h3>Traitement en cours</h3>
          <div v-for="(t, i) in patientChoisi.traitements" :key="i" class="ligne">
            <span style="font-weight: 500">{{ t.medicament }}</span>
            <span class="muted">{{ t.posologie }}</span>
          </div>
        </div>

        <div class="card" v-else style="text-align: center; padding: 2.6rem 1.6rem">
          <p class="muted" style="margin: 0">Sélectionnez un patient dans la liste<br />pour consulter son dossier consolidé.</p>
        </div>
      </div>
    </div>
  </div>
</template>
