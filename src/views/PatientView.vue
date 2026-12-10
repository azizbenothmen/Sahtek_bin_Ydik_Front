<script setup>
// Vue Patient — consomme le service REST (portail patient) via la couche api/rest.js
import { onMounted, reactive, ref } from 'vue'
import {
  fetchPraticiens, fetchCreneaux, fetchRendezVous, creerRendezVous,
  annulerRendezVous, fetchPrescriptions, fetchProfil, majProfil,
} from '../api/rest.js'

const ID_PATIENT = '10000001' // patient connecté (pas d'authentification dans ce projet)

const praticiens = ref([])
const rdv = ref([])
const ordonnances = ref([])
const profil = reactive({ telephone: '', email: '', adresse: '' })
const profilEnregistre = ref(false)

const praticienChoisi = ref('')
const creneauxDispo = ref([])
const motif = ref('')
const message = ref('')

const formaterDate = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

onMounted(async () => {
  praticiens.value = await fetchPraticiens()
  rdv.value = await fetchRendezVous(ID_PATIENT)
  ordonnances.value = await fetchPrescriptions(ID_PATIENT)
  const p = await fetchProfil(ID_PATIENT)
  Object.assign(profil, { telephone: p.telephone, email: p.email, adresse: p.adresse })
})

async function choisirPraticien() {
  message.value = ''
  creneauxDispo.value = await fetchCreneaux(praticienChoisi.value)
}

async function prendre(creneau) {
  message.value = ''
  const nouveau = await creerRendezVous({ idPatient: ID_PATIENT, idCreneau: creneau.id, motif: motif.value || 'Consultation' })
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
    <h1>Espace Patient</h1>
    <p class="sous-titre">Rendez-vous, prescriptions et profil — servis par l'API REST</p>

    <div v-if="message" class="flash">{{ message }}</div>

    <div class="card">
      <h2>Mes rendez-vous</h2>
      <table class="table" v-if="rdv.length">
        <thead>
          <tr><th>Date</th><th>Motif</th><th>Statut</th><th>Urgent</th><th></th></tr>
        </thead>
        <tbody>
          <tr v-for="r in rdv" :key="r.id">
            <td>{{ formaterDate(r.debut) }}</td>
            <td>{{ r.motif }}</td>
            <td>
              <span class="badge" :class="r.statut === 'CONFIRME' ? 'ok' : r.statut === 'ANNULE' ? 'neutre' : 'warning'">{{ r.statut }}</span>
            </td>
            <td>{{ r.urgent ? 'Oui' : 'Non' }}</td>
            <td>
              <button v-if="r.statut === 'CONFIRME'" class="btn danger" @click="annuler(r.id)">Annuler</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p v-else class="vide">Aucun rendez-vous pour le moment.</p>
    </div>

    <div class="card">
      <h2>Prendre un rendez-vous</h2>
      <div class="form">
        <label>Praticien</label>
        <select v-model="praticienChoisi" @change="choisirPraticien">
          <option value="" disabled>— Choisir un praticien —</option>
          <option v-for="p in praticiens" :key="p.id" :value="p.id">
            Dr {{ p.prenom }} {{ p.nom }} — {{ p.specialite }}
          </option>
        </select>
        <label>Motif</label>
        <input v-model="motif" placeholder="Contrôle annuel, renouvellement..." />
      </div>
      <div v-if="creneauxDispo.length" style="margin-top: 0.9rem">
        <div class="ligne" v-for="c in creneauxDispo" :key="c.id">
          <span>{{ formaterDate(c.debut) }}</span>
          <button class="btn" @click="prendre(c)">Réserver</button>
        </div>
      </div>
      <p v-else-if="praticienChoisi" class="vide">Aucun créneau libre pour ce praticien.</p>
    </div>

    <div class="card">
      <h2>Mes prescriptions</h2>
      <div v-for="o in ordonnances" :key="o.id" style="margin-bottom: 0.8rem">
        <div class="ligne">
          <span>Ordonnance du {{ o.datePrescription }} — Dr {{ o.idPraticien }}</span>
        </div>
        <ul class="muted" style="margin: 0.3rem 0 0; padding-left: 1.2rem">
          <li v-for="(m, i) in o.medicaments" :key="i">{{ m.nom }} — {{ m.posologie }}</li>
        </ul>
      </div>
      <p v-if="!ordonnances.length" class="vide">Aucune prescription.</p>
    </div>

    <div class="card">
      <h2>Mon profil</h2>
      <div class="form">
        <label>Téléphone</label>
        <input v-model="profil.telephone" />
        <label>Email</label>
        <input v-model="profil.email" />
        <label>Adresse</label>
        <input v-model="profil.adresse" />
        <div>
          <button class="btn" @click="enregistrerProfil">Enregistrer</button>
          <span v-if="profilEnregistre" class="badge ok" style="margin-left: 0.6rem">Enregistré</span>
        </div>
      </div>
    </div>
  </div>
</template>
