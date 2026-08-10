const USERS_KEY = 'readease_users'
const SESSION_KEY = 'readease_session'

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore corrupt storage */
  }

  const demoUser = {
    id: crypto.randomUUID(),
    name: 'Alex',
    email: 'demo@readease.app',
    password: 'demo1234',
  }
  localStorage.setItem(USERS_KEY, JSON.stringify([demoUser]))
  return [demoUser]
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function login(email, password) {
  const normalized = email.trim().toLowerCase()
  const user = readUsers().find(
    (u) => u.email.toLowerCase() === normalized && u.password === password,
  )

  if (!user) {
    throw new Error('Email or password is incorrect. Please try again.')
  }

  const session = { id: user.id, name: user.name, email: user.email }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function register({ name, email, password }) {
  const trimmedName = name.trim()
  const normalized = email.trim().toLowerCase()

  if (!trimmedName) throw new Error('Please enter your name.')
  if (!normalized.includes('@')) throw new Error('Please enter a valid email.')
  if (password.length < 8) throw new Error('Password must be at least 8 characters.')

  const users = readUsers()
  if (users.some((u) => u.email.toLowerCase() === normalized)) {
    throw new Error('An account with this email already exists.')
  }

  const newUser = {
    id: crypto.randomUUID(),
    name: trimmedName,
    email: normalized,
    password,
  }

  writeUsers([...users, newUser])

  const session = { id: newUser.id, name: newUser.name, email: newUser.email }
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  return session
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}
