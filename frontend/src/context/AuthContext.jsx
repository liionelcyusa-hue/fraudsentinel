import React, { createContext, useContext, useState } from 'react'
import api from '../lib/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(() => {
    try { return JSON.parse(localStorage.getItem('fs_admin')) } catch { return null }
  })
  const [loading, setLoading] = useState(false)

  const persist = (data) => {
    localStorage.setItem('fs_token', data.token)
    localStorage.setItem('fs_admin', JSON.stringify(data.admin))
    setAdmin(data.admin)
  }

  const register = async (name, email, password, role = 'analyst') => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/register', { name, email, password, role })
      if (data.success) { persist(data.data); return { success: true } }
      return { success: false, message: data.message }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Registration failed' }
    } finally { setLoading(false) }
  }

  const login = async (email, password) => {
    setLoading(true)
    try {
      const { data } = await api.post('/auth/login', { email, password })
      if (data.success) { persist(data.data); return { success: true } }
      return { success: false, message: data.message }
    } catch (err) {
      return { success: false, message: err.response?.data?.message || 'Login failed' }
    } finally { setLoading(false) }
  }

  const logout = async () => {
    try { await api.post('/auth/logout') } catch {}
    localStorage.removeItem('fs_token')
    localStorage.removeItem('fs_admin')
    setAdmin(null)
  }

  return (
    <AuthContext.Provider value={{ admin, register, login, logout, loading, isAuthenticated: !!admin }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
