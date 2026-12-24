'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Check, Sparkles } from 'lucide-react'

type AppIconChoice = {
  id: string
  label: string
  isPremium: boolean
}

const ICON_CHOICES: AppIconChoice[] = [
  { id: 'a-snake-classic', label: 'A Serpent Classic (สีเขียวเริ่มต้น)', isPremium: false },
  { id: 'a-snake-dark', label: 'A Serpent Dark Mode (สีดำ)', isPremium: true },
  { id: 'a-snake-gold', label: 'A Serpent Gold (สีทองหรูหรา)', isPremium: true },
  { id: 'a-snake-pastel', label: 'A Serpent Pastel (สีพาสเทล)', isPremium: false },
]

function SnakeIconSvg() {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-md" aria-hidden="true">
      <rect
        x="2"
        y="2"
        width="96"
        height="96"
        rx="26"
        fill="none"
        stroke="rgba(255,255,255,0.15)"
        strokeWidth="2"
      />
      <path
        d="M50 14 L20 86 L36 86 L43 66 L57 66 L64 86 L80 86 Z"
        fill="#FFFFFF"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M45 55 L55 55 L50 36 Z" fill="#06C755" />
      <path
        d="M26 68 C22 55, 30 46, 44 48 C54 49, 64 42, 60 28 C57 20, 48 24, 46 22"
        fill="none"
        stroke="#2B8233"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M26 68 C22 55, 30 46, 44 48 C54 49, 64 42, 60 28 C57 20, 48 24, 46 22"
        fill="none"
        stroke="#76D254"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="46" cy="22" r="3.2" fill="#2B8233" />
      <circle cx="45.5" cy="21.5" r="1.2" fill="#FFFFFF" />
      <path
        d="M57 66 C65 67, 72 58, 62 48"
        fill="none"
        stroke="#2B8233"
        strokeWidth="6.5"
        strokeLinecap="round"
      />
      <path
        d="M57 66 C65 67, 72 58, 62 48"
        fill="none"
        stroke="#76D254"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default function AppIconSettingsPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [selectedIconId, setSelectedIconId] = useState('a-snake-classic')
  const [appliedIconId, setAppliedIconId] = useState('a-snake-classic')
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

    try {
      const saved = localStorage.getItem('org_app_icon_v1')
      if (saved) {
        setSelectedIconId(saved)
        setAppliedIconId(saved)
      }
    } catch {
      // ignore
    }
  }, [])

  const handleApplyIcon = () => {
    setAppliedIconId(selectedIconId)
    if (typeof window !== 'undefined') {
      localStorage.setItem('org_app_icon_v1', selectedIconId)
    }
    const chosen = ICON_CHOICES.find((i) => i.id === selectedIconId)
    setNotice(`เปลี่ยนไอคอนแอปเป็น "${chosen?.label}" เรียบร้อยแล้ว`)
  }

  return (
    <div className="min-h-dvh bg-white text-slate-900 pb-24">
      <header className="sticky top-0 z-10 h-14 px-3 bg-white border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.replace(`/settings${returnQuery}`)}
            aria-label="ย้อนกลับ"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold tracking-tight">ไอคอนแอป</h1>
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

      <main className="p-4 space-y-6 max-w-md mx-auto">
        <div className="flex flex-col items-center justify-center text-center py-4 bg-slate-50 rounded-3xl border border-slate-100">
          <div className="relative w-32 h-32 rounded-[2.2rem] bg-[#06C755] flex items-center justify-center shadow-lg overflow-hidden p-3 mb-4">
            <SnakeIconSvg />
          </div>
          <div className="text-base font-bold text-slate-900">ตัวอย่างไอคอนแอป (A Snake)</div>
          <p className="text-xs text-slate-400 mt-1 px-4 leading-relaxed">
            ไอคอนแอปรูปแบบใหม่สัญลักษณ์ตัว A โอบล้อมด้วยงูเลื้อย สำหรับใช้งานบนหน้าจอหลักขององค์กร
          </p>
        </div>

        <div className="space-y-2.5">
          <h2 className="text-xs font-semibold text-slate-500 flex items-center gap-1.5 px-1">
            <Sparkles className="w-3.5 h-3.5 text-[#06C755]" />
            เลือกดีไซน์ไอคอน
          </h2>

          <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
            {ICON_CHOICES.map((icon) => {
              const selected = selectedIconId === icon.id
              const applied = appliedIconId === icon.id
              return (
                <button
                  key={icon.id}
                  type="button"
                  onClick={() => setSelectedIconId(icon.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white shadow-xs ${
                        icon.id === 'a-snake-dark'
                          ? 'bg-slate-900'
                          : icon.id === 'a-snake-gold'
                            ? 'bg-amber-500'
                            : icon.id === 'a-snake-pastel'
                              ? 'bg-emerald-300'
                              : 'bg-[#06C755]'
                      }`}
                    >
                      A
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                        {icon.label}
                        {icon.isPremium && (
                          <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-bold">
                            PREMIUM
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {applied ? 'กำลังใช้งานอยู่' : 'แตะเพื่อเลือก'}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border flex items-center justify-center transition ${
                      selected ? 'border-[#06C755] bg-[#06C755] text-white' : 'border-slate-300'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" strokeWidth={3} />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 inset-x-0 p-4 bg-white border-t border-slate-100">
        <button
          type="button"
          onClick={handleApplyIcon}
          className="w-full py-3 rounded-xl bg-[#06C755] text-white font-semibold text-sm hover:bg-[#05b34c] transition"
        >
          ใช้งานไอคอนนี้
        </button>
      </div>
    </div>
  )
}