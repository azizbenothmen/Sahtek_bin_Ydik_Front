<script setup>
// Vue Patient — consomme le service REST (portail patient) via la couche api/rest.js
import { computed, onMounted, reactive, ref } from 'vue'
import {
  fetchPraticiens, fetchCreneaux, fetchRendezVous, creerRendezVous,
  annulerRendezVous, fetchPrescriptions, fetchProfil, majProfil,
} from '../api/rest.js'

const ID_PATIENT = 'P-0001' // patient connecté (pas d'authentification dans ce projet)

const praticiens = ref([])
const rdv = ref([])
const ordonnances = ref([])
const profil = reactive({ prenom: '', nom: '', telephone: '', email: '', adresse: '' })
const profilEnregistre = ref(false)

const specialiteFiltre = ref('')
const praticienChoisi = ref('')
const creneauxDispo = ref([])
const motif = ref('')
const message = ref('')

const motifsRapides = ['Contrôle annuel', 'Renouvellement', 'Suivi cardiaque', 'Bilan symptômes']

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
const formaterJour = (iso) => new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
const formaterHeure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

const specialites = computed(() => [...new Set(praticiens.value.map((p) => p.specialite).filter(Boolean))])

const praticiensFiltres = computed(() =>
  specialiteFiltre.value
    ? praticiens.value.filter((p) => p.specialite === specialiteFiltre.value)
    : praticiens.value,
)

const rdvConfirmes = computed(() => rdv.value.filter((r) => r.statut === 'CONFIRME'))
const prochainRdv = computed(() => rdvConfirmes.value[0] ?? null)

const praticienLabel = (idPraticien) => {
  const doc = praticiens.value.find((p) => p.id === idPraticien)
  return doc ? `Dr ${doc.prenom} ${doc.nom}` : `Dr ${idPraticien}`
}

const initialesDoc = (p) => `${p.prenom?.[0] ?? ''}${p.nom?.[0] ?? ''}`

onMounted(async () => {
  try {
    praticiens.value = await fetchPraticiens()
    rdv.value = await fetchRendezVous(ID_PATIENT)
    ordonnances.value = await fetchPrescriptions(ID_PATIENT)
    const p = await fetchProfil(ID_PATIENT)
    if (p) {
      Object.assign(profil, {
        prenom: p.prenom ?? '',
        nom: p.nom ?? '',
        telephone: p.telephone ?? '',
        email: p.email ?? '',
        adresse: p.adresse ?? '',
      })
    }
  } catch (e) {
    console.error(e)
  }
})

async function choisirPraticien(id) {
  if (id) praticienChoisi.value = id
  message.value = ''
  if (!praticienChoisi.value) return
  creneauxDispo.value = await fetchCreneaux(praticienChoisi.value)
}

async function prendre(creneau) {
  message.value = ''
  const nouveau = await creerRendezVous({
    idPatient: ID_PATIENT,
    idCreneau: creneau.id,
    motif: motif.value || 'Consultation',
  })
  rdv.value = await fetchRendezVous(ID_PATIENT)
  creneauxDispo.value = await fetchCreneaux(praticienChoisi.value)
  message.value = `Rendez-vous confirmé le ${formaterDate(nouveau.debut)}`
}

async function annuler(id) {
  await annulerRendezVous(id)
  rdv.value = await fetchRendezVous(ID_PATIENT)
}

async function enregistrerProfil() {
  await majProfil(ID_PATIENT, { telephone: profil.telephone, email: profil.email, adresse: profil.adresse })
  profilEnregistre.value = true
  setTimeout(() => (profilEnregistre.value = false), 2500)
}
</script>

<template>
  <div>
    <!-- Hero Santé façon Ronas IT -->
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
          </svg>
          Espace Patient · Dossier {{ ID_PATIENT }}
        </span>
        <h1>Bonjour{{ profil.prenom ? `, ${profil.prenom}` : '' }}</h1>
        <p>Planifiez vos consultations, suivez vos ordonnances et mettez à jour vos coordonnées en toute simplicité.</p>
      </div>

      <div class="hero-summary">
        <div class="hero-pill-card">
          <div class="label">Prochain rendez-vous</div>
          <div class="val" style="font-size: 1rem">
            {{ prochainRdv ? formaterDate(prochainRdv.debut) : 'Aucun prévu' }}
          </div>
        </div>
        <div class="hero-pill-card">
          <div class="label">RDV confirmés</div>
          <div class="val">{{ rdvConfirmes.length }}</div>
        </div>
        <div class="hero-pill-card">
          <div class="label">Ordonnances</div>
          <div class="val">{{ ordonnances.length }}</div>
        </div>
      </div>
    </section>

    <div v-if="message" class="flash">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
      {{ message }}
    </div>

    <div class="grid-patient">
      <div>
        <!-- Réservation de rendez-vous -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <span class="icon-tile" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="18" height="18" x="3" y="4" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
              </span>
              <div>
                <h2>Prendre un rendez-vous</h2>
                <div class="muted" style="font-size: 0.78rem">Choisissez un spécialiste puis un créneau horaire</div>
              </div>
            </div>
          </div>

          <div v-if="specialites.length" class="specialty-chips">
            <button
              type="button"
              class="chip"
              :class="{ active: specialiteFiltre === '' }"
              @click="specialiteFiltre = ''"
            >
              Toutes spécialités
            </button>
            <button
              v-for="s in specialites"
              :key="s"
              type="button"
              class="chip"
              :class="{ active: specialiteFiltre === s }"
              @click="specialiteFiltre = s"
            >
              {{ s }}
            </button>
          </div>

          <div v-if="praticiensFiltres.length" class="doctor-grid">
            <button
              v-for="p in praticiensFiltres"
              :key="p.id"
              type="button"
              class="doctor-card"
              :class="{ selected: praticienChoisi === p.id }"
              @click="choisirPraticien(p.id)"
            >
              <span class="avatar circle">{{ initialesDoc(p) }}</span>
              <span style="min-width: 0">
                <span class="doctor-name" style="display: block">Dr {{ p.prenom }} {{ p.nom }}</span>
                <span class="doctor-spec" style="display: block">{{ p.specialite }}</span>
              </span>
            </button>
          </div>

          <div class="form">
            <label for="motif-input">Motif de consultation</label>
            <input id="motif-input" v-model="motif" placeholder="Contrôle annuel, renouvellement..." />
            <div class="specialty-chips" style="margin-bottom: 0.1rem">
              <button
                v-for="m in motifsRapides"
                :key="m"
                type="button"
                class="chip"
                :class="{ active: motif === m }"
                @click="motif = m"
              >
                {{ m }}
              </button>
            </div>
          </div>

          <div v-if="creneauxDispo.length" class="slot-grid">
            <div class="slot-card" v-for="c in creneauxDispo" :key="c.id">
              <div>
                <div class="slot-time">{{ formaterHeure(c.debut) }}</div>
                <div class="slot-sub">{{ formaterJour(c.debut) }}</div>
              </div>
              <button class="btn sm" @click="prendre(c)">Réserver</button>
            </div>
          </div>
          <p v-else-if="praticienChoisi" class="vide" style="margin-top: 1rem">Aucun créneau libre pour ce praticien.</p>
          <p v-else class="vide" style="margin-top: 1rem">Sélectionnez un praticien ci-dessus pour voir ses disponibilités.</p>
        </div>

        <!-- Mes rendez-vous -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <span class="icon-tile ok" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </span>
              <h2>Mes rendez-vous</h2>
            </div>
            <span class="badge info">{{ rdv.length }} au total</span>
          </div>

          <div v-if="rdv.length" class="appt-list">
            <div class="appt-item" v-for="r in rdv" :key="r.id">
              <div class="appt-main">
                <span class="icon-tile" style="border-radius: 14px" aria-hidden="true">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M8 2v4M16 2v4M3 10h18" />
                    <rect width="18" height="18" x="3" y="4" rx="2" />
                  </svg>
                </span>
                <div>
                  <div class="appt-title">{{ r.motif }}</div>
                  <div class="appt-meta">
                    {{ formaterDate(r.debut) }}
                    <template v-if="r.idPraticien"> · {{ praticienLabel(r.idPraticien) }}</template>
                  </div>
                </div>
              </div>
              <div class="appt-actions">
                <span v-if="r.urgent" class="badge critical">Urgent</span>
                <span class="badge" :class="r.statut === 'CONFIRME' ? 'ok' : r.statut === 'ANNULE' ? 'neutre' : 'warning'">
                  {{ r.statut }}
                </span>
                <button v-if="r.statut === 'CONFIRME'" class="btn danger-soft" @click="annuler(r.id)">Annuler</button>
              </div>
            </div>
          </div>
          <p v-else class="vide">Aucun rendez-vous pour le moment.</p>
        </div>
      </div>

      <div>
        <!-- Mes prescriptions -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <span class="icon-tile indigo" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7Z" />
                  <path d="m8.5 8.5 7 7" />
                </svg>
              </span>
              <h2>Mes prescriptions</h2>
            </div>
          </div>

          <div v-for="o in ordonnances" :key="o.id" class="rx-card">
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem">
              <strong style="font-size: 0.88rem">{{ praticienLabel(o.idPraticien) }}</strong>
              <span class="badge info">{{ o.datePrescription }}</span>
            </div>
            <div class="rx-meds">
              <div class="rx-med" v-for="(m, i) in o.medicaments" :key="i">
                <span style="font-weight: 700">{{ m.nom }}</span>
                <span class="muted">{{ m.posologie }}</span>
              </div>
            </div>
          </div>
          <p v-if="!ordonnances.length" class="vide">Aucune prescription active.</p>
        </div>

        <!-- Mon profil -->
        <div class="card">
          <div class="card-header">
            <div class="card-title-group">
              <span class="icon-tile" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </span>
              <div>
                <h2>Mon profil</h2>
                <div class="muted" style="font-size: 0.78rem">Coordonnées de contact patient</div>
              </div>
            </div>
          </div>

          <div class="form">
            <label>Téléphone</label>
            <input v-model="profil.telephone" />
            <label>Email</label>
            <input v-model="profil.email" />
            <label>Adresse</label>
            <input v-model="profil.adresse" />
            <div style="display: flex; align-items: center; gap: 0.7rem; margin-top: 0.3rem">
              <button class="btn" @click="enregistrerProfil">Enregistrer</button>
              <span v-if="profilEnregistre" class="badge ok">Enregistré</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
