const SESSION_KEY = 'readease_session'
const API_BASE_URL = 'http://localhost:5000/api/auth'

function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

async function requestAuth(endpoint, payload) {
  let response

  try {
    response = await fetch(`${API_BASE_URL}/${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch (error) {
    throw new Error(
      'Cannot reach the ReadEase backend. Check that it is running and allow local network access in your browser.'
    )
  }

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(data.message || 'The request failed. Please try again.')
  }

  if (!data.token || !data.user) {
    throw new Error('The server response is missing the user session.')
  }

  const session = {
    id: data.user.id,
    name: data.user.name,
    email: data.user.email,
    token: data.token,
  }

  saveSession(session)
  return session
}

export function getSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function register({ name, email, password }) {
  return requestAuth('register', {
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password,
  })
}

export function login(email, password) {
  return requestAuth('login', {
    email: email.trim().toLowerCase(),
    password,
  })
}

export function logout() {
  localStorage.removeItem(SESSION_KEY)
}