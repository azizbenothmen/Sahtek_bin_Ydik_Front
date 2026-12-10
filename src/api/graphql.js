// Requêtes GraphQL du dashboard médecin (graphql-dashboard via la Gateway).
// Les requêtes ci-dessous sont écrites contre le VRAI schéma (schema.graphqls) :
// elles seront valides telles quelles au raccordement. Seul le corps mocké change.

import { graphqlRequest, delai } from './client.js'
import { patients, ficheIntervention } from '../mock/data.js'

const USE_MOCK = true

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
  await delai(300)
  return patients.find((p) => p.id === id) ?? null
}

export async function fetchPatients(filtre = {}) {
  if (!USE_MOCK) return graphqlRequest(REQUETE_PATIENTS, { filter: filtre }).patients
  await delai(300)
  return patients.filter(
    (p) =>
      (!filtre.service || p.service === filtre.service) &&
      (!filtre.niveauRisque || p.niveauRisque === filtre.niveauRisque),
  )
}

export async function fetchFicheIntervention(alerteId) {
  if (!USE_MOCK) return (await graphqlRequest(REQUETE_FICHE, { alerteId })).ficheIntervention
  // Mock : simule le temps que l'orchestrateur fasse le tour SOAP → REST → GraphQL
  await delai(2500)
  return { ...ficheIntervention, alerte: { ...ficheIntervention.alerte, id: alerteId } }
}
