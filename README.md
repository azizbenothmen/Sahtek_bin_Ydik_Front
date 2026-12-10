# web-client

Client web unique de la plateforme Smart Healthcare — **Vue 3 + Vite**, volontairement minimal.

Trois vues, une par rôle :

| Vue | Service consommé | Via |
|---|---|---|
| Espace Patient (`/patient`) | `rest-patient-portal` (REST) | Gateway :8080 |
| Dashboard Médecin (`/medecin`) | `graphql-dashboard` (GraphQL) + alertes temps réel (SSE) | Gateway :8080 |
| Administration (`/admin`) | `orchestrator` (contrat `/interventions` à définir) | Gateway :8080 |

## Lancer

```bash
npm install
npm run dev        # http://localhost:5173
```

## Mode mock (important)

Tant que le backend n'est pas raccordé, chaque module de `src/api/` tourne sur des **données mockées**
(`USE_MOCK = true`) dont les formes suivent exactement les contrats réels (DTOs REST, schéma GraphQL).
Le bouton « Simuler une alerte critique » du Dashboard Médecin joue le rôle du capteur IoT
(`capteur.py`) : alerte → orchestration simulée → fiche d'intervention.

**Raccordement quand tout est développé** — dans chaque fichier de `src/api/` :
1. Passer `USE_MOCK = false`
2. Vérifier les chemins (les routes REST/SSE proposées sont en commentaire dans chaque fonction)
3. Copier `.env.example` en `.env` et pointer `VITE_API_URL` vers la Gateway

La structure des requêtes GraphQL est déjà écrite contre le vrai schéma (`schema.graphqls`).

## Structure

```
src/
  api/            ← TOUS les appels réseau, isolés ici (le raccordement ne touche que ces fichiers)
    client.js       base HTTP + helper GraphQL + URL de la Gateway
    rest.js         portail patient (mock)
    graphql.js      dashboard médecin (mock, requêtes réelles déjà écrites)
    alerts.js       alertes temps réel (pub/sub mock — contract SSE proposé en commentaire)
    orchestrateur.js vue Admin (mock — proposition de contrat /interventions)
  mock/data.js    ← jeu de données de démonstration (formats des contrats réels)
  views/          ← les 3 vues (aucun appel réseau dedans)
```
# FrontSOC
