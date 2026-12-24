'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const AVATAR_CACHE_KEYS = [
  'org_profile_avatar_v1',
  'org_avatar_url',
  'profile_avatar_url',
]

function clearAvatarCache() {
  if (typeof window === 'undefined') return
  AVATAR_CACHE_KEYS.forEach((k) => localStorage.removeItem(k))
}

export default function LoginPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)
    setInfoMsg(null)

    try {
      const cleanEmail = email.trim()
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (authError || !authData.user) {
        setErrorMsg(authError?.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง')
        return
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('status, role, avatar_url')
        .eq('id', authData.user.id)
        .single()

      if (profileError || !profile) {
        setErrorMsg('ไม่พบข้อมูลโปรไฟล์ในระบบ กรุณาติดต่อ Admin')
        return
      }

      clearAvatarCache()
      if (typeof window !== 'undefined' && profile.avatar_url) {
        localStorage.setItem('org_profile_avatar_v1', profile.avatar_url)
      }

      const nextPath = profile.status === 'ACTIVE' ? '/chat' : '/pending'
      router.refresh()
      if (typeof window !== 'undefined') {
        window.location.replace(nextPath)
      } else {
        router.replace(nextPath)
      }
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  const handleResetPassword = async () => {
    const cleanEmail = email.trim()
    if (!cleanEmail) {
      setErrorMsg('กรุณากรอกอีเมลก่อนกดลืมรหัสผ่าน')
      return
    }
    setResetting(true)
    setErrorMsg(null)
    setInfoMsg(null)

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) {
        setErrorMsg(error.message)
        return
      }
      setInfoMsg('ส่งลิงก์รีเซ็ตรหัสผ่านไปที่อีเมลแล้ว (ตรวจในกล่องจดหมายหรือ Spam)')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-950 text-slate-100 p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold mb-1">เข้าสู่ระบบองค์กร</h1>
        <p className="text-sm text-slate-400 mb-6">
          ลงชื่อเข้าใช้เพื่อเข้าสู่พื้นที่สื่อสารภายใน
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-sm">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-950/60 border border-emerald-700 text-emerald-300 text-sm">
            {infoMsg}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">อีเมล</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium">รหัสผ่าน</label>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={resetting}
                className="text-xs text-blue-400 hover:underline disabled:opacity-50"
              >
                {resetting ? 'กำลังส่ง...' : 'ลืมรหัสผ่าน'}
              </button>
            </div>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="รหัสผ่านของคุณ"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-medium transition"
          >
            {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-400">
          ยังไม่มีบัญชี?{' '}
          <Link href="/register" className="text-blue-400 hover:underline">
            สมัครสมาชิกด้วย Invite Code
          </Link>
        </p>
      </div>
    </div>
  )
}