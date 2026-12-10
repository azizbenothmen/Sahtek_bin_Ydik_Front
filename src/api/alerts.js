// Alertes temps réel (télémétrie) — en production : flux SSE/WebSocket
// exposé par l'orchestrateur via la Gateway. Contrat SSE à figer avec l'équipe backend :
//   event: alerte
//   data: { "id": "A-1004", "gravite": "CRITICAL", "type": "TACHYCARDIE", "patientId": "P-0001", ... }
// Pour l'instant : pub/sub en mémoire qui simule le flux (le bouton "Simuler une alerte
// critique" joue le rôle du capteur IoT — capteur.py — côté démo).

import { patients } from '../mock/data.js'

const abonnes = new Set()

// Historique des alertes — alimente la vue Admin
export const historiqueAlertes = []

export function subscribeToAlertes(callback) {
  abonnes.add(callback)
  return () => abonnes.delete(callback)
}

function emettre(alerte) {
  historiqueAlertes.unshift(alerte)
  abonnes.forEach((cb) => cb(alerte))
}

// Simule une alerte CRITIQUE du capteur IoT pour un patient donné
export function simulerAlerteCritique(patientId) {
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

// Exemple de raccordement SSE réel (décommenté le jour J) :
//
// export function subscribeToAlertes(callback) {
//   const source = new EventSource(import.meta.env.VITE_API_URL + '/interventions/alertes')
//   source.addEventListener('alerte', (e) => callback(JSON.parse(e.data)))
//   return () => source.close()
// }
