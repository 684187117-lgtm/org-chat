'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Music, Plus, X } from 'lucide-react'

type MelodyOption = {
  id: string
  label: string
  freq: number
}

const RING_OPTIONS: MelodyOption[] = [
  { id: 'xylophone', label: 'ไซโลโฟน', freq: 523.25 },
  { id: 'spring', label: 'ฤดูใบไม้ผลิ', freq: 659.25 },
  { id: 'lans', label: 'LANS', freq: 783.99 },
  { id: 'classic', label: 'เสียงกริ่งโทรศัพท์', freq: 440 },
]

const RINGBACK_OPTIONS: MelodyOption[] = [
  { id: 'xylophone', label: 'ไซโลโฟน', freq: 523.25 },
  { id: 'spring', label: 'ฤดูใบไม้ผลิ', freq: 659.25 },
  { id: 'lans', label: 'LANS', freq: 783.99 },
]

type MelodyState = {
  ringtoneId: string
  ringbackId: string
  customRingFriends: string[]
  customRingbackFriends: string[]
}

const DEFAULT_MELODY: MelodyState = {
  ringtoneId: 'xylophone',
  ringbackId: 'xylophone',
  customRingFriends: [],
  customRingbackFriends: [],
}

function playPreviewTone(freq: number) {
  if (typeof window === 'undefined') return
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return
  try {
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.36)
    window.setTimeout(() => void ctx.close(), 450)
  } catch {
    // ignore audio block
  }
}

export default function MelodySettingsPage() {
  const router = useRouter()
  const [returnQuery, setReturnQuery] = useState('')
  const [state, setState] = useState<MelodyState>(DEFAULT_MELODY)
  const [view, setView] = useState<'main' | 'ringtone' | 'ringback'>('main')
  const [draftId, setDraftId] = useState('xylophone')
  const [friendModal, setFriendModal] = useState<'ring' | 'ringback' | null>(null)
  const [friendName, setFriendName] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const sp = new URLSearchParams(window.location.search)
    const qs = new URLSearchParams()
    if (sp.get('tab')) qs.set('tab', sp.get('tab')!)
    if (sp.get('thread')) qs.set('thread', sp.get('thread')!)
    setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

    try {
      const raw = localStorage.getItem('org_melody_prefs_v1')
      if (raw) setState({ ...DEFAULT_MELODY, ...JSON.parse(raw) })
    } catch {
      // ignore
    }
  }, [])

  const saveState = (next: MelodyState, msg?: string) => {
    setState(next)
    if (typeof window !== 'undefined') {
      localStorage.setItem('org_melody_prefs_v1', JSON.stringify(next))
    }
    if (msg) setNotice(msg)
  }

  const currentRing = RING_OPTIONS.find((o) => o.id === state.ringtoneId) ?? RING_OPTIONS[0]
  const currentRingback =
    RINGBACK_OPTIONS.find((o) => o.id === state.ringbackId) ?? RINGBACK_OPTIONS[0]

  const handleBack = () => {
    if (view !== 'main') {
      setView('main')
      return
    }
    router.replace(`/settings${returnQuery}`)
  }

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault()
    const name = friendName.trim()
    if (!name || !friendModal) return
    if (friendModal === 'ring') {
      saveState(
        { ...state, customRingFriends: [...state.customRingFriends, name] },
        `เพิ่มเสียงเรียกเข้าที่กำหนดเองให้ ${name} แล้ว`
      )
    } else {
      saveState(
        { ...state, customRingbackFriends: [...state.customRingbackFriends, name] },
        `เพิ่มเสียงรอสายที่กำหนดเองให้ ${name} แล้ว`
      )
    }
    setFriendName('')
    setFriendModal(null)
  }

  const title =
    view === 'ringtone'
      ? 'เสียงเรียกเข้า'
      : view === 'ringback'
        ? 'เสียงรอสาย'
        : 'LANS Melody'

  return (
    <div className="min-h-dvh bg-white text-slate-900 pb-24">
      <header className="sticky top-0 z-10 h-14 px-3 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBack}
            aria-label="ย้อนกลับ"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-xl font-bold tracking-tight">{title}</h1>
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

      {view === 'main' && (
        <main className="divide-y divide-slate-100">
          <section className="py-2">
            <h2 className="px-4 pb-2 text-xs font-medium text-slate-500">LANS Melody</h2>

            <button
              type="button"
              onClick={() => {
                setDraftId(state.ringtoneId)
                setView('ringtone')
              }}
              className="w-full px-4 py-4 flex items-start justify-between gap-3 hover:bg-slate-50 text-left"
            >
              <div>
                <div className="text-[16px]">เสียงเรียกเข้า</div>
                <p className="text-xs text-slate-400 mt-1">
                  เปิดคลนบนอุปกรณ์ของคุณเมื่อมีเพื่อนโทรมา
                </p>
              </div>
              <span className="flex items-center gap-1 text-sm text-[#06c755] shrink-0">
                <Music className="w-3.5 h-3.5" />
                {currentRing.label}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDraftId(state.ringbackId)
                setView('ringback')
              }}
              className="w-full px-4 py-4 flex items-start justify-between gap-3 hover:bg-slate-50 text-left"
            >
              <div>
                <div className="text-[16px]">เสียงรอสาย</div>
                <p className="text-xs text-slate-400 mt-1">
                  เปิดคลนบนอุปกรณ์ของคุณเพื่อเมื่อโทรหาคุณ
                </p>
              </div>
              <span className="flex items-center gap-1 text-sm text-[#06c755] shrink-0">
                <Music className="w-3.5 h-3.5" />
                {currentRingback.label}
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotice('เปิดร้านเมโลดี้เรียบร้อยแล้ว')}
              className="w-full px-4 py-4 flex items-center justify-between hover:bg-slate-50 text-left"
            >
              <span className="text-[16px]">ไปที่ร้านเมโลดี้</span>
              <span className="flex items-center gap-2 text-[#06c755]">
                <Music className="w-5 h-5" />
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>
          </section>
        </main>
      )}

      {view === 'ringtone' && (
        <main className="divide-y divide-slate-100">
          <div className="px-4 py-4">
            <div className="text-xs text-slate-500">เสียงเรียกเข้าเริ่มต้น</div>
            <div className="text-base font-semibold mt-1">{currentRing.label}</div>
            <p className="text-xs text-slate-400 mt-1">
              คุณจะได้ยินเสียงเรียกเข้าเริ่มต้นเมื่อเพื่อนที่โทรหาคุณไม่มีเสียงเรียกเข้าที่กำหนดเอง
            </p>
          </div>

          <div className="px-4 py-4 space-y-3">
            <div className="text-xs text-slate-500">LANS Melody</div>
            <button
              type="button"
              onClick={() => setNotice('ยังไม่มีเพลงใน LANS Melody')}
              className="w-full flex items-center gap-3 py-2 text-left hover:bg-slate-50 rounded-xl px-2"
            >
              <span className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600">
                <Plus className="w-5 h-5" />
              </span>
              <span className="text-sm font-medium flex items-center gap-1.5">
                <Music className="w-4 h-4 text-[#06c755]" />
                ซื้อเพลงที่ LANS Melody
              </span>
            </button>
          </div>

          <div className="px-4 py-3 space-y-1">
            <div className="text-xs text-slate-500 pb-1">เสียงเริ่มต้นของ LANS</div>
            {RING_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDraftId(opt.id)
                  playPreviewTone(opt.freq)
                }}
                className="w-full py-3 flex items-center justify-between text-left"
              >
                <div>
                  <div
                    className={`text-[15px] ${
                      draftId === opt.id ? 'text-[#06c755] font-semibold' : ''
                    }`}
                  >
                    {opt.label}
                  </div>
                  {opt.id === 'xylophone' && (
                    <div className="text-xs text-slate-400">เสียงเรียกเข้าเริ่มต้น</div>
                  )}
                </div>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    draftId === opt.id ? 'border-[#06c755]' : 'border-slate-300'
                  }`}
                >
                  {draftId === opt.id && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#06c755]" />
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="px-4 py-4 space-y-2">
            <div className="text-sm font-semibold">เสียงเรียกเข้าที่กำหนดเอง</div>
            <p className="text-xs text-slate-400">ตั้งค่าเสียงเรียกเข้าที่กำหนดเองสำหรับเพื่อน</p>
            <button
              type="button"
              onClick={() => setFriendModal('ring')}
              className="inline-flex items-center gap-2 pt-2 text-sm font-medium text-slate-800"
            >
              <span className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              เพิ่มเพื่อน
            </button>
            {state.customRingFriends.map((name) => (
              <div key={name} className="text-xs text-slate-600 pl-1">
                • {name}
              </div>
            ))}
          </div>

          <div className="fixed bottom-0 inset-x-0 p-4 bg-white border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                saveState({ ...state, ringtoneId: draftId }, 'บันทึกเสียงเรียกเข้าแล้ว')
                setView('main')
              }}
              className="w-full py-3 rounded-xl bg-[#06c755] text-white font-semibold text-sm"
            >
              ตกลง
            </button>
          </div>
        </main>
      )}

      {view === 'ringback' && (
        <main className="divide-y divide-slate-100">
          <div className="px-4 py-4">
            <div className="text-xs text-slate-500">เสียงรอสายเริ่มต้น</div>
            <div className="text-base font-semibold mt-1">{currentRingback.label}</div>
          </div>

          <div className="px-4 py-3 space-y-1">
            <div className="text-xs text-slate-500 pb-1">เสียงเริ่มต้นของ LANS</div>
            {RINGBACK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setDraftId(opt.id)
                  playPreviewTone(opt.freq)
                }}
                className="w-full py-3 flex items-center justify-between text-left"
              >
                <span
                  className={`text-[15px] ${
                    draftId === opt.id ? 'text-[#06c755] font-semibold' : ''
                  }`}
                >
                  {opt.label}
                </span>
                <span
                  className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                    draftId === opt.id ? 'border-[#06c755]' : 'border-slate-300'
                  }`}
                >
                  {draftId === opt.id && (
                    <span className="w-2.5 h-2.5 rounded-full bg-[#06c755]" />
                  )}
                </span>
              </button>
            ))}
          </div>

          <div className="px-4 py-4 space-y-2">
            <div className="text-sm font-semibold">เสียงรอสายที่กำหนดเอง</div>
            <button
              type="button"
              onClick={() => setFriendModal('ringback')}
              className="inline-flex items-center gap-2 pt-1 text-sm font-medium text-slate-800"
            >
              <span className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </span>
              เพิ่มเพื่อน
            </button>
            {state.customRingbackFriends.map((name) => (
              <div key={name} className="text-xs text-slate-600 pl-1">
                • {name}
              </div>
            ))}
          </div>

          <div className="fixed bottom-0 inset-x-0 p-4 bg-white border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                saveState({ ...state, ringbackId: draftId }, 'บันทึกเสียงรอสายแล้ว')
                setView('main')
              }}
              className="w-full py-3 rounded-xl bg-[#06c755] text-white font-semibold text-sm"
            >
              ตกลง
            </button>
          </div>
        </main>
      )}

      {friendModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddFriend}
            className="w-full max-w-sm bg-white rounded-2xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">เพิ่มเพื่อน</h2>
              <button type="button" onClick={() => setFriendModal(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="พิมพ์ชื่อเพื่อน"
              className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none"
            />
            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-[#06c755] text-white text-sm font-semibold"
            >
              ยืนยัน
            </button>
          </form>
        </div>
      )}
    </div>
  )
}