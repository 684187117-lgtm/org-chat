'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, Lock, MessageCircle, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [ready, setReady] = useState(false)
  const [hasSession, setHasSession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const initRecoverySession = async () => {
      try {
        const url = new URL(window.location.href)
        const code = url.searchParams.get('code')
        const tokenHash = url.searchParams.get('token_hash')
        const type = url.searchParams.get('type')

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code)
          if (error && active) {
            setErrorMsg('ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว')
          }
        } else if (tokenHash && type === 'recovery') {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery',
          })
          if (error && active) {
            setErrorMsg('ลิงก์รีเซ็ตรหัสผ่านไม่ถูกต้องหรือหมดอายุแล้ว')
          }
        }

        const { data } = await supabase.auth.getSession()
        if (active) {
          setHasSession(Boolean(data.session))
          setReady(true)
        }
      } catch {
        if (active) {
          setErrorMsg('ไม่สามารถตรวจสอบลิงก์รีเซ็ตรหัสผ่านได้')
          setReady(true)
        }
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') {
        setHasSession(Boolean(session))
        setReady(true)
      }
    })

    void initRecoverySession()

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [supabase])

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)

    if (password.length < 6) {
      setErrorMsg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('รหัสผ่านทั้งสองช่องไม่ตรงกัน')
      return
    }

    setSaving(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        setErrorMsg(error.message || 'เปลี่ยนรหัสผ่านไม่สำเร็จ')
        return
      }

      setSuccessMsg('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว กำลังพาไปหน้าเข้าสู่ระบบ...')
      await supabase.auth.signOut()

      setTimeout(() => {
        router.replace('/login')
      }, 1200)
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง')
    } finally {
      setSaving(false)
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
              <p className="text-[11px] text-white/90 mt-0.5">ตั้งรหัสผ่านใหม่</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-[11px] bg-black/15 px-2.5 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            กู้คืนบัญชี
          </span>
        </div>
      </header>

      <main className="px-4 -mt-9 flex-1 flex items-start justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-[0_12px_32px_rgba(15,23,42,0.08)] p-6 sm:p-7">
          <div className="text-center mb-6">
            <h1 className="text-xl font-bold text-slate-900">รีเซ็ตรหัสผ่าน</h1>
            <p className="text-xs text-slate-500 mt-1">
              กรอกรหัสผ่านใหม่เพื่อใช้งานบัญชีองค์กร
            </p>
          </div>

          {errorMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs">
              {successMsg}
            </div>
          )}

          {!ready ? (
            <div className="py-8 text-center text-sm text-slate-500">
              กำลังตรวจสอบลิงก์รีเซ็ตรหัสผ่าน...
            </div>
          ) : !hasSession && !successMsg ? (
            <div className="space-y-4 text-center">
              <p className="text-xs text-slate-500">
                ไม่พบเซสชันสำหรับรีเซ็ตรหัสผ่าน กรุณาขอลิงก์ใหม่อีกครั้งจากหน้าเข้าสู่ระบบ
              </p>
              <Link
                href="/login"
                className="w-full h-11 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] text-white text-sm font-semibold flex items-center justify-center transition"
              >
                กลับไปหน้าเข้าสู่ระบบ
              </Link>
            </div>
          ) : (
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div className="flex items-center gap-2.5 h-12 px-3.5 rounded-2xl bg-slate-100/90 border border-transparent focus-within:bg-white focus-within:border-[#06C755] transition">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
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

              <div className="flex items-center gap-2.5 h-12 px-3.5 rounded-2xl bg-slate-100/90 border border-transparent focus-within:bg-white focus-within:border-[#06C755] transition">
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="ยืนยันรหัสผ่านใหม่อีกครั้ง"
                  className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-12 rounded-2xl bg-[#06C755] hover:bg-[#05b34c] disabled:opacity-60 text-white font-semibold text-sm shadow-sm transition"
              >
                {saving ? 'กำลังบันทึกรหัสผ่าน...' : 'บันทึกรหัสผ่านใหม่'}
              </button>
            </form>
          )}
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-[11px] text-slate-400 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        ระบบแชทภายในองค์กร
      </footer>
    </div>
  )
}