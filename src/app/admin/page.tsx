'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

interface ProfileRow {
  id: string
  display_name: string | null
  phone_number: string | null
  role: 'USER' | 'ADMIN'
  status: 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED'
  rejection_reason: string | null
  created_at: string
}

export default function AdminPage() {
  const router = useRouter()
  const supabase = createClient()

  const [profiles, setProfiles] = useState<ProfileRow[]>([])
  const [adminId, setAdminId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadProfiles = async () => {
    setLoading(true)
    setErrorMsg(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      const { data: myProfile, error: myProfileError } = await supabase
        .from('profiles')
        .select('id, role, status')
        .eq('id', user.id)
        .single()

      if (myProfileError || !myProfile) {
        setErrorMsg('ไม่พบข้อมูลโปรไฟล์ของคุณ')
        setLoading(false)
        return
      }

      if (myProfile.role !== 'ADMIN' || myProfile.status !== 'ACTIVE') {
        router.push('/pending')
        return
      }

      setAdminId(user.id)

      const { data, error } = await supabase
        .from('profiles')
        .select('id, display_name, phone_number, role, status, rejection_reason, created_at')
        .order('created_at', { ascending: false })

      if (error) {
        setErrorMsg('โหลดรายชื่อผู้ใช้ไม่สำเร็จ: ' + error.message)
      } else {
        setProfiles((data as ProfileRow[]) || [])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProfiles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleStatusChange = async (
    targetId: string,
    newStatus: 'ACTIVE' | 'REJECTED'
  ) => {
    if (!adminId) return
    setActionId(targetId)
    setErrorMsg(null)

    try {
      const updates =
        newStatus === 'ACTIVE'
          ? {
              status: 'ACTIVE',
              approved_by: adminId,
              approved_at: new Date().toISOString(),
              rejection_reason: null,
            }
          : {
              status: 'REJECTED',
              rejection_reason: 'ถูกปฏิเสธโดย Admin',
            }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', targetId)

      if (error) {
        setErrorMsg('อัปเดตสถานะไม่สำเร็จ: ' + error.message)
        return
      }

      setProfiles((prev) =>
        prev.map((item) =>
          item.id === targetId
            ? {
                ...item,
                status: newStatus,
                rejection_reason: newStatus === 'REJECTED' ? 'ถูกปฏิเสธโดย Admin' : null,
              }
            : item
        )
      )
    } finally {
      setActionId(null)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold">แผงควบคุม Admin</h1>
            <p className="text-sm text-slate-400">
              ตรวจสอบและอนุมัติบัญชีผู้ใช้งานภายในองค์กร
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={loadProfiles}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-medium transition"
            >
              รีเฟรชรายการ
            </button>
            <Link
              href="/chat"
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium transition"
            >
              ไปที่หน้าแชท
            </Link>
          </div>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-950/60 border border-red-800 text-red-300 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400 bg-slate-950/50">
                  <th className="py-3.5 px-4">ชื่อที่แสดง</th>
                  <th className="py-3.5 px-4">เบอร์โทร</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">สถานะ</th>
                  <th className="py-3.5 px-4 text-right">การจัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      กำลังโหลดข้อมูลผู้ใช้...
                    </td>
                  </tr>
                ) : profiles.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      ยังไม่มีผู้ใช้งานในระบบ
                    </td>
                  </tr>
                ) : (
                  profiles.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-800/40">
                      <td className="py-3.5 px-4 font-medium">
                        {p.display_name || 'ไม่ระบุชื่อ'}
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {p.phone_number || '-'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-xs font-medium">
                          {p.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            p.status === 'ACTIVE'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : p.status === 'PENDING'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          type="button"
                          disabled={actionId === p.id || p.status === 'ACTIVE'}
                          onClick={() => handleStatusChange(p.id, 'ACTIVE')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-medium transition"
                        >
                          อนุมัติ
                        </button>
                        <button
                          type="button"
                          disabled={actionId === p.id || p.status === 'REJECTED'}
                          onClick={() => handleStatusChange(p.id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-xs font-medium transition"
                        >
                          ปฏิเสธ
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}