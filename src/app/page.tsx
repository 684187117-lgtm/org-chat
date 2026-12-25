'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Bell,
  Camera,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  FileText,
  Globe,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Info,
  KeyRound,
  Lock,
  LogOut,
  Megaphone,
  MessageCircle,
  Music,
  Palette,
  Phone,
  QrCode,
  Search,
  Shield,
  Smartphone,
  Smile,
  Sparkles,
  Type,
  UserCheck,
  Users,
  X,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type SettingItem = {
  id: string
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: string
  valueText?: string
  isNew?: boolean
}

type SettingSection = {
  title?: string
  items: SettingItem[]
}

const SECTIONS: SettingSection[] = [
  {
    title: 'ข้อมูลส่วนตัว',
    items: [
      { id: 'account', label: 'บัญชี', href: '/settings/account', icon: KeyRound },
      { id: 'privacy', label: 'ความเป็นส่วนตัว', href: '/settings/privacy', icon: Lock },
    ],
  },
  {
    title: 'สำรองข้อมูล & โอนย้ายบัญชี',
    items: [
      { id: 'backup', label: 'สำรองข้อมูลการแชท', href: '/settings/backup', icon: FileText, badge: 'ปิด' },
      { id: 'qr-transfer', label: 'คิวอาร์โค้ดสำหรับโอนย้ายบัญชีแบบง่าย', href: '/settings/transfer-qr', icon: QrCode },
      { id: 'transfer', label: 'ตัวเลือกในการโอนย้ายบัญชี', href: '/settings/transfer', icon: Smartphone },
    ],
  },
  {
    title: 'ร้าน',
    items: [
      { id: 'stickers', label: 'สติกเกอร์', href: '/settings/stickers', icon: Smile },
      { id: 'themes', label: 'ธีม', href: '/settings/themes', icon: Palette },
      { id: 'melody', label: 'เสียงเรียกเข้า / เมโลดี้', href: '/settings/melody', icon: Music },
      { id: 'fonts', label: 'รูปแบบตัวอักษร', href: '/settings/fonts', icon: Type, isNew: true },
      { id: 'app-icon', label: 'ไอคอนแอป', href: '/settings/app-icon', icon: Sparkles, isNew: true },
      { id: 'coins', label: 'เหรียญ', href: '/settings/coins', icon: CircleDollarSign },
    ],
  },
  {
    title: 'ทั่วไป',
    items: [
      { id: 'notifications', label: 'การแจ้งเตือน', href: '/settings/notifications', icon: Bell },
      { id: 'media', label: 'รูป & วิดีโอ', href: '/settings/media', icon: ImageIcon },
      { id: 'chats', label: 'แชท', href: '/settings/chats', icon: MessageCircle },
      { id: 'calls', label: 'โทร', href: '/settings/calls', icon: Phone },
      { id: 'albums', label: 'อัลบั้ม', href: '/settings/albums', icon: ImageIcon, valueText: 'ดูสิทธิประโยชน์' },
      { id: 'friends', label: 'เพื่อน', href: '/settings/friends', icon: Users },
      { id: 'home', label: 'หน้าหลัก', href: '/settings/home', icon: Home },
      { id: 'language', label: 'ภาษา', href: '/settings/language', icon: Globe },
      { id: 'labs', label: 'Labs', href: '/settings/labs', icon: Sparkles, isNew: true },
    ],
  },
  {
    title: 'ข้อมูลเกี่ยวกับแอป',
    items: [
      { id: 'privacy-policy', label: 'นโยบายความเป็นส่วนตัว', href: '/settings/privacy-policy', icon: UserCheck },
      { id: 'privacy-center', label: 'ศูนย์ความเป็นส่วนตัว', href: '/settings/privacy-center', icon: Shield },
      { id: 'announcements', label: 'ประกาศ', href: '/settings/announcements', icon: Megaphone, isNew: true },
      { id: 'help', label: 'ศูนย์ช่วยเหลือ', href: '/settings/help', icon: HelpCircle },
      { id: 'about', label: 'เกี่ยวกับแอป', href: '/settings/about', icon: Info },
    ],
  },
]

const AVATAR_CACHE_KEYS = [
  'org_profile_avatar_v1',
  'org_avatar_url',
  'profile_avatar_url',
]

function clearAvatarCache() {
  if (typeof window === 'undefined') return
  AVATAR_CACHE_KEYS.forEach((k) => localStorage.removeItem(k))
}

function extractStorageTarget(url: string): { bucket: string; path: string } | null {
  try {
    const u = new URL(url)
    const marker = '/object/public/'
    const idx = u.pathname.indexOf(marker)
    if (idx === -1) return null
    const rest = u.pathname.slice(idx + marker.length)
    const slashIdx = rest.indexOf('/')
    if (slashIdx === -1) return null
    return {
      bucket: decodeURIComponent(rest.slice(0, slashIdx)),
      path: decodeURIComponent(rest.slice(slashIdx + 1)),
    }
  } catch {
    return null
  }
}

export default function SettingsPage() {
  const router = useRouter()
  const supabase = useMemo(() => createClient(), [])
  const avatarInputRef = useRef<HTMLInputElement | null>(null)

  const [returnHref, setReturnHref] = useState('/chat?tab=home')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [signingOut, setSigningOut] = useState(false)

  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState('')
  const [displayName, setDisplayName] = useState('โปรไฟล์')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [avatarUrl, setAvatarUrl] = useState('')
  const [avatarVersion, setAvatarVersion] = useState(0)
  const [accountStatus, setAccountStatus] = useState('PENDING')

  const [editOpen, setEditOpen] = useState(false)
  const [draftName, setDraftName] = useState('')
  const [draftPhone, setDraftPhone] = useState('')
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null)
  const [removeAvatar, setRemoveAvatar] = useState(false)
  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  const querySuffix = useMemo(() => {
    const idx = returnHref.indexOf('?')
    return idx === -1 ? '' : returnHref.slice(idx)
  }, [returnHref])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const tab = params.get('tab') || 'home'
    const thread = params.get('thread')
    setReturnHref(
      thread
        ? `/chat?tab=${encodeURIComponent(tab)}&thread=${encodeURIComponent(thread)}`
        : `/chat?tab=${encodeURIComponent(tab)}`
    )
  }, [])

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      setLoading(true)
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user || !active) {
        setLoading(false)
        return
      }

      setUserId(user.id)
      setUserEmail(user.email ?? '')

      const { data: profile, error } = await supabase
        .from('profiles')
        .select('display_name, phone_number, avatar_url, status')
        .eq('id', user.id)
        .maybeSingle()

      if (!active) return
      if (error) {
        setFeedback('โหลดโปรไฟล์ไม่สำเร็จ: ' + error.message)
      }
      const name = profile?.display_name || user.email?.split('@')[0] || 'โปรไฟล์'
      setDisplayName(name)
      setPhoneNumber(profile?.phone_number || '')
      setAvatarUrl(profile?.avatar_url || '')
      setAccountStatus(profile?.status || 'PENDING')
      setLoading(false)
    }

    loadProfile()
    return () => {
      active = false
    }
  }, [supabase])

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    }
  }, [avatarPreview])

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase()
    return SECTIONS.map((sec) => ({
      ...sec,
      items: sec.items
        .map((item) =>
          item.id === 'account' ? { ...item, valueText: accountStatus } : item
        )
        .filter((item) => {
          if (!q) return true
          return (
            item.label.toLowerCase().includes(q) ||
            sec.title?.toLowerCase().includes(q)
          )
        }),
    })).filter((sec) => sec.items.length > 0)
  }, [query, accountStatus])

  const openEditModal = () => {
    setDraftName(displayName === 'โปรไฟล์' ? '' : displayName)
    setDraftPhone(phoneNumber)
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarPreview(null)
    setAvatarFile(null)
    setRemoveAvatar(false)
    setFeedback(null)
    setEditOpen(true)
  }

  const handleAvatarPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setFeedback('กรุณาเลือกไฟล์รูปภาพเท่านั้น')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback('ขนาดรูปต้องไม่เกิน 5 MB')
      return
    }
    if (avatarPreview) URL.revokeObjectURL(avatarPreview)
    setAvatarFile(file)
    setAvatarPreview(URL.createObjectURL(file))
    setRemoveAvatar(false)
    setFeedback(null)
  }

  const uploadAvatar = async (uid: string, file: File): Promise<string> => {
    const ext = (file.name.split('.').pop() || 'jpg')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
    const path = `${uid}/${Date.now()}.${ext || 'jpg'}`

    const candidates: Array<{ bucket: string; objectPath: string }> = [
      { bucket: 'avatars', objectPath: path },
      { bucket: 'chat-attachments', objectPath: `avatars/${path}` },
    ]

    let lastError = 'อัปโหลดรูปไม่สำเร็จ'

    for (const target of candidates) {
      const { error: uploadErr } = await supabase.storage
        .from(target.bucket)
        .upload(target.objectPath, file, {
          contentType: file.type || 'image/jpeg',
          upsert: true,
        })

      if (!uploadErr) {
        const { data: pub } = supabase.storage
          .from(target.bucket)
          .getPublicUrl(target.objectPath)
        if (pub?.publicUrl) return pub.publicUrl

        const { data: signed } = await supabase.storage
          .from(target.bucket)
          .createSignedUrl(target.objectPath, 60 * 60 * 24 * 365)
        if (signed?.signedUrl) return signed.signedUrl
      } else {
        lastError = uploadErr.message
      }
    }

    throw new Error(lastError)
  }

  const removeOldAvatarIfPossible = async (oldUrl: string, newUrl: string | null) => {
    if (!oldUrl || oldUrl === newUrl) return
    const parsed = extractStorageTarget(oldUrl)
    if (!parsed) return
    await supabase.storage.from(parsed.bucket).remove([parsed.path])
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId || saving) return
    setSaving(true)
    setFeedback(null)

    const previousAvatarUrl = avatarUrl

    try {
      let nextAvatarUrl: string | null = avatarUrl || null

      if (removeAvatar) {
        nextAvatarUrl = null
      } else if (avatarFile) {
        nextAvatarUrl = await uploadAvatar(userId, avatarFile)
      }

      const nextName = draftName.trim() || null
      const nextPhone = draftPhone.trim() || null

      const { data: updated, error } = await supabase
        .from('profiles')
        .update({
          display_name: nextName,
          phone_number: nextPhone,
          avatar_url: nextAvatarUrl,
        })
        .eq('id', userId)
        .select('id, display_name, phone_number, avatar_url')
        .maybeSingle()

      if (error || !updated) {
        setFeedback(
          'บันทึกโปรไฟล์ไม่สำเร็จ (ตรวจ RLS ของ profiles): ' +
            (error?.message || 'ไม่มีแถวถูกอัปเดต')
        )
        return
      }

      await removeOldAvatarIfPossible(previousAvatarUrl, updated.avatar_url)

      setDisplayName(updated.display_name || 'โปรไฟล์')
      setPhoneNumber(updated.phone_number || '')
      setAvatarUrl(updated.avatar_url || '')
      setAvatarVersion((v) => v + 1)

      if (typeof window !== 'undefined') {
        if (updated.avatar_url) {
          localStorage.setItem('org_profile_avatar_v1', updated.avatar_url)
        } else {
          clearAvatarCache()
        }
      }

      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
      setAvatarPreview(null)
      setAvatarFile(null)
      setRemoveAvatar(false)
      setEditOpen(false)
      setFeedback('บันทึกโปรไฟล์และรูปประจำตัวแล้ว')
      router.refresh()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ'
      setFeedback('อัปโหลดรูปไม่สำเร็จ: ' + msg)
    } finally {
      setSaving(false)
    }
  }

  const handleBack = () => {
    router.replace(returnHref)
  }

  const handleLogout = async () => {
    setSigningOut(true)
    await supabase.auth.signOut()
    clearAvatarCache()
    if (typeof window !== 'undefined') {
      window.location.replace('/login')
    } else {
      router.replace('/login')
    }
  }

  const displayAvatarSrc = avatarUrl
    ? `${avatarUrl}${avatarUrl.includes('?') ? '&' : '?'}v=${avatarVersion}`
    : ''
  const activeModalAvatar = removeAvatar
    ? ''
    : avatarPreview || displayAvatarSrc

  return (
    <div className="min-h-dvh bg-white text-slate-900 pb-10">
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-100">
        <div className="flex items-center justify-between px-3 h-14">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              aria-label="ย้อนกลับ"
              className="p-2 rounded-full hover:bg-slate-100"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold tracking-tight">ตั้งค่า</h1>
          </div>
          <Link
            href={returnHref}
            className="text-xs font-medium text-emerald-600 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50"
          >
            กลับหน้าแชท
          </Link>
        </div>

        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาการตั้งค่า, ความช่วยเหลือ"
              className="w-full bg-transparent text-sm focus:outline-none placeholder:text-slate-400"
            />
          </div>
        </div>
      </header>

      {feedback && (
        <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-slate-900 text-white text-xs flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)} className="underline ml-3">
            ปิด
          </button>
        </div>
      )}

      <main className="divide-y divide-slate-100">
        {!query.trim() && (
          <section className="px-4 py-4 space-y-4">
            <div className="flex items-center justify-between gap-3 py-1">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-14 h-14 rounded-full bg-slate-200 shrink-0 overflow-hidden flex items-center justify-center">
                  {displayAvatarSrc ? (
                    <img
                      src={displayAvatarSrc}
                      alt={displayName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-lg font-semibold text-slate-600">
                      {displayName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-lg font-medium truncate">
                    {loading ? 'กำลังโหลด...' : displayName}
                  </p>
                  {userEmail && (
                    <p className="text-xs text-slate-500 truncate">{userEmail}</p>
                  )}
                  {phoneNumber && (
                    <p className="text-xs text-slate-400 truncate">{phoneNumber}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={openEditModal}
                className="inline-flex items-center gap-1 text-xs px-3 py-1.5 rounded-full border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
              >
                แก้ไขโปรไฟล์ <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <Link
              href={`/settings/membership${querySuffix}`}
              className="flex items-center justify-between py-1"
            >
              <div>
                <p className="font-semibold text-base">Org Plus</p>
                <p className="text-xs text-slate-500">
                  ฟีเจอร์เสริมสำหรับสมาชิกภายในองค์กร
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-sm text-slate-400">
                ไม่ได้เป็นสมาชิก <ChevronRight className="w-4 h-4" />
              </span>
            </Link>
          </section>
        )}

        {filteredSections.map((section) => (
          <section key={section.title ?? 'group'} className="py-3">
            {section.title && (
              <h2 className="px-4 pb-2 text-xs font-medium text-slate-500">
                {section.title}
              </h2>
            )}
            <ul>
              {section.items.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.id}>
                    <Link
                      href={`${item.href}${querySuffix}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 active:bg-slate-100 transition"
                    >
                      <span className="flex items-center gap-3.5 min-w-0">
                        <Icon className="w-5 h-5 text-slate-700 shrink-0" />
                        <span className="text-[15px] truncate">{item.label}</span>
                        {item.isNew && (
                          <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                            N
                          </span>
                        )}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm text-slate-400 shrink-0">
                        {item.badge && (
                          <span className="px-2 py-0.5 text-xs rounded-full bg-slate-800 text-white">
                            {item.badge}
                          </span>
                        )}
                        {item.valueText && <span>{item.valueText}</span>}
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}

        <div className="px-4 pt-5">
          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-200 text-red-600 text-sm font-medium hover:bg-red-50 disabled:opacity-50"
          >
            <LogOut className="w-4 h-4" />
            {signingOut ? 'กำลังออกจากระบบ...' : 'ออกจากระบบ'}
          </button>
        </div>
      </main>

      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-end sm:items-center justify-center p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-md bg-white rounded-2xl p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">แก้ไขโปรไฟล์</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 rounded-full bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                {activeModalAvatar ? (
                  <img
                    src={activeModalAvatar}
                    alt="ตัวอย่างรูปโปรไฟล์"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-xl font-semibold text-slate-600">
                    {(draftName || displayName).slice(0, 1).toUpperCase()}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarPick}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  <Camera className="w-3.5 h-3.5" />
                  เปลี่ยนรูปโปรไฟล์
                </button>
                {(avatarUrl || avatarPreview) && !removeAvatar && (
                  <button
                    type="button"
                    onClick={() => {
                      if (avatarPreview) URL.revokeObjectURL(avatarPreview)
                      setAvatarPreview(null)
                      setAvatarFile(null)
                      setRemoveAvatar(true)
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs text-red-600 hover:bg-red-50"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">ชื่อที่แสดง</label>
              <input
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="เช่น สมชาย"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-600">เบอร์โทรศัพท์ / สถานะ</label>
              <input
                type="text"
                value={draftPhone}
                onChange={(e) => setDraftPhone(e.target.value)}
                placeholder="เช่น 0812345678"
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-slate-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="px-4 py-2 rounded-xl text-sm text-slate-600 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}