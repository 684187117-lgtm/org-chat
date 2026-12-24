'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'

type StickerPrefs = {
  playAnimation: boolean
  stickerPreview: boolean
  suggestStickers: boolean
  suggestEmojiInChat: boolean
}

const DEFAULT_PREFS: StickerPrefs = {
  playAnimation: true,
  stickerPreview: true,
  suggestStickers: true,
  suggestEmojiInChat: true,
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

export default function StickersSettingsPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [prefs, setPrefs] = useState<StickerPrefs>(DEFAULT_PREFS)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

    try {
      const raw = localStorage.getItem('org_sticker_prefs_v1')
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) })
    } catch {
      // ignore
    }
  }, [])

  const updatePrefs = (patch: Partial<StickerPrefs>, msg?: string) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      if (typeof window !== 'undefined') {
        localStorage.setItem('org_sticker_prefs_v1', JSON.stringify(next))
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
          <h1 className="text-xl font-bold tracking-tight">สติกเกอร์</h1>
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
        <section className="py-1">
          <Link
            href={`/settings/membership${returnQuery}`}
            className="px-4 py-4 flex items-center justify-between hover:bg-slate-50"
          >
            <div>
              <div className="text-[16px]">แพ็กเกจที่ใช้</div>
              <div className="text-xs text-slate-400 mt-0.5">Org Stickers พรีเมียม</div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            href={`/settings/stickers/my${returnQuery}`}
            className="px-4 py-4 flex items-center justify-between hover:bg-slate-50"
          >
            <span className="text-[16px]">สติกเกอร์ของฉัน</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={() => setNotice('เปิดลำดับการแสดงสติกเกอร์และอิโมจิแล้ว')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">ลำดับการแสดงสติกเกอร์</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setNotice('ยังไม่มีประวัติการซื้อ')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">ประวัติการซื้อ</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setNotice('กล่องของขวัญว่างเปล่า')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">กล่องของขวัญ</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => setNotice('ยังไม่มีรายการในวิชลิสต์')}
            className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
          >
            <span className="text-[16px]">วิชลิสต์</span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </section>

        <section className="py-1">
          <button
            type="button"
            onClick={() =>
              updatePrefs(
                { playAnimation: !prefs.playAnimation },
                !prefs.playAnimation ? 'เปิดแสดงแอนิเมชันพิเศษแล้ว' : 'ปิดแสดงแอนิเมชันพิเศษแล้ว'
              )
            }
            className="w-full px-4 py-4 flex items-start justify-between gap-3 hover:bg-slate-50 text-left"
          >
            <div>
              <div className="text-[16px]">แสดงแอนิเมชันพิเศษ</div>
              <p className="text-[13px] text-slate-400 mt-1">
                ตั้งค่าการแสดงแอนิเมชันพิเศษของสติกเกอร์หรือป๊อปอัปสติกเกอร์
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
          </button>

          <div className="px-4 py-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-[16px]">ตัวอย่างสติกเกอร์</div>
              <p className="text-[13px] text-slate-400 mt-1">
                แสดงสติกเกอร์ที่เลือกในขนาดใหญ่ก่อนส่ง
              </p>
            </div>
            <ToggleSwitch
              checked={prefs.stickerPreview}
              onChange={(next) =>
                updatePrefs({ stickerPreview: next }, next ? 'เปิดตัวอย่างสติกเกอร์แล้ว' : 'ปิดตัวอย่างสติกเกอร์แล้ว')
              }
              label="ตัวอย่างสติกเกอร์"
            />
          </div>

          <div className="px-4 py-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-[16px]">แนะนำสติกเกอร์</div>
              <p className="text-[13px] text-slate-400 mt-1">
                แนะนำสติกเกอร์หรืออิโมจิตามข้อความที่พิมพ์
              </p>
            </div>
            <ToggleSwitch
              checked={prefs.suggestStickers}
              onChange={(next) =>
                updatePrefs({ suggestStickers: next }, next ? 'เปิดแนะนำสติกเกอร์แล้ว' : 'ปิดแนะนำสติกเกอร์แล้ว')
              }
              label="แนะนำสติกเกอร์"
            />
          </div>

          <div className="px-4 py-4 flex items-start justify-between gap-4">
            <div>
              <div className="text-[16px]">แนะนำสติกเกอร์และอิโมจิในช่องข้อความ</div>
              <p className="text-[13px] text-slate-400 mt-1">
                แสดงคำแนะนำสติกเกอร์และอิโมจิขณะพิมพ์ในห้องแชท
              </p>
            </div>
            <ToggleSwitch
              checked={prefs.suggestEmojiInChat}
              onChange={(next) =>
                updatePrefs(
                  { suggestEmojiInChat: next },
                  next ? 'เปิดแนะนำในช่องข้อความแล้ว' : 'ปิดแนะนำในช่องข้อความแล้ว'
                )
              }
              label="แนะนำสติกเกอร์และอิโมจิในช่องข้อความ"
            />
          </div>
        </section>
      </main>
    </div>
  )
}