'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Prefs = {
  muteNotifications: boolean
  autoDownloadMedia: boolean
  enterToSend: boolean
  showReadReceipts: boolean
  theme: 'sky' | 'emerald' | 'slate'
  fontSize: 'sm' | 'md' | 'lg'
  language: 'th' | 'en'
}

const DEFAULT_PREFS: Prefs = {
  muteNotifications: false,
  autoDownloadMedia: true,
  enterToSend: true,
  showReadReceipts: true,
  theme: 'sky',
  fontSize: 'md',
  language: 'th',
}

const META: Record<string, { title: string; desc: string }> = {
  account: { title: 'บัญชี', desc: 'ข้อมูลอีเมล สถานะบัญชี และความปลอดภัย' },
  privacy: { title: 'ความเป็นส่วนตัว', desc: 'การยืนยันการอ่านและการแสดงตัวตน' },
  backup: { title: 'สำรองข้อมูลการแชท', desc: 'สถานะการสำรองข้อมูลข้อความและไฟล์แนบ' },
  'transfer-qr': { title: 'คิวอาร์โค้ดโอนย้ายบัญชี', desc: 'ใช้สำหรับย้ายบัญชีไปยังอุปกรณ์ใหม่' },
  transfer: { title: 'ตัวเลือกการโอนย้ายบัญชี', desc: 'ตรวจสอบความพร้อมก่อนย้ายเครื่อง' },
  stickers: { title: 'สติกเกอร์', desc: 'ชุดสติกเกอร์ที่ใช้ในห้องสนทนา' },
  themes: { title: 'ธีม', desc: 'เลือกโทนสีพื้นหลังห้องแชท' },
  melody: { title: 'เสียงเรียกเข้า / เมโลดี้', desc: 'เสียงแจ้งเตือนเมื่อมีข้อความเข้า' },
  fonts: { title: 'รูปแบบตัวอักษร', desc: 'ปรับขนาดตัวอักษรในหน้าแชท' },
  'app-icon': { title: 'ไอคอนแอป', desc: 'ตัวอย่างสัญลักษณ์แอปภายในองค์กร' },
  coins: { title: 'เหรียญ', desc: 'ยอดเครดิตและประวัติการใช้งาน' },
  notifications: { title: 'การแจ้งเตือน', desc: 'เปิดหรือปิดเสียงแจ้งเตือนข้อความ' },
  media: { title: 'รูป & วิดีโอ', desc: 'การโหลดสื่ออัตโนมัติในห้องแชท' },
  chats: { title: 'แชท', desc: 'พฤติกรรมการกดส่งข้อความและแสดงผล' },
  calls: { title: 'โทร', desc: 'ตั้งค่าการรับสายในห้องสนทนา' },
  albums: { title: 'อัลบั้ม', desc: 'จัดการรูปภาพและไฟล์ที่แชร์ร่วมกัน' },
  friends: { title: 'เพื่อน', desc: 'การแสดงผลรายชื่อเพื่อนร่วมงาน' },
  home: { title: 'หน้าหลัก', desc: 'ตั้งค่าการแสดงผลแท็บหน้าแรก' },
  language: { title: 'ภาษา', desc: 'เลือกภาษาหลักของแอป' },
  labs: { title: 'Labs', desc: 'ทดลองเปิดฟีเจอร์ใหม่ก่อนใคร' },
  membership: { title: 'Org Plus', desc: 'สถานะสมาชิกฟีเจอร์เสริมขององค์กร' },
}

export default function SettingDetailPage() {
  const params = useParams<{ slug: string }>()
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const slug = params?.slug || 'account'
  const meta = META[slug] ?? {
    title: 'ตั้งค่าเพิ่มเติม',
    desc: 'รายละเอียดและการตั้งค่าของหัวข้อนี้',
  }

  const [returnQuery, setReturnQuery] = useState('')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS)
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search)
      const tab = sp.get('tab')
      const thread = sp.get('thread')
      const qs = new URLSearchParams()
      if (tab) qs.set('tab', tab)
      if (thread) qs.set('thread', thread)
      setReturnQuery(qs.toString() ? `?${qs.toString()}` : '')

      try {
        const raw = localStorage.getItem('org_chat_prefs_v1')
        if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) })
      } catch {
        // ignore storage parse error
      }
    }

    void (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setEmail(user.email ?? '')
      const { data: prof } = await supabase
        .from('profiles')
        .select('status')
        .eq('id', user.id)
        .maybeSingle()
      if (prof?.status) setStatus(prof.status)
    })()
  }, [supabase])

  const updatePrefs = (patch: Partial<Prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      localStorage.setItem('org_chat_prefs_v1', JSON.stringify(next))
      return next
    })
    setSavedMsg('บันทึกการตั้งค่าแล้ว')
  }

  return (
    <div className="min-h-dvh bg-white text-slate-900">
      <header className="sticky top-0 z-10 h-14 px-3 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => router.replace(`/settings${returnQuery}`)}
            aria-label="กลับไปหน้าตั้งค่า"
            className="p-2 rounded-full hover:bg-slate-100"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-bold truncate">{meta.title}</h1>
        </div>
        <Link
          href={`/chat${returnQuery || '?tab=home'}`}
          className="text-xs font-medium text-emerald-600 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
        >
          กลับหน้าแชท
        </Link>
      </header>

      <main className="p-4 max-w-xl space-y-4">
        <p className="text-sm text-slate-500">{meta.desc}</p>

        {savedMsg && (
          <div className="px-3.5 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-medium">
            {savedMsg}
          </div>
        )}

        {slug === 'account' && (
          <div className="rounded-2xl border border-slate-200 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">อีเมล</span>
              <span className="font-medium">{email || '-'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">สถานะบัญชี</span>
              <span className="font-semibold text-emerald-600">{status || 'ACTIVE'}</span>
            </div>
          </div>
        )}

        {slug === 'notifications' && (
          <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm">
            <span>ปิดเสียงแจ้งเตือนชั่วคราว</span>
            <input
              type="checkbox"
              checked={prefs.muteNotifications}
              onChange={(e) => updatePrefs({ muteNotifications: e.target.checked })}
            />
          </label>
        )}

        {slug === 'media' && (
          <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm">
            <span>ดาวน์โหลดรูปและวิดีโออัตโนมัติ</span>
            <input
              type="checkbox"
              checked={prefs.autoDownloadMedia}
              onChange={(e) => updatePrefs({ autoDownloadMedia: e.target.checked })}
            />
          </label>
        )}

        {slug === 'chats' && (
          <div className="space-y-2.5">
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm">
              <span>กด Enter เพื่อส่งข้อความ</span>
              <input
                type="checkbox"
                checked={prefs.enterToSend}
                onChange={(e) => updatePrefs({ enterToSend: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm">
              <span>แสดงสถานะอ่านแล้ว (Read)</span>
              <input
                type="checkbox"
                checked={prefs.showReadReceipts}
                onChange={(e) => updatePrefs({ showReadReceipts: e.target.checked })}
              />
            </label>
          </div>
        )}

        {slug === 'themes' && (
          <div className="grid grid-cols-3 gap-2">
            {(['sky', 'emerald', 'slate'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => updatePrefs({ theme: t })}
                className={`py-3 rounded-xl border text-xs font-semibold capitalize ${
                  prefs.theme === t ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {slug === 'fonts' && (
          <div className="grid grid-cols-3 gap-2">
            {(['sm', 'md', 'lg'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => updatePrefs({ fontSize: sz })}
                className={`py-3 rounded-xl border text-xs font-semibold uppercase ${
                  prefs.fontSize === sz ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        )}

        {slug === 'language' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => updatePrefs({ language: 'th' })}
              className={`py-3 rounded-xl border text-xs font-semibold ${
                prefs.language === 'th' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200'
              }`}
            >
              ไทย (TH)
            </button>
            <button
              type="button"
              onClick={() => updatePrefs({ language: 'en' })}
              className={`py-3 rounded-xl border text-xs font-semibold ${
                prefs.language === 'en' ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200'
              }`}
            >
              English (EN)
            </button>
          </div>
        )}
      </main>
    </div>
  )
}