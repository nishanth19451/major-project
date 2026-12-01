import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import * as auth from '../lib/auth.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setUser(auth.getSession())
    setReady(true)
  }, [])

  const value = useMemo(
    () => ({
      user,
      ready,
      isLoggedIn: Boolean(user),
      login: async (email, password) => {
        const session = await auth.login(email, password)
        setUser(session)
        return session
      },

      register: async (payload) => {
        const session = await auth.register(payload)
        setUser(session)
        return session
      },
      
      logout: () => {
        auth.logout()
        setUser(null)
      },
       }),
   
[user, ready],
  )

return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
