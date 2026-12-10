// Jeu de données de démonstration.
// Formes alignées sur les contrats réels :
//  - patients / constantes / alertes / fiche → schéma GraphQL (schema.graphqls)
//  - praticiens / creneaux / rendez-vous / prescriptions → DTOs REST (rest-patient-portal)

// ---- Dashboard GraphQL ----

export const patients = [
  {
    id: 'P-0001',
    nom: 'Ben Salah',
    prenom: 'Ahmed',
    age: 68,
    service: 'Cardiologie',
    pathologie: 'Insuffisance cardiaque',
    niveauRisque: 'HIGH',
    constantes: [
      { frequenceCardiaque: 132, spo2: 89, temperature: 37.8, date: iso(-2, 'min') },
      { frequenceCardiaque: 118, spo2: 91, temperature: 37.5, date: iso(-6, 'min') },
      { frequenceCardiaque: 96, spo2: 94, temperature: 37.1, date: iso(-30, 'min') },
    ],
    alertes: [
      { id: 'A-1003', gravite: 'CRITICAL', type: 'TACHYCARDIE', message: 'Fréquence cardiaque 132 bpm — seuil critique dépassé', date: iso(-2, 'min') },
      { id: 'A-1002', gravite: 'WARNING', type: 'SPO2_BAS', message: 'SpO2 à 91% — sous le seuil de 92%', date: iso(-6, 'min') },
    ],
    traitements: [
      { medicament: 'Ramipril', posologie: '5 mg — 1 comprimé matin', dateDebut: iso(-60, 'day') },
      { medicament: 'Furosémide', posologie: '40 mg — 1 comprimé midi', dateDebut: iso(-45, 'day') },
    ],
  },
  {
    id: 'P-0002',
    nom: 'Trabelsi',
    prenom: 'Amira',
    age: 54,
    service: 'Cardiologie',
    pathologie: 'Hypertension artérielle',
    niveauRisque: 'MEDIUM',
    constantes: [
      { frequenceCardiaque: 78, spo2: 97, temperature: 36.7, date: iso(-10, 'min') },
      { frequenceCardiaque: 82, spo2: 96, temperature: 36.8, date: iso(-40, 'min') },
    ],
    alertes: [],
    traitements: [
      { medicament: 'Amlodipine', posologie: '10 mg — 1 comprimé matin', dateDebut: iso(-200, 'day') },
    ],
  },
  {
    id: 'P-0003',
    nom: 'Gharbi',
    prenom: 'Khaled',
    age: 73,
    service: 'Pneumologie',
    pathologie: 'BPCO',
    niveauRisque: 'HIGH',
    constantes: [
      { frequenceCardiaque: 104, spo2: 88, temperature: 38.1, date: iso(-5, 'min') },
      { frequenceCardiaque: 98, spo2: 90, temperature: 37.9, date: iso(-25, 'min') },
    ],
    alertes: [
      { id: 'A-1001', gravite: 'WARNING', type: 'SPO2_BAS', message: 'SpO2 à 88% — sous le seuil de 92%', date: iso(-5, 'min') },
    ],
    traitements: [
      { medicament: 'Salbutamol', posologie: '2 bouffées — si besoin', dateDebut: iso(-90, 'day') },
    ],
  },
  {
    id: 'P-0004',
    nom: 'Mansouri',
    prenom: 'Leila',
    age: 41,
    service: 'Endocrinologie',
    pathologie: 'Diabète type 2',
    niveauRisque: 'LOW',
    constantes: [
      { frequenceCardiaque: 71, spo2: 98, temperature: 36.6, date: iso(-15, 'min') },
    ],
    alertes: [],
    traitements: [
      { medicament: 'Metformine', posologie: '850 mg — 2 comprimés par jour', dateDebut: iso(-400, 'day') },
    ],
  },
]

// Fiche d'intervention consolidée (voir type FicheIntervention du schéma GraphQL)
export const ficheIntervention = {
  id: 'F-2001',
  patient: patients[0],
  alerte: patients[0].alertes[0],
  couvertureAssurance: true,          // résultat du SOAP (verifierDroitsCNAM)
  tauxRemboursement: 80,               // taux CNAM
  rendezVousUrgence: 'RDV-9001 — consultation d\'urgence confirmée',
  creeLe: iso(0, 'min'),
}

// ---- Portail REST ----
// NB : côté REST, idPatient suit le format 8 chiffres (ex. "10000001") des DTOs Java

export const praticiens = [
  { id: 'DR-001', nom: 'Ben Ali', prenom: 'Sami', specialite: 'Cardiologie' },
  { id: 'DR-002', nom: 'Kacem', prenom: 'Nadia', specialite: 'Pneumologie' },
  { id: 'DR-003', nom: 'Haddad', prenom: 'Youssef', specialite: 'Endocrinologie' },
]

export const creneaux = [
  { id: 42, idPraticien: 'DR-001', specialite: 'Cardiologie', debut: iso(1, 'day', 9, 0), fin: iso(1, 'day', 9, 30), statut: 'LIBRE' },
  { id: 43, idPraticien: 'DR-001', specialite: 'Cardiologie', debut: iso(1, 'day', 10, 0), fin: iso(1, 'day', 10, 30), statut: 'LIBRE' },
  { id: 44, idPraticien: 'DR-001', specialite: 'Cardiologie', debut: iso(2, 'day', 11, 0), fin: iso(2, 'day', 11, 30), statut: 'LIBRE' },
  { id: 50, idPraticien: 'DR-002', specialite: 'Pneumologie', debut: iso(1, 'day', 14, 0), fin: iso(1, 'day', 14, 30), statut: 'LIBRE' },
  { id: 51, idPraticien: 'DR-002', specialite: 'Pneumologie', debut: iso(3, 'day', 9, 0), fin: iso(3, 'day', 9, 30), statut: 'LIBRE' },
  { id: 60, idPraticien: 'DR-003', specialite: 'Endocrinologie', debut: iso(2, 'day', 15, 0), fin: iso(2, 'day', 15, 30), statut: 'LIBRE' },
]

export const rendezVous = [
  { id: 1, idPatient: '10000001', idCreneau: 44, idPraticien: 'DR-001', debut: iso(2, 'day', 11, 0), fin: iso(2, 'day', 11, 30), motif: 'Contrôle mensuel', statut: 'CONFIRME', urgent: false },
]

export const prescriptions = [
  {
    id: 1,
    idPatient: '10000001',
    idPraticien: 'DR-001',
    datePrescription: iso(-30, 'day').slice(0, 10),
    medicaments: [
      { nom: 'Ramipril', posologie: '5 mg — 1 comprimé matin' },
      { nom: 'Furosémide', posologie: '40 mg — 1 comprimé midi' },
    ],
  },
]

export const profilPatient = {
  idPatient: '10000001',
  nom: 'Ben Salah',
  prenom: 'Ahmed',
  dateNaissance: '1958-03-12',
  telephone: '+21620123456',
  email: 'ahmed.bensalah@example.tn',
  adresse: '12 rue de la Liberté, Tunis',
}

// ---- État des services (vue Admin — contrat orchestrateur à définir) ----

export const etatServices = [
  { nom: 'grpc-telemetry', protocole: 'gRPC', statut: 'UP', latence: '12 ms' },
  { nom: 'soap-patient-record', protocole: 'SOAP', statut: 'UP', latence: '85 ms' },
  { nom: 'rest-patient-portal', protocole: 'REST', statut: 'UP', latence: '45 ms' },
  { nom: 'graphql-dashboard', protocole: 'GraphQL', statut: 'UP', latence: '60 ms' },
  { nom: 'orchestrator', protocole: '—', statut: 'UP', latence: '30 ms' },
]

// ---- Utilitaires ----

// Date ISO 8601 relative à maintenant (pour une démo toujours "fraîche")
export function iso(offset, unite, heure, minute) {
  const d = new Date()
  if (unite === 'min') d.setMinutes(d.getMinutes() + offset)
  if (unite === 'day') {
    d.setDate(d.getDate() + offset)
    d.setHours(heure ?? 8, minute ?? 0, 0, 0)
  }
  return d.toISOString()
}
