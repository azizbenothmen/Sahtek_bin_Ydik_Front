// Requêtes GraphQL du dashboard médecin (graphql-dashboard via la Gateway).
// Requêtes validées contre le VRAI schéma (schema.graphqls) — raccordées.
// La fiche consolidée est alimentée par l'orchestrateur (couverture SOAP + RDV REST)
// via OrchestratorClient côté graphql-dashboard ; repli si l'orchestrateur ne répond pas.

import { graphqlRequest } from './client.js'

// Passer à true pour retomber sur les données en mémoire (../mock/data.js)
const USE_MOCK = false

const REQUETE_PATIENT = `
  query Patient($id: String!) {
    patient(id: $id) {
      id nom prenom age service pathologie niveauRisque
      constantes { frequenceCardiaque spo2 temperature date }
      alertes { id gravite type message date }
      traitements { medicament posologie dateDebut }
    }
  }
`

const REQUETE_PATIENTS = `
  query Patients($filter: PatientFilter) {
    patients(filter: $filter) {
      id nom prenom age service pathologie niveauRisque
    }
  }
`

const REQUETE_FICHE = `
  query Fiche($alerteId: String!) {
    ficheIntervention(alerteId: $alerteId) {
      id creeLe
      patient { id nom prenom service niveauRisque }
      alerte { id gravite type message date }
      couvertureAssurance
      tauxRemboursement
      rendezVousUrgence
    }
  }
`

export async function fetchPatient(id) {
  if (!USE_MOCK) return (await graphqlRequest(REQUETE_PATIENT, { id })).patient
  const { patients } = await import('../mock/data.js')
  return patients.find((p) => p.id === id) ?? null
}

export async function fetchPatients(filtre = {}) {
  if (!USE_MOCK) return (await graphqlRequest(REQUETE_PATIENTS, { filter: filtre })).patients
  const { patients } = await import('../mock/data.js')
  return patients.filter(
    (p) =>
      (!filtre.service || p.service === filtre.service) &&
      (!filtre.niveauRisque || p.niveauRisque === filtre.niveauRisque),
  )
}

export async function fetchFicheIntervention(alerteId) {
  if (!USE_MOCK) return (await graphqlRequest(REQUETE_FICHE, { alerteId })).ficheIntervention
  const { ficheIntervention } = await import('../mock/data.js')
  return { ...ficheIntervention, alerte: { ...ficheIntervention.alerte, id: alerteId } }
}
