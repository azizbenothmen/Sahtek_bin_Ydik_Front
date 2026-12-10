// Appels à l'orchestrateur (vue Admin) — contrat /interventions NON ENCORE DÉFINI côté backend.
// Ce module sert aussi de proposition de contrat pour l'équipe :
//   GET /interventions/etat-services → état de santé de chaque microservice
//   GET /interventions/alertes      → historique des alertes reçues

import { httpGet, delai } from './client.js'
import { etatServices } from '../mock/data.js'
import { historiqueAlertes } from './alerts.js'

const USE_MOCK = true

export async function fetchEtatServices() {
  if (!USE_MOCK) return httpGet('/interventions/etat-services')
  await delai(250)
  return [...etatServices]
}

export function getHistoriqueAlertes() {
  return [...historiqueAlertes]
}
