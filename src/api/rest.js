// Appels REST du portail patient (rest-patient-portal via la Gateway).
// Raccordé au backend réel : contrôleurs /api/v1/* (praticiens, creneaux,
// rendez-vous, patients, prescriptions). Formes alignées sur les DTOs Java
// (PraticienDto, PageCreneauxDto, RendezVousDto, PatientDto, PrescriptionDto).

import { httpGet, httpPost, httpPatch, httpDelete } from './client.js'

// Passer à true pour retomber sur les données en mémoire (../mock/data.js)
const USE_MOCK = false

const BASE = '/api/v1'

export async function fetchPraticiens() {
  if (!USE_MOCK) return httpGet(`${BASE}/praticiens`)
  const { praticiens } = await import('../mock/data.js')
  return [...praticiens]
}

export async function fetchCreneaux(idPraticien) {
  // GET /api/v1/creneaux?idPraticien=... — réponse paginée : on prend .contenu
  if (!USE_MOCK) {
    const page = await httpGet(`${BASE}/creneaux?idPraticien=${idPraticien}&taille=20`)
    return page.contenu
  }
  const { creneaux } = await import('../mock/data.js')
  return creneaux.filter((c) => c.idPraticien === idPraticien && c.statut === 'LIBRE')
}

export async function fetchRendezVous(idPatient) {
  if (!USE_MOCK) return httpGet(`${BASE}/rendez-vous?idPatient=${idPatient}`)
  const { rendezVous } = await import('../mock/data.js')
  return rendezVous.filter((r) => r.idPatient === idPatient)
}

export async function creerRendezVous({ idPatient, idCreneau, motif }) {
  // POST /rendez-vous — crée le RDV et passe le créneau en OCCUPE
  if (!USE_MOCK) return httpPost(`${BASE}/rendez-vous`, { idPatient, idCreneau, motif })
  const { creneaux, rendezVous } = await import('../mock/data.js')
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
  if (!USE_MOCK) return httpDelete(`${BASE}/rendez-vous/${id}`)
  const { rendezVous } = await import('../mock/data.js')
  const rdv = rendezVous.find((r) => r.id === id)
  rdv.statut = 'ANNULE'
  return rdv
}

export async function fetchPrescriptions(idPatient) {
  // GET /api/v1/prescriptions?idPatient=... (et non /patients/{id}/prescriptions)
  if (!USE_MOCK) return httpGet(`${BASE}/prescriptions?idPatient=${idPatient}`)
  const { prescriptions } = await import('../mock/data.js')
  return prescriptions.filter((p) => p.idPatient === idPatient)
}

export async function fetchProfil(idPatient) {
  if (!USE_MOCK) return httpGet(`${BASE}/patients/${idPatient}`)
  const { profilPatient } = await import('../mock/data.js')
  return { ...profilPatient }
}

export async function majProfil(idPatient, modifications) {
  // PATCH /patients/{id} — mise à jour partielle (telephone, email, adresse) ;
  // nom/prénom/date de naissance en lecture seule côté backend
  if (!USE_MOCK) return httpPatch(`${BASE}/patients/${idPatient}`, modifications)
  const { profilPatient } = await import('../mock/data.js')
  Object.assign(profilPatient, modifications)
  return { ...profilPatient }
}