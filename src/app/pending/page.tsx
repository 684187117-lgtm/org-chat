'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function PendingPage() {
  const router = useRouter()
  const supabase = createClient()

  const [fullName, setFullName] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('PENDING')
  const [checking, setChecking] = useState(false)

  const checkProfileStatus = async () => {
    setChecking(true)
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, status')
        .eq('id', user.id)
        .single()

      if (profile) {
        setFullName(profile.full_name)
        setStatus(profile.status)

        if (profile.status === 'ACTIVE') {
          router.push('/chat')
        }
      }
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    checkProfileStatus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center shadow-xl">
        <div className="mx-auto mb-4 w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 text-xl font-bold">
          !
        </div>

        <h1 className="text-xl font-bold mb-2">บัญชีของคุณอยู่ระหว่างรออนุมัติ</h1>
        <p className="text-sm text-slate-400 mb-6">
          {fullName ? `สวัสดีคุณ ${fullName} ` : ''}
          ระบบได้รับข้อมูลการสมัครของคุณแล้ว กรุณารอ Admin ตรวจสอบและปรับสถานะเป็น{' '}
          <span className="text-emerald-400 font-medium">ACTIVE</span> ก่อนเข้าใช้งานห้องแชท
        </p>

        <div className="mb-6 py-2 px-3 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-400">
          สถานะปัจจุบัน: <span className="text-amber-400 font-semibold">{status}</span>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={checkProfileStatus}
            disabled={checking}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-medium text-sm transition"
          >
            {checking ? 'กำลังตรวจสอบสถานะ...' : 'ตรวจสอบสถานะอีกครั้ง'}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium text-sm transition"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>
    </div>
  )
}
