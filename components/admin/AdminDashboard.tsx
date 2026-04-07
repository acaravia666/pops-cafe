"use client"

import React, { useState, useEffect } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { getOrdersTimeline } from '@/lib/api-client'
import AdminOrderList from './AdminOrderList'
import MenuManager from './MenuManager'
import { Layers, UtensilsCrossed, LogOut, Loader2, Sparkles } from 'lucide-react'

export default function AdminDashboard() {
  const [password, setPassword] = useState('')
  const [authed, setAuthed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<'orders' | 'menu'>('orders')

  useEffect(() => {
    const stored = sessionStorage.getItem('admin_password')
    if (stored) {
      setPassword(stored)
      validatePassword(stored)
    } else {
      setLoading(false)
    }
  }, [])

  const validatePassword = async (pwd: string) => {
    setLoading(true)
    setError('')
    try {
      await getOrdersTimeline(pwd)
      sessionStorage.setItem('admin_password', pwd)
      setAuthed(true)
    } catch {
      setError('Contraseña incorrecta o permisos insuficientes.')
      sessionStorage.removeItem('admin_password')
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    validatePassword(password)
  }

  const handleLogout = () => {
    sessionStorage.removeItem('admin_password')
    setAuthed(false)
    setPassword('')
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-900">
        <Loader2 className="h-10 w-10 animate-spin text-brand-purple" />
      </div>
    )
  }

  if (!authed) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-900">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/4 h-96 w-96 rounded-full bg-brand-purple/20 blur-[128px]" />
        <div className="absolute bottom-1/4 right-1/4 h-96 w-96 rounded-full bg-brand-coral/10 blur-[128px]" />
        
        <Card className="relative w-full max-w-sm border border-slate-800 bg-slate-900/50 p-8 text-center shadow-2xl backdrop-blur-xl">
          <div className="mb-6 flex justify-center">
            <div className="flex h-20 w-auto items-center justify-center rounded-2xl bg-white shadow-inner px-4 py-2">
              <img src="/logo.png" alt="Pops Logo" className="h-10 w-auto object-contain" />
            </div>
          </div>
          <h1 className="mb-2 font-display text-2xl text-white">Pops Staff Hub</h1>
          <p className="mb-8 text-sm text-slate-400">Ingresa la clave de administración</p>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="bg-slate-800/50 border-slate-700 text-center text-white placeholder:text-slate-500 focus:border-brand-purple focus:ring-brand-purple/20"
              />
            </div>
            {error && <p className="text-sm font-medium text-brand-coral">{error}</p>}
            <Button type="submit" className="w-full bg-brand-purple hover:bg-purple-600 shadow-lg shadow-purple-500/25" size="lg">
              Acceder al panel
            </Button>
          </form>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col md:flex-row font-sans">
      {/* Sidebar Desktop / Top Nav Mobile */}
      <div className="flex flex-row md:flex-col bg-slate-900 text-slate-300 md:w-72 md:min-h-screen justify-between md:justify-start shadow-xl z-10 transition-all">
        <div className="flex items-center gap-3 p-4 md:p-6 border-b border-slate-800">
          <div className="flex h-10 w-auto flex-shrink-0 items-center justify-center rounded-xl bg-white shadow-inner px-2 py-1">
            <img src="/logo.png" alt="Logo" className="h-full w-auto object-contain" />
          </div>
          <div className="hidden md:block">
            <h1 className="font-display text-lg text-white leading-tight">Pops Admin</h1>
            <p className="text-xs text-slate-500 font-medium tracking-wide uppercase">Staff Dashboard</p>
          </div>
        </div>
        
        <div className="flex flex-row md:flex-col gap-1 p-2 md:p-4 flex-1">
          <button 
            onClick={() => setTab('orders')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
              tab === 'orders' 
                ? 'bg-brand-purple/10 text-brand-purple shadow-sm ring-1 ring-brand-purple/20' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <Layers className="h-5 w-5" />
            <span className="hidden md:block">Pedidos en Vivo</span>
          </button>
          
          <button 
            onClick={() => setTab('menu')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200 ${
              tab === 'menu' 
                ? 'bg-brand-purple/10 text-brand-purple shadow-sm ring-1 ring-brand-purple/20' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <UtensilsCrossed className="h-5 w-5" />
            <span className="hidden md:block">Disponibilidad Menú</span>
          </button>
        </div>

        <div className="p-2 md:p-4 mt-auto border-t border-slate-800">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center md:justify-start gap-3 px-4 py-3 rounded-xl font-medium text-slate-400 hover:bg-slate-800/80 hover:text-red-400 transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span className="hidden md:block">Cerrar Sesión</span>
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-4 md:p-8 md:pt-10">
        <div className="max-w-7xl mx-auto">
          {tab === 'orders' ? <AdminOrderList password={password} /> : <MenuManager password={password} />}
        </div>
      </div>
    </div>
  )
}

