'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, X } from 'lucide-react'

type FontChoice = {
  id: string
  label: string
  group: 'พิเศษ' | 'เบสิค'
  fontClass: string
}

const FONT_CHOICES: FontChoice[] = [
  { id: 'round', label: 'กลม', group: 'พิเศษ', fontClass: 'font-sans tracking-wide' },
  { id: 'kan', label: 'กัลย์ธีรา', group: 'พิเศษ', fontClass: 'font-serif' },
  { id: 'fc-friday', label: 'เอฟซี ฟรายเดย์', group: 'พิเศษ', fontClass: 'font-sans italic font-semibold' },
  { id: 'fc-home', label: 'เอฟซี โฮม', group: 'พิเศษ', fontClass: 'font-sans font-medium' },
  { id: 'gq-round', label: 'จีคิว ไทย ราวนด์', group: 'พิเศษ', fontClass: 'font-sans rounded-full' },
  { id: 'than', label: 'ฐาน', group: 'พิเศษ', fontClass: 'font-serif tracking-tight' },
  { id: 'db-nooknaan', label: 'DB NookNaan', group: 'พิเศษ', fontClass: 'font-mono' },
  { id: 'default', label: 'ฟอนต์เริ่มต้น', group: 'เบสิค', fontClass: 'font-sans' },
]

export default function FontsSettingsPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [selectedId, setSelectedId] = useState('default')
  const [appliedId, setAppliedId] = useState('default')
  const [showPromo, setShowPromo] = useState(true)
  const [showTipModal, setShowTipModal] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

    try {
      const saved = localStorage.getItem('org_chat_font_v1')
      if (saved) {
        setSelectedId(saved)
        setAppliedId(saved)
      }
    } catch {
      // ignore
    }
  }, [])

  const currentFont = FONT_CHOICES.find((f) => f.id === selectedId) ?? FONT_CHOICES[7]

  const handleApply = () => {
    setAppliedId(selectedId)
    if (typeof window !== 'undefined') {
      localStorage.setItem('org_chat_font_v1', selectedId)
    }
    setNotice(`ใช้งานรูปแบบตัวอักษร "${currentFont.label}" แล้ว`)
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
          <h1 className="text-xl font-bold tracking-tight">รูปแบบตัวอักษร</h1>
        </div>
        <Link
          href={`/chat${returnQuery || '?tab=home'}`}
          className="text-xs font-medium text-emerald-600 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
        >
          กลับหน้าแชท
        </Link>
      </header>

      <section className={`bg-[#8faed1] px-4 py-4 space-y-2.5 ${currentFont.fontClass}`}>
        <div className="flex justify-end">
          <div className="relative bg-[#9be870] text-slate-950 rounded-2xl rounded-tr-sm px-3.5 py-2 text-xs max-w-[80%] shadow-xs">
            <button
              type="button"
              onClick={() => setShowTipModal(true)}
              className="text-left underline decoration-dotted"
            >
              ดูข้อมูลเกี่ยวกับฟอนต์หรือลบฟอนต์ที่ดาวน์โหลดไว้
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-500 text-white text-xs font-bold flex items-center justify-center shrink-0">
            C
          </div>
          <div className="space-y-1">
            <div className="text-[11px] text-slate-800 font-medium">Charlie</div>
            <div className="bg-white text-slate-900 rounded-2xl rounded-tl-sm px-3.5 py-2 text-xs max-w-[260px] shadow-xs">
              Try out different fonts in LINE to match your style.
            </div>
          </div>
        </div>

        <div className="flex items-end justify-end gap-1.5">
          <div className="text-[10px] text-slate-700 text-right leading-tight">
            <div>อ่านแล้ว</div>
            <div>20:23</div>
          </div>
          <div className="bg-[#9be870] text-slate-950 rounded-2xl rounded-tr-sm px-3.5 py-2 text-xs font-medium shadow-xs">
            เปลี่ยนฟอนต์ใหม่ให้ตรงใจคุณ
          </div>
        </div>
      </section>

      {showPromo && (
        <div className="mx-3 mt-3 px-3.5 py-2.5 rounded-xl bg-slate-100 flex items-center justify-between gap-2 text-xs">
          <span className="truncate">
            <strong className="text-[#06c755] mr-1.5">CHECK</strong>
            คุณกำลังเพิ่มฟอนต์พิเศษสำหรับสมาชิกองค์กร
          </span>
          <button type="button" onClick={() => setShowPromo(false)} aria-label="ปิดแบนเนอร์">
            <X className="w-4 h-4 text-slate-400" />
          </button>
        </div>
      )}

      {notice && (
        <div className="mx-3 mt-2 px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="underline ml-3">
            ปิด
          </button>
        </div>
      )}

      <main className="px-4 py-3 space-y-4">
        {(['พิเศษ', 'เบสิค'] as const).map((group) => (
          <div key={group} className="space-y-1">
            <h2 className="text-xs font-medium text-slate-500 pb-1">{group}</h2>
            {FONT_CHOICES.filter((f) => f.group === group).map((item) => {
              const active = selectedId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="w-full py-3 flex items-center justify-between text-left border-b border-slate-50"
                >
                  <span className={`text-[16px] ${item.fontClass}`}>
                    {item.label}
                    {appliedId === item.id && (
                      <span className="ml-2 text-[11px] text-[#06c755] font-sans font-semibold">
                        กำลังใช้งาน
                      </span>
                    )}
                  </span>
                  <span
                    className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                      active ? 'border-[#06c755]' : 'border-slate-300'
                    }`}
                  >
                    {active && <span className="w-2.5 h-2.5 rounded-full bg-[#06c755]" />}
                  </span>
                </button>
              )
            })}
          </div>
        ))}
      </main>

      <div className="fixed bottom-0 inset-x-0 p-4 bg-white border-t border-slate-100">
        <button
          type="button"
          onClick={handleApply}
          className="w-full py-3 rounded-xl bg-[#06c755] text-white font-semibold text-sm hover:bg-[#05b34c] transition"
        >
          ใช้งาน
        </button>
      </div>

      {showTipModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white rounded-2xl p-5 space-y-4">
            <h2 className="text-base font-bold text-center">แนะนำฟังก์ชันฟอนต์</h2>
            <p className="text-xs text-slate-600 leading-relaxed text-center">
              เปลี่ยนฟอนต์ในแอปได้หลายแบบ ฟอนต์จะถูกนำไปใช้กับข้อความภาษาไทย ตัวอักษรภาษาอังกฤษ และตัวอักษรพิเศษที่กำหนดไว้
            </p>
            <button
              type="button"
              onClick={() => setShowTipModal(false)}
              className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium"
            >
              ตกลง
            </button>
          </div>
        </div>
      )}
    </div>
  )
}