'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type PrivacyState = {
  passcodeLock: boolean
  allowAddById: boolean
  rejectNonFriends: boolean
  qrVersion: number
}

const DEFAULT_PRIVACY: PrivacyState = {
  passcodeLock: false,
  allowAddById: true,
  rejectNonFriends: false,
  qrVersion: 1,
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

export default function PrivacySettingsPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [state, setState] = useState<PrivacyState>(DEFAULT_PRIVACY)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

    try {
      const raw = localStorage.getItem('org_privacy_settings_v1')
      if (raw) setState({ ...DEFAULT_PRIVACY, ...JSON.parse(raw) })
    } catch {
      // ignore
    }
  }, [])

  const updatePrivacy = (patch: Partial<PrivacyState>, msg?: string) => {
    setState((prev) => {
      const next = { ...prev, ...patch }
      if (typeof window !== 'undefined') {
        localStorage.setItem('org_privacy_settings_v1', JSON.stringify(next))
      }
      return next
    })
    if (msg) setNotice(msg)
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
          <h1 className="text-xl font-bold tracking-tight">ความเป็นส่วนตัว</h1>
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
        <section className="px-4 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[16px]">ล็อกรหัสผ่าน</div>
            <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
              หากลืมรหัสผ่าน ขอให้ลบแอปแล้วติดตั้งใหม่อีกครั้ง
            </p>
          </div>
          <ToggleSwitch
            checked={state.passcodeLock}
            onChange={(next) =>
              updatePrivacy({ passcodeLock: next }, next ? 'เปิดล็อกรหัสผ่านแล้ว' : 'ปิดล็อกรหัสผ่านแล้ว')
            }
            label="ล็อกรหัสผ่าน"
          />
        </section>

        <section className="px-4 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[16px]">อนุญาตให้เพิ่มเพื่อนด้วย ID</div>
            <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
              ผู้อื่นสามารถเพิ่มคุณเป็นเพื่อนโดยค้นหาจาก ID ได้
            </p>
          </div>
          <ToggleSwitch
            checked={state.allowAddById}
            onChange={(next) =>
              updatePrivacy(
                { allowAddById: next },
                next ? 'อนุญาตให้เพิ่มเพื่อนด้วย ID แล้ว' : 'ปิดการเพิ่มเพื่อนด้วย ID แล้ว'
              )
            }
            label="อนุญาตให้เพิ่มเพื่อนด้วย ID"
          />
        </section>

        <section className="px-4 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[16px]">ปฏิเสธการรับข้อความ</div>
            <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
              เปิดใช้งานตัวเลือกนี้เพื่อปฏิเสธข้อความจากผู้ที่ไม่ใช่เพื่อน หากปิดใช้งานคุณจะได้รับข้อความจากผู้ที่ไม่ใช่เพื่อน โดยสามารถดูได้จากรายการ &quot;คำขอจากผู้ที่ไม่ใช่เพื่อน&quot;
            </p>
          </div>
          <ToggleSwitch
            checked={state.rejectNonFriends}
            onChange={(next) =>
              updatePrivacy(
                { rejectNonFriends: next },
                next ? 'เปิดปฏิเสธข้อความจากผู้ที่ไม่ใช่เพื่อนแล้ว' : 'ปิดปฏิเสธข้อความจากผู้ที่ไม่ใช่เพื่อนแล้ว'
              )
            }
            label="ปฏิเสธการรับข้อความ"
          />
        </section>

        <section className="py-1">
          <button
            type="button"
            onClick={() => {
              const nextVer = state.qrVersion + 1
              updatePrivacy({ qrVersion: nextVer }, `สร้างคิวอาร์โค้ดใหม่แล้ว (v${nextVer})`)
            }}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">สร้างคิวอาร์โค้ดใหม่</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <Link
            href={`/settings/privacy-center${returnQuery}`}
            className="px-4 py-4 flex items-start justify-between gap-3 hover:bg-slate-50"
          >
            <div className="min-w-0">
              <div className="text-[16px]">เข้าถึงข้อมูลจากแอพภายนอก</div>
              <p className="text-[13px] text-slate-400 mt-1 leading-relaxed">
                ตั้งค่าเพื่ออนุญาตให้แอพภายนอกเข้าถึงข้อมูลโปรไฟล์ของคุณ เมื่อผู้ใช้ที่เพิ่มคุณเป็นเพื่อนอนุญาตให้แอพภายนอกเข้าถึงข้อมูลเพื่อนของตน แอพนั้นจะสามารถเข้าถึงข้อมูลโปรไฟล์ของคุณได้
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
          </Link>

          <Link
            href={`/settings/privacy-policy${returnQuery}`}
            className="px-4 py-4 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">ให้ข้อมูลการใช้งาน</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href={`/settings/labs${returnQuery}`}
            className="px-4 py-4 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">ตั้งค่าเกี่ยวกับโฆษณา</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>
        </section>
      </main>
    </div>
  )
}