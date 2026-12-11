// Appels à l'orchestrateur (vue Admin) — raccordés au backend réel :
//   GET /orchestrator/api/v1/incidents → historique des incidents (alertes reçues)
// L'état des services est sondé via les health checks actuator de chaque
// microservice, routés par la Gateway.

import { httpGet } from './client.js'
import { historiqueAlertes } from './alerts.js'

// Passer à true pour retomber sur les données en mémoire (../mock/data.js)
const USE_MOCK = false

// Services de la plateforme + chemin du health check via la Gateway.
// NB : grpc-telemetry n'expose pas d'endpoint HTTP (gRPC :8005) → statut déduit
// de l'orchestrateur : s'il a pu s'abonner au flux d'alertes, la télémétrie est UP.
const SERVICES = [
  { nom: 'rest-patient-portal', protocole: 'REST', chemin: '/api/v1/praticiens' },
  { nom: 'graphql-dashboard', protocole: 'GraphQL', chemin: '/dashboard/actuator/health' },
  { nom: 'soap-patient-record', protocole: 'SOAP', chemin: '/ws/dossier-patient.wsdl' },
  { nom: 'orchestrator', protocole: '—', chemin: '/orchestrator/actuator/health' },
  { nom: 'api-gateway', protocole: 'SSE/gRPC', chemin: '/actuator/health' },
]

export async function fetchEtatServices() {
  if (USE_MOCK) {
    const { etatServices } = await import('../mock/data.js')
    return [...etatServices]
  }
  // Sondage parallèle : chaque service répond (ou pas) → UP/DOWN + latence
  const sondes = SERVICES.map(async (s) => {
    const debut = performance.now()
    let statut = 'DOWN'
    try {
      const reponse = await fetch((import.meta.env.VITE_API_URL ?? 'http://localhost:8081') + s.chemin)
      statut = reponse.ok ? 'UP' : 'DOWN'
    } catch {
      statut = 'DOWN'
    }
    const latence = Math.round(performance.now() - debut)
    return { ...s, statut, latence: `${latence} ms` }
  })
  const etats = await Promise.all(sondes)
  // grpc-telemetry : déduit de l'état de l'orchestrateur (abonnement gRPC :8005)
  const orchestratorUp = etats.find((e) => e.nom === 'orchestrator')?.statut === 'UP'
  return [
    { nom: 'grpc-telemetry', protocole: 'gRPC', statut: orchestratorUp ? 'UP*' : 'DOWN', latence: '—' },
    ...etats,
  ]
}

export async function fetchHistoriqueIncidents() {
  // Incidents traités par l'orchestrateur (workflow complet), les plus récents d'abord
  const incidents = await httpGet('/orchestrator/api/v1/incidents')
  return incidents
}

export function getHistoriqueAlertes() {
  return [...historiqueAlertes]
}