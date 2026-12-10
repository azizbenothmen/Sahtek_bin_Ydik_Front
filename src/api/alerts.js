// Alertes temps réel (télémétrie) — flux SSE exposé par la Gateway
// (SseNotificationHub : GET /api/v1/notifications/stream, événement "incident-report").
// L'orchestrateur pousse chaque rapport d'incident à la Gateway en gRPC,
// la Gateway le diffuse en SSE aux clients connectés.
// Le bouton "Simuler une alerte critique" déclenche le VRAI workflow :
// POST /orchestrator/api/v1/incidents → gRPC telemetry → SOAP CNAM → REST intervention.

import { httpPost } from './client.js'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8081'

// Passer à true pour retomber sur le pub/sub en mémoire (démo sans backend)
const USE_MOCK = false

const abonnes = new Set()

// Historique des alertes — alimente la vue Admin
export const historiqueAlertes = []

export function subscribeToAlertes(callback) {
  if (USE_MOCK) {
    abonnes.add(callback)
    return () => abonnes.delete(callback)
  }
  // SSE réel : la Gateway diffuse les rapports d'incident de l'orchestrateur
  const source = new EventSource(`${BASE_URL}/api/v1/notifications/stream`)
  source.addEventListener('incident-report', (e) => {
    const rapport = JSON.parse(e.data)
    const alerte = {
      id: rapport.alertId,
      gravite: rapport.severity,
      type: rapport.alertType,
      message: rapport.message,
      patientId: rapport.patientId,
      date: rapport.timestamp,
      incidentId: rapport.incidentId,
      rendezVousUrgence: rapport.rendezVousUrgence,
    }
    historiqueAlertes.unshift(alerte)
    callback(alerte)
  })
  source.onerror = () => {
    // EventSource se reconnecte tout seul ; on vide juste le cache d'abonnés mock
    abonnes.clear()
  }
  return () => source.close()
}

function emettre(alerte) {
  historiqueAlertes.unshift(alerte)
  abonnes.forEach((cb) => cb(alerte))
}

// Déclenche une alerte CRITIQUE : l'orchestrateur lance le workflow complet
// (SOAP CNAM → REST intervention → consolidation GraphQL → diffusion SSE)
export async function simulerAlerteCritique(patientId, { alertId, alertType = 'TACHYCARDIE', message } = {}) {
  if (!USE_MOCK) {
    const rapport = await httpPost('/orchestrator/api/v1/incidents', {
      patientId,
      alertType,
      severity: 'CRITICAL',
      alertId,
      message: message ?? 'Fréquence cardiaque critique détectée (démo frontend)',
    })
    // Le rapport revient aussi par SSE ; on le met directement dans l'historique
    const alerte = {
      id: rapport.alertId,
      gravite: rapport.severity,
      type: rapport.alertType,
      message: rapport.consolidatedSummary ?? message,
      patientId,
      date: rapport.detectedAt,
      incidentId: rapport.incidentId,
      rendezVousUrgence: rapport.rendezVousUrgence,
    }
    if (!historiqueAlertes.some((a) => a.incidentId === alerte.incidentId)) {
      historiqueAlertes.unshift(alerte)
    }
    return alerte
  }
  const { patients } = await import('../mock/data.js')
  const patient = patients.find((p) => p.id === patientId)
  const alerte = {
    id: 'A-' + (1000 + historiqueAlertes.length + 4),
    gravite: 'CRITICAL',
    type: 'TACHYCARDIE',
    message: `Fréquence cardiaque critique détectée chez ${patient.prenom} ${patient.nom}`,
    patientId,
    date: new Date().toISOString(),
  }
  emettre(alerte)
  return alerte
}