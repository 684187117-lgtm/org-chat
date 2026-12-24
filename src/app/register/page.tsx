'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function RegisterPage() {
  const router = useRouter()
  const supabase = createClient()

  const [displayName, setDisplayName] = useState('')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg(null)

    try {
      const cleanCode = inviteCode.trim().toUpperCase()
      const cleanPhone = phoneNumber.trim()

      // 1. ตรวจสอบ Invite Code
      const { data: codeData, error: codeError } = await supabase
        .from('invite_codes')
        .select('*')
        .eq('code', cleanCode)
        .eq('is_active', true)
        .single()

      if (codeError || !codeData) {
        setErrorMsg('Invite Code ไม่ถูกต้องหรือไม่สามารถใช้งานได้')
        setLoading(false)
        return
      }

      if (
        typeof codeData.max_uses === 'number' &&
        typeof codeData.used_count === 'number' &&
        codeData.used_count >= codeData.max_uses
      ) {
        setErrorMsg('Invite Code นี้ถูกใช้งานครบจำนวนแล้ว')
        setLoading(false)
        return
      }

      // 2. สมัครบัญชีผู้ใช้ใน Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim(),
            phone_number: cleanPhone,
          },
        },
      })

      if (authError || !authData.user) {
        setErrorMsg(authError?.message || 'ไม่สามารถสมัครสมาชิกได้')
        setLoading(false)
        return
      }

      // 3. บันทึกโปรไฟล์ในตาราง profiles ให้ตรงกับคอลัมน์และ Enum จริง
      const { error: profileError } = await supabase.from('profiles').upsert({
        id: authData.user.id,
        display_name: displayName.trim(),
        phone_number: cleanPhone,
        invite_code_id: codeData.id,
        status: 'PENDING',
        role: 'USER',
      })

      if (profileError) {
        setErrorMsg('สร้างบัญชีสำเร็จ แต่บันทึกโปรไฟล์ไม่สำเร็จ: ' + profileError.message)
        setLoading(false)
        return
      }

      // 4. อัปเดตจำนวนครั้งที่ใช้ Invite Code
      await supabase
        .from('invite_codes')
        .update({ used_count: (codeData.used_count || 0) + 1 })
        .eq('id', codeData.id)

      router.push('/pending')
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดที่ไม่คาดคิด กรุณาลองใหม่อีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-100 p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold mb-1">สมัครใช้งานระบบภายใน</h1>
        <p className="text-sm text-slate-400 mb-6">
          กรอก Invite Code และข้อมูลเพื่อส่งคำขอให้ Admin อนุมัติ
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Invite Code</label>
            <input
              type="text"
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="เช่น ORG-2026"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500 uppercase"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">ชื่อที่แสดง (Display Name)</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="สมชาย ใจดี"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">เบอร์โทรศัพท์</label>
            <input
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="08X-XXX-XXXX"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">อีเมลสำหรับเข้าสู่ระบบ</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">รหัสผ่าน</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="อย่างน้อย 6 ตัวอักษร"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-medium transition"
          >
            {loading ? 'กำลังส่งคำขอ...' : 'สมัครสมาชิก'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-400">
          มีบัญชีอยู่แล้ว?{' '}
          <Link href="/login" className="text-blue-400 hover:underline">
            เข้าสู่ระบบ
          </Link>
        </p>
      </div>
    </div>
  )
}