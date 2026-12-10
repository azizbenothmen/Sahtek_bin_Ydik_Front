// Point de raccordement unique vers l'API Gateway (:8080).
// Tant que les services ne sont pas reliés, les modules api/*.js travaillent sur des mocks.
// Le jour J : désactiver les mocks dans chaque module — ces helpers deviennent actifs.

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8081'

export async function httpGet(path) {
  const reponse = await fetch(BASE_URL + path)
  if (!reponse.ok) throw new Error(`GET ${path} → ${reponse.status}`)
  return reponse.json()
}

export async function httpPost(path, body) {
  const reponse = await fetch(BASE_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!reponse.ok) throw new Error(`POST ${path} → ${reponse.status}`)
  return reponse.json()
}

export async function httpPut(path, body) {
  const reponse = await fetch(BASE_URL + path, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!reponse.ok) throw new Error(`PUT ${path} → ${reponse.status}`)
  return reponse.json()
}

export async function httpDelete(path) {
  const reponse = await fetch(BASE_URL + path, { method: 'DELETE' })
  if (!reponse.ok) throw new Error(`DELETE ${path} → ${reponse.status}`)
  return reponse.json()
}

// PATCH — mise à jour partielle (ex: profil patient côté REST)
export async function httpPatch(path, body) {
  const reponse = await fetch(BASE_URL + path, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!reponse.ok) throw new Error(`PATCH ${path} → ${reponse.status}`)
  return reponse.json()
}

// Une requête GraphQL = un POST avec la requête et ses variables dans le corps
export async function graphqlRequest(query, variables = {}) {
  const reponse = await fetch(BASE_URL + '/graphql', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, variables }),
  })
  const corps = await reponse.json()
  if (corps.errors) throw new Error(`GraphQL : ${corps.errors[0].message}`)
  return corps.data
}

// Simule la latence réseau pour que les mocks se comportent comme des vrais appels
export const delai = (ms = 300) => new Promise((r) => setTimeout(r, ms))
