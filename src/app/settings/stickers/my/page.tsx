'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, Download } from 'lucide-react'

type PackItem = {
  id: string
  title: string
  subtitle: string
  badge: string
}

const STICKER_PACKS: PackItem[] = [
  { id: 'brown-cony', title: 'บราวน์ โคนี่ & แซลลี่', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '🐻' },
  { id: 'choco', title: 'CHOCO และผองเพื่อน', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '🎀' },
  { id: 'bt21', title: 'UNIVERSTAR BT21', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '💜' },
  { id: 'moon-james', title: 'มูน & เจมส์', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '😄' },
  { id: 'brown-cony-2', title: 'บราวน์ & โคนี่', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '🧸' },
  { id: 'cherry-coco', title: 'Cherry Coco', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '🍒' },
  { id: 'daily-life', title: 'Daily life', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '👍' },
]

const EMOJI_PACKS: PackItem[] = [
  { id: 'org-emoji-1', title: 'อิโมจิทีมงานชุดหลัก', subtitle: 'ไม่มีวันหมดอายุใช้งาน', badge: '😊' },
]

export default function MyStickersPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [tab, setTab] = useState<'stickers' | 'emoji'>('stickers')
  const [editing, setEditing] = useState(false)
  const [downloadedIds, setDownloadedIds] = useState<Record<string, boolean>>({})
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')
  }, [])

  const items = tab === 'stickers' ? STICKER_PACKS : EMOJI_PACKS

  const handleDownloadAll = () => {
    const next: Record<string, boolean> = { ...downloadedIds }
    for (const item of items) next[item.id] = true
    setDownloadedIds(next)
    setNotice(
      tab === 'stickers'
        ? `ดาวน์โหลดสติกเกอร์ทั้งหมด (${items.length}) แล้ว`
        : `ดาวน์โหลดอิโมจิทั้งหมด (${items.length}) แล้ว`
    )
  }

  return (
    <div className="min-h-dvh bg-white text-slate-900 pb-24">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-100">
        <div className="h-14 px-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.replace(`/settings/stickers${returnQuery}`)}
              aria-label="ย้อนกลับ"
              className="p-2 rounded-full hover:bg-slate-100"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold tracking-tight">สติกเกอร์ของฉัน</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-sm font-medium text-slate-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-100"
            >
              {editing ? 'เสร็จสิ้น' : 'แก้ไข'}
            </button>
            <Link
              href={`/chat${returnQuery || '?tab=home'}`}
              className="text-xs font-medium text-emerald-600 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
            >
              กลับหน้าแชท
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-2 text-sm font-semibold border-t border-slate-100">
          <button
            type="button"
            onClick={() => setTab('stickers')}
            className={`py-3 border-b-2 transition ${
              tab === 'stickers'
                ? 'border-slate-950 text-slate-950'
                : 'border-transparent text-slate-400'
            }`}
          >
            สติกเกอร์ ({STICKER_PACKS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('emoji')}
            className={`py-3 border-b-2 transition ${
              tab === 'emoji'
                ? 'border-slate-950 text-slate-950'
                : 'border-transparent text-slate-400'
            }`}
          >
            อิโมจิ ({EMOJI_PACKS.length})
          </button>
        </div>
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
        {items.map((item) => {
          const isDone = Boolean(downloadedIds[item.id])
          return (
            <div key={item.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-2xl shrink-0">
                  {item.badge}
                </div>
                <div className="min-w-0">
                  <div className="text-[15px] font-medium truncate">{item.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.subtitle}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDownloadedIds((prev) => ({ ...prev, [item.id]: true }))
                  setNotice(`ดาวน์โหลด "${item.title}" แล้ว`)
                }}
                aria-label={`ดาวน์โหลด ${item.title}`}
                className={`p-2 rounded-full hover:bg-slate-100 shrink-0 ${
                  isDone ? 'text-[#06c755]' : 'text-slate-600'
                }`}
              >
                <Download className="w-5 h-5" />
              </button>
            </div>
          )
        })}
      </main>

      <div className="fixed bottom-0 inset-x-0 p-4 bg-white/95 backdrop-blur border-t border-slate-100">
        <button
          type="button"
          onClick={handleDownloadAll}
          className="w-full py-3 rounded-xl bg-[#06c755] text-white font-semibold text-sm hover:bg-[#05b34c] transition"
        >
          ดาวน์โหลดทั้งหมด ({items.length})
        </button>
      </div>
    </div>
  )
}