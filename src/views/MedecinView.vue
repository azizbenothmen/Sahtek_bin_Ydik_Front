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
  try {
    listePatients.value = await fetchPatients({
      service: filtreService.value || undefined,
      niveauRisque: filtreRisque.value || undefined,
    })
  } catch (e) {
    console.error(e)
  }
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
        <p class="sous-titre" style="margin-bottom: 0">Vue consolidée GraphQL · télémétrie IoT &amp; alertes en direct</p>
      </div>
      <button class="btn danger" @click="declencherDemo">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
          <path d="M12 9v4M12 17h.01" />
        </svg>
        Simuler une alerte critique
      </button>
    </div>

    <div v-if="chargementFiche" class="flash">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
      </svg>
      Alerte critique reçue — orchestration en cours : vérification CNAM (SOAP) → rendez-vous d'urgence (REST) → consolidation (GraphQL)...
    </div>

    <div v-if="fiche" class="card fiche">
      <div class="fiche-head">
        <div class="card-title-group">
          <span class="icon-tile critical" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
          </span>
          <h2 style="color: var(--critical)">Fiche d'intervention d'urgence</h2>
        </div>
        <span class="badge critical">{{ fiche.id }}</span>
      </div>

      <div class="kv-grid">
        <div class="kv-tile">
          <span class="k">Patient</span>
          <strong>{{ fiche.patient.prenom }} {{ fiche.patient.nom }}</strong>
          <div class="muted">{{ fiche.patient.id }} · {{ fiche.patient.service }}</div>
        </div>
        <div class="kv-tile">
          <span class="k">Alerte détectée</span>
          <div><span class="badge critical">{{ fiche.alerte.type }}</span></div>
          <div class="muted" style="margin-top: 0.25rem">{{ fiche.alerte.message }}</div>
        </div>
        <div class="kv-tile">
          <span class="k">Couverture assurance</span>
          <div><span class="badge ok">Validée · CNAM</span></div>
          <div class="muted" style="margin-top: 0.25rem">Taux de remboursement {{ fiche.tauxRemboursement }} %</div>
        </div>
        <div class="kv-tile">
          <span class="k">Rendez-vous d'urgence</span>
          <strong style="font-size: 0.88rem">{{ fiche.rendezVousUrgence }}</strong>
          <div class="muted" style="margin-top: 0.2rem">Créée le {{ formaterDate(fiche.creeLe) }}</div>
        </div>
      </div>
    </div>

    <div class="grid grid-2">
      <!-- Liste des patients -->
      <div class="card" style="margin-bottom: 0">
        <div class="card-header">
          <div class="card-title-group">
            <span class="icon-tile" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </span>
            <h2>Patients suivis</h2>
          </div>
          <span class="badge info">{{ listePatients.length }}</span>
        </div>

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
            <div style="font-weight: 700; font-size: 0.92rem">
              {{ p.prenom }} {{ p.nom }}
              <span class="muted" style="font-weight: 500">· {{ p.age }} ans</span>
            </div>
            <div class="muted">{{ p.service }} · {{ p.pathologie }}</div>
          </div>
          <span :class="'risque risque-' + p.niveauRisque">{{ p.niveauRisque }}</span>
        </div>
        <p v-if="!listePatients.length" class="vide">Aucun patient ne correspond aux filtres.</p>
      </div>

      <!-- Alertes live + Dossier consolidé -->
      <div>
        <div class="card">
          <div class="card-header" style="margin-bottom: 0.65rem">
            <div class="card-title-group">
              <span class="icon-tile warning" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
                </svg>
              </span>
              <h2>Alertes télémétrie</h2>
            </div>
            <span class="live"><span class="live-dot"></span>En direct</span>
          </div>
          <p class="muted" style="margin: 0 0 0.85rem">Flux temps réel du capteur IoT — gRPC → orchestrateur → SSE.</p>

          <div v-for="a in alertesLive" :key="a.id" class="ligne">
            <span>
              <span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'" style="margin-right: 0.45rem">{{ a.gravite }}</span>
              {{ a.message }}
            </span>
            <span class="muted" style="flex: none">{{ formaterHeure(a.date) }}</span>
          </div>
          <p v-if="!alertesLive.length" class="vide">En attente d'alertes en direct...</p>
        </div>

        <div class="card" v-if="patientChoisi">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.9rem; flex-wrap: wrap; margin-bottom: 0.5rem">
            <div style="display: flex; align-items: center; gap: 0.9rem">
              <div class="avatar" style="width: 54px; height: 54px; font-size: 1.05rem; border-radius: 18px">
                {{ initiales(patientChoisi) }}
              </div>
              <div>
                <h2 style="margin: 0; font-size: 1.2rem">{{ patientChoisi.prenom }} {{ patientChoisi.nom }}</h2>
                <span class="muted">{{ patientChoisi.age }} ans · {{ patientChoisi.service }} · {{ patientChoisi.pathologie }}</span>
              </div>
            </div>
            <span :class="'risque risque-' + patientChoisi.niveauRisque">{{ patientChoisi.niveauRisque }}</span>
          </div>

          <h3>Constantes vitales</h3>
          <div class="stats" v-if="derniereConstante">
            <div class="stat">
              <div class="stat-top">
                <span class="etiquette">Fréquence cardiaque</span>
                <span class="icon-tile critical" style="width: 30px; height: 30px; border-radius: 10px" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  </svg>
                </span>
              </div>
              <div class="valeur">{{ derniereConstante.frequenceCardiaque }}<span>bpm</span></div>
              <div class="heure">Mesuré à {{ formaterHeure(derniereConstante.date) }}</div>
            </div>

            <div class="stat">
              <div class="stat-top">
                <span class="etiquette">SpO₂</span>
                <span class="icon-tile" style="width: 30px; height: 30px; border-radius: 10px" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z" />
                  </svg>
                </span>
              </div>
              <div class="valeur">{{ derniereConstante.spo2 }}<span>%</span></div>
              <div class="heure">Mesuré à {{ formaterHeure(derniereConstante.date) }}</div>
            </div>

            <div class="stat">
              <div class="stat-top">
                <span class="etiquette">Température</span>
                <span class="icon-tile warning" style="width: 30px; height: 30px; border-radius: 10px" aria-hidden="true">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
                  </svg>
                </span>
              </div>
              <div class="valeur">{{ derniereConstante.temperature }}<span>°C</span></div>
              <div class="heure">Mesuré à {{ formaterHeure(derniereConstante.date) }}</div>
            </div>
          </div>

          <h3>Historique des mesures</h3>
          <div class="table-wrap">
            <table class="table">
              <thead>
                <tr><th>Heure</th><th>FC (bpm)</th><th>SpO₂</th><th>T° (°C)</th></tr>
              </thead>
              <tbody>
                <tr v-for="(c, i) in patientChoisi.constantes" :key="i">
                  <td>{{ formaterHeure(c.date) }}</td>
                  <td><strong>{{ c.frequenceCardiaque }}</strong></td>
                  <td>{{ c.spo2 }} %</td>
                  <td>{{ c.temperature }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3>Alertes récentes</h3>
          <div v-for="a in patientChoisi.alertes" :key="a.id" class="ligne">
            <span>
              <span class="badge" :class="a.gravite === 'CRITICAL' ? 'critical' : 'warning'" style="margin-right: 0.45rem">{{ a.gravite }}</span>
              {{ a.message }}
            </span>
            <span class="muted" style="flex: none">{{ formaterHeure(a.date) }}</span>
          </div>
          <p v-if="!patientChoisi.alertes.length" class="vide">Aucune alerte récente.</p>

          <h3>Traitement en cours</h3>
          <div class="rx-meds">
            <div v-for="(t, i) in patientChoisi.traitements" :key="i" class="rx-med">
              <span style="font-weight: 700">{{ t.medicament }}</span>
              <span class="muted">{{ t.posologie }}</span>
            </div>
          </div>
        </div>

        <div class="card empty-illustration" v-else>
          <span class="empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="M12 18v-6M9 15h6" />
            </svg>
          </span>
          <div>
            <strong style="display: block; margin-bottom: 0.25rem">Dossier patient consolidé</strong>
            <p class="muted" style="margin: 0">Sélectionnez un patient dans la liste pour afficher ses constantes vitales, alertes et traitements.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
