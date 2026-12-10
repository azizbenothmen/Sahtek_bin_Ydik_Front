// Appels REST du portail patient (rest-patient-portal via la Gateway).
// Mocks pour l'instant. Les contrôleurs Patient / RendezVous / Prescription /
// InterventionUrgence n'existent pas encore côté backend — à raccorder dès qu'ils sont là.
// Les formes de données suivent exactement les DTOs Java (RendezVousDto, PatientDto, ...).

import { httpGet, httpPost, httpPut, httpDelete, delai } from './client.js'
import { creneaux, praticiens, rendezVous, prescriptions, profilPatient } from '../mock/data.js'

const USE_MOCK = true

export async function fetchPraticiens() {
  if (!USE_MOCK) return httpGet('/praticiens')
  await delai(200)
  return [...praticiens]
}

export async function fetchCreneaux(idPraticien) {
  if (!USE_MOCK) return httpGet(`/praticiens/${idPraticien}/creneaux`)
  await delai(250)
  return creneaux.filter((c) => c.idPraticien === idPraticien && c.statut === 'LIBRE')
}

export async function fetchRendezVous(idPatient) {
  if (!USE_MOCK) return httpGet(`/patients/${idPatient}/rendez-vous`)
  await delai(250)
  return rendezVous.filter((r) => r.idPatient === idPatient)
}

export async function creerRendezVous({ idPatient, idCreneau, motif }) {
  // POST /rendez-vous — crée le RDV et passe le créneau en OCCUPE
  if (!USE_MOCK) return httpPost('/rendez-vous', { idPatient, idCreneau, motif })
  await delai(400)
  const creneau = creneaux.find((c) => c.id === idCreneau)
  creneau.statut = 'OCCUPE'
  const rdv = {
    id: Date.now(),
    idPatient,
    idCreneau,
    idPraticien: creneau.idPraticien,
    debut: creneau.debut,
    fin: creneau.fin,
    motif,
    statut: 'CONFIRME',
    urgent: false,
  }
  rendezVous.push(rdv)
  return rdv
}

export async function annulerRendezVous(id) {
  if (!USE_MOCK) return httpDelete(`/rendez-vous/${id}`)
  await delai(300)
  const rdv = rendezVous.find((r) => r.id === id)
  rdv.statut = 'ANNULE'
  return rdv
}

export async function fetchPrescriptions(idPatient) {
  if (!USE_MOCK) return httpGet(`/patients/${idPatient}/prescriptions`)
  await delai(250)
  return prescriptions.filter((p) => p.idPatient === idPatient)
}

export async function fetchProfil(idPatient) {
  if (!USE_MOCK) return httpGet(`/patients/${idPatient}`)
  await delai(200)
  return { ...profilPatient }
}

export async function majProfil(idPatient, modifications) {
  // PUT /patients/{id} — nom/prénom/date de naissance en lecture seule côté backend
  if (!USE_MOCK) return httpPut(`/patients/${idPatient}`, modifications)
  await delai(350)
  Object.assign(profilPatient, modifications)
  return { ...profilPatient }
}
