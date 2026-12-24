'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type AccountState = {
  deviceUnlockLinked: boolean
  appleLinked: boolean
  googleLinked: boolean
  allowOtherLogin: boolean
}

const DEFAULT_STATE: AccountState = {
  deviceUnlockLinked: false,
  appleLinked: false,
  googleLinked: false,
  allowOtherLogin: true,
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`w-12 h-7 rounded-full p-0.5 transition shrink-0 ${
        checked ? 'bg-[#06c755]' : 'bg-slate-200'
      }`}
    >
      <span
        className={`block w-6 h-6 rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

export default function AccountSettingsPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])

  const [returnQuery, setReturnQuery] = useState('')
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [state, setState] = useState<AccountState>(DEFAULT_STATE)
  const [notice, setNotice] = useState<string | null>(null)

  const [modal, setModal] = useState<'phone' | 'password' | null>(null)
  const [draftPhone, setDraftPhone] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search)
      const qs = new URLSearchParams()
      if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
      if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
      setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

      try {
        const raw = localStorage.getItem('org_account_settings_v1')
        if (raw) setState({ ...DEFAULT_STATE, ...JSON.parse(raw) })
      } catch {
        // ignore
      }
    }

    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      setUserId(user.id)
      setEmail(user.email ?? '')

      const { data: profile } = await supabase
        .from('profiles')
        .select('phone_number')
        .eq('id', user.id)
        .maybeSingle()

      if (profile?.phone_number) setPhone(profile.phone_number)
    })()
  }, [supabase])

  const persistState = (patch: Partial<AccountState>, msg?: string) => {
    setState((prev) => {
      const next = { ...prev, ...patch }
      if (typeof window !== 'undefined') {
        localStorage.setItem('org_account_settings_v1', JSON.stringify(next))
      }
      return next
    })
    if (msg) setNotice(msg)
  }

  const handleSavePhone = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId || saving) return
    setSaving(true)
    const nextPhone = draftPhone.trim() || null
    const { error } = await supabase
      .from('profiles')
      .update({ phone_number: nextPhone })
      .eq('id', userId)
    setSaving(false)
    if (error) {
      setNotice('อัปเดตเบอร์ไม่สำเร็จ: ' + error.message)
      return
    }
    setPhone(nextPhone || '')
    setModal(null)
    setNotice('บันทึกหมายเลขโทรศัพท์แล้ว')
  }

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (saving || newPassword.length < 6) {
      setNotice('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
      return
    }
    setSaving(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setSaving(false)
    if (error) {
      setNotice('เปลี่ยนรหัสผ่านไม่สำเร็จ: ' + error.message)
      return
    }
    setNewPassword('')
    setModal(null)
    setNotice('อัปเดตรหัสผ่านเรียบร้อยแล้ว')
  }

  return (
    <div className="min-h-dvh bg-white text-slate-900 pb-10">
      <header className="sticky top-0 z-10 h-14 px-3 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.replace(`/settings${returnQuery}`)}
            aria-label="ย้อนกลับ"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold tracking-tight">บัญชี</h1>
        </div>
        <Link
          href={`/chat${returnQuery || '?tab=home'}`}
          className="text-xs font-medium text-emerald-600 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
        >
          กลับหน้าแชท
        </Link>
      </header>

      {notice && (
        <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline ml-3">
            ปิด
          </button>
        </div>
      )}

      <main className="divide-y divide-slate-100">
        <section className="py-3">
          <h2 className="px-4 pb-2 text-xs font-medium text-slate-500">ข้อมูลทั่วไป</h2>

          <button
            type="button"
            onClick={() => {
              setDraftPhone(phone)
              setModal('phone')
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">หมายเลขโทรศัพท์</span>
            <span className="flex items-center gap-1.5 text-[15px] text-slate-500">
              {phone || 'ยังไม่ได้ระบุ'}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          <Link
            href={`/settings/account/email${returnQuery}`}
            onClick={(e) => {
              e.preventDefault()
              setNotice(email ? `อีเมลที่ลงทะเบียน: ${email}` : 'ยังไม่ได้ลงทะเบียนอีเมล')
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">อีเมล</span>
            <span className="flex items-center gap-1.5 text-[15px] text-slate-500">
              {email ? 'ลงทะเบียนแล้ว' : 'ยังไม่ลงทะเบียน'}
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setNewPassword('')
              setModal('password')
            }}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">รหัสผ่าน</span>
            <span className="flex items-center gap-1.5 text-[15px] text-slate-500">
              ลงทะเบียนแล้ว
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          <p className="px-4 pt-1 pb-3 text-[13px] text-slate-400 leading-relaxed">
            หากต้องการโอนย้ายบัญชี โปรดตรวจสอบว่ารหัสผ่านและอีเมลที่ลงทะเบียนไว้กับบัญชีเป็นข้อมูลล่าสุด
          </p>

          <div className="divide-y divide-slate-50">
            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="text-[16px]">วิธีปลดล็อกของอุปกรณ์</span>
              <button
                type="button"
                onClick={() =>
                  persistState(
                    { deviceUnlockLinked: !state.deviceUnlockLinked },
                    !state.deviceUnlockLinked ? 'เชื่อมต่อวิธีปลดล็อกของอุปกรณ์แล้ว' : 'ยกเลิกการเชื่อมต่อแล้ว'
                  )
                }
                className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                {state.deviceUnlockLinked ? 'เชื่อมต่อแล้ว' : 'เชื่อมต่อ'}
              </button>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="flex items-center gap-3 text-[16px] font-medium">
                <span className="w-6 text-center font-bold text-slate-950"></span>
                Apple
              </span>
              <button
                type="button"
                onClick={() =>
                  persistState(
                    { appleLinked: !state.appleLinked },
                    !state.appleLinked ? 'เชื่อมต่อ Apple แล้ว' : 'ยกเลิกการเชื่อมต่อ Apple แล้ว'
                  )
                }
                className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                {state.appleLinked ? 'เชื่อมต่อแล้ว' : 'เชื่อมต่อ'}
              </button>
            </div>

            <div className="px-4 py-3.5 flex items-center justify-between">
              <span className="flex items-center gap-3 text-[16px] font-medium">
                <span className="w-6 text-center font-extrabold text-blue-600">G</span>
                Google
              </span>
              <button
                type="button"
                onClick={() =>
                  persistState(
                    { googleLinked: !state.googleLinked },
                    !state.googleLinked ? 'เชื่อมต่อ Google แล้ว' : 'ยกเลิกการเชื่อมต่อ Google แล้ว'
                  )
                }
                className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50"
              >
                {state.googleLinked ? 'เชื่อมต่อแล้ว' : 'เชื่อมต่อ'}
              </button>
            </div>
          </div>

          <div className="mt-3 px-4 py-3.5 flex items-start justify-between gap-3 hover:bg-slate-50">
            <div className="min-w-0">
              <div className="text-[16px]">แอพที่อนุญาต</div>
              <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                รายชื่อบริการที่เชื่อมต่อกับบัญชีของคุณผ่านการเข้าสู่ระบบหรือการอนุญาตให้เชื่อมต่อ
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
          </div>

          <Link
            href={`/settings/friends${returnQuery}`}
            className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">ตั้งค่าการแนะนำ</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </section>

        <section className="py-3">
          <h2 className="px-4 pb-2 text-xs font-medium text-slate-500">
            เข้าสู่ระบบ &amp; ความปลอดภัย
          </h2>

          <Link
            href={`/settings/transfer${returnQuery}`}
            className="px-4 py-3.5 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">เชื่อมต่อกับอุปกรณ์เครื่องอื่น</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <div className="px-4 py-3.5 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[16px]">อนุญาตให้เข้าสู่ระบบ</div>
              <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                อนุญาตให้เข้าสู่ระบบบนอุปกรณ์อื่น เช่น คอมพิวเตอร์ สมาร์ทโฟน แท็บเล็ต สมาร์ทวอทช์
              </p>
            </div>
            <ToggleSwitch
              checked={state.allowOtherLogin}
              onChange={(next) =>
                persistState(
                  { allowOtherLogin: next },
                  next ? 'เปิดอนุญาตให้เข้าสู่ระบบอุปกรณ์อื่นแล้ว' : 'ปิดการเข้าสู่ระบบอุปกรณ์อื่นแล้ว'
                )
              }
              label="อนุญาตให้เข้าสู่ระบบ"
            />
          </div>
        </section>
      </main>

      {modal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {modal === 'phone' ? 'แก้ไขหมายเลขโทรศัพท์' : 'เปลี่ยนรหัสผ่าน'}
              </h2>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modal === 'phone' ? (
              <form onSubmit={handleSavePhone} className="space-y-3">
                <input
                  type="text"
                  value={draftPhone}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  placeholder="เช่น +66 96 958 0032"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white disabled:opacity-50"
                  >
                    {saving ? 'กำลังบันทึก...' : 'บันทึก'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSavePassword} className="space-y-3">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white disabled:opacity-50"
                  >
                    {saving ? 'กำลังบันทึก...' : 'อัปเดต'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}