'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, Lock, Mail, MessageCircle, ShieldCheck } from 'lucide-react'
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
  const [showPassword, setShowPassword] = useState(false)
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
    <div className="min-h-dvh bg-[#F4F5F7] text-slate-900 flex flex-col justify-between">
      <header className="bg-[#06C755] text-white px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-14">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="inline-flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-white text-[#06C755] flex items-center justify-center shadow-sm">
              <MessageCircle className="w-5 h-5 fill-current" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight leading-none">ORG CHAT</p>
              <p className="text-[11px] text-white/90 mt-0.5">พื้นที่สื่อสารภายในองค์กร</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] bg-black/15 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            บัญชีองค์กร
          </span>
        </div>
      </header>

      <main className="px-4 -mt-9 flex-1 flex items-start justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.08)] p-6 sm:p-7">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-slate-900">เข้าสู่ระบบ</h1>
            <p className="text-xs text-slate-500 mt-1">
              ลงชื่อเข้าใช้ด้วยอีเมลและรหัสผ่านขององค์กร
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3.5">
            <div className="flex items-center gap-2.5 h-12 px-3.5 rounded-2xl bg-slate-100/90 border border-transparent focus-within:bg-white focus-within:border-[#06C755] transition">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="อีเมล (name@company.com)"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 h-12 px-3.5 rounded-2xl bg-slate-100/90 border border-transparent focus-within:bg-white focus-within:border-[#06C755] transition">
              <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="รหัสผ่าน"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex justify-end pt-0.5">
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={resetting}
                className="text-xs font-medium text-slate-500 hover:text-[#06C755] disabled:opacity-50 transition"
              >
                {resetting ? 'กำลังส่งลิงก์...' : 'ลืมรหัสผ่าน?'}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition"
            >
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-slate-200" />
            <span className="text-[11px] text-slate-400">หรือ</span>
            <div className="h-px flex-1 bg-slate-200" />
          </div>

          <Link
            href="/register"
            className="w-full h-11 rounded-2xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium flex items-center justify-center transition"
          >
            สมัครสมาชิกด้วย Invite Code
          </Link>
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-[11px] text-slate-400 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        ระบบแชทภายในองค์กร · เฉพาะสมาชิกที่ได้รับอนุญาต
      </footer>
    </div>
  )
}