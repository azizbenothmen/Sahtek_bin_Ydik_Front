import { createRouter, createWebHistory } from 'vue-router'
import PatientView from './views/PatientView.vue'
import MedecinView from './views/MedecinView.vue'
import AdminView from './views/AdminView.vue'

// Trois vues, une par rôle (Patient → REST, Médecin → GraphQL + alertes, Admin → orchestrateur)
const routes = [
  { path: '/', redirect: '/patient' },
  { path: '/patient', name: 'patient', component: PatientView },
  { path: '/medecin', name: 'medecin', component: MedecinView },
  { path: '/admin', name: 'admin', component: AdminView },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
