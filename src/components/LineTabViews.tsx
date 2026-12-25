'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { AdminRequestsButton } from '@/components/AdminRequestsButton'
import {
  Bell,
  Bookmark,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Gift,
  Lock,
  MessageCircle,
  MessageSquarePlus,
  Music,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  Smile,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react'

export type LineTabKey = 'home' | 'chats' | 'openchat' | 'today'

export type LineSidebarThreadItem = {
  id: string
  name: string
  role: string
  avatarText: string
  avatarBg: string
  avatarUrl?: string | null
  isGroup?: boolean
  unread: number
  lastMessage: string
  lastTime: string
  online?: boolean
  pinned?: boolean
}

type DirectoryFriendItem = LineSidebarThreadItem & {
  friendUserId?: string
}

export type TodayAnnouncementItem = {
  id: string
  category: string
  title: string
  body: string
  author: string
  createdAt: string
}

const TODAY_CATEGORIES = ['TOP', 'ดูดวง', 'Eats', 'ข่าว', 'LUXE', 'บันเทิง']

const AVATAR_KEYS = [
  'org_profile_avatar_v1',
  'org_avatar_url',
  'profile_avatar_url',
  'org_chat_avatar_v1',
  'avatar_url',
]

function readFallbackAvatar(): string | null {
  if (typeof window === 'undefined') return null
  for (const k of AVATAR_KEYS) {
    const v = localStorage.getItem(k)
    if (v && v.trim()) return v.trim()
  }
  return null
}

function ThreadAvatar({
  name,
  avatarText,
  avatarBg,
  avatarUrl,
  sizeClass = 'w-11 h-11 text-sm',
}: {
  name: string
  avatarText: string
  avatarBg: string
  avatarUrl?: string | null
  sizeClass?: string
}) {
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    setBroken(false)
  }, [avatarUrl])

  if (avatarUrl && !broken) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setBroken(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 ring-1 ring-slate-200`}
      />
    )
  }

  return (
    <div
      className={`${sizeClass} rounded-full ${avatarBg} text-white font-semibold flex items-center justify-center shrink-0`}
    >
      {avatarText}
    </div>
  )
}

export type LineTabViewsProps = {
  tab: LineTabKey
  threads: LineSidebarThreadItem[]
  activeThreadId: string | null
  searchQuery: string
  profileName: string
  profileRole?: string | null
  profileStatus?: string
  profileAvatarUrl: string | null
  querySuffix: string
  todayCategory: string
  canPostToday?: boolean
  todayPosts?: TodayAnnouncementItem[]
  onCreateTodayPost?: (post: { category: string; title: string; body: string }) => void
  onChangeTab: (tab: LineTabKey) => void
  onChangeTodayCategory: (cat: string) => void
  onSearchChange: (q: string) => void
  onSelectThread: (id: string) => void
  onCreateThread: () => void
  onOpenAddFriend?: () => void
  onStartChatWithFriend?: (friend: { id: string; name: string }) => void
  onNotify: (msg: string) => void
}

export function LineTabViews({
  tab,
  threads,
  activeThreadId,
  searchQuery,
  profileName,
  profileRole,
  profileStatus = 'ใส่ข้อความสถานะ',
  profileAvatarUrl,
  querySuffix,
  todayCategory,
  canPostToday = false,
  todayPosts = [],
  onCreateTodayPost,
  onChangeTab,
  onChangeTodayCategory,
  onSearchChange,
  onSelectThread,
  onCreateThread,
  onOpenAddFriend,
  onStartChatWithFriend,
  onNotify,
}: LineTabViewsProps) {
  const supabase = useMemo(() => createClient(), [])
  const avatarFallback = (profileName || 'S').slice(0, 1).toUpperCase()
  const [fallbackAvatar, setFallbackAvatar] = useState<string | null>(null)
  const [avatarBroken, setAvatarBroken] = useState(false)
  const [showComposer, setShowComposer] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftBody, setDraftBody] = useState('')

  const [showFriendsDirectory, setShowFriendsDirectory] = useState(false)
  const [directoryTab, setDirectoryTab] = useState<'friends' | 'groups'>('friends')
  const [friendFilter, setFriendFilter] = useState('')
  const [selectedFriend, setSelectedFriend] = useState<DirectoryFriendItem | null>(null)
  const [dbFriends, setDbFriends] = useState<DirectoryFriendItem[]>([])

  useEffect(() => {
    let active = true
    let timerId: number | null = null

    const applyAvatarState = (nextFallback: string | null) => {
      timerId = window.setTimeout(() => {
        if (!active) return
        setFallbackAvatar(nextFallback)
        setAvatarBroken(false)
      }, 0)
    }

    const syncAvatar = async () => {
      if (profileAvatarUrl) {
        applyAvatarState(null)
        return
      }

      const localImg = readFallbackAvatar()
      if (localImg) {
        applyAvatarState(localImg)
        return
      }

      try {
        const { data } = await supabase.auth.getUser()
        const meta = (data.user?.user_metadata ?? {}) as Record<string, unknown>
        const remoteImg =
          (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
          (typeof meta.picture === 'string' && meta.picture) ||
          (typeof meta.photo_url === 'string' && meta.photo_url) ||
          null
        applyAvatarState(remoteImg)
      } catch {
        applyAvatarState(null)
      }
    }

    void syncAvatar()
    const onEvent = () => {
      void syncAvatar()
    }
    window.addEventListener('storage', onEvent)
    window.addEventListener('focus', onEvent)
    return () => {
      active = false
      if (timerId !== null) window.clearTimeout(timerId)
      window.removeEventListener('storage', onEvent)
      window.removeEventListener('focus', onEvent)
    }
  }, [profileAvatarUrl, supabase, tab])

  useEffect(() => {
    if (!showFriendsDirectory && tab !== 'home') return
    let active = true

    const loadFriendships = async () => {
      try {
        const { data: authData } = await supabase.auth.getUser()
        const uid = authData.user?.id
        if (!uid) return

        const { data: rows, error } = await supabase
          .from('friendships')
          .select('friend_id')
          .eq('user_id', uid)

        if (error || !active) return
        const friendIds = Array.from(
          new Set((rows ?? []).map((r) => r.friend_id).filter(Boolean))
        )
        if (friendIds.length === 0) {
          setDbFriends([])
          return
        }

        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, display_name, phone_number, avatar_url')
          .in('id', friendIds)

        if (!active) return

        const mapped: DirectoryFriendItem[] = (profiles ?? []).map((p, idx) => {
          const name = p.display_name || 'ผู้ใช้'
          const matchedThread = threads.find((t) => t.name === name)
          return {
            id: matchedThread?.id ?? `friend:${p.id}`,
            friendUserId: p.id,
            name,
            role: p.phone_number || 'เพื่อนในบัญชี',
            avatarText: name.slice(0, 1).toUpperCase(),
            avatarBg:
              matchedThread?.avatarBg ??
              (idx % 2 === 0 ? 'bg-emerald-600' : 'bg-sky-600'),
            avatarUrl: p.avatar_url ?? matchedThread?.avatarUrl ?? null,
            isGroup: false,
            unread: matchedThread?.unread ?? 0,
            lastMessage: matchedThread?.lastMessage ?? '',
            lastTime: matchedThread?.lastTime ?? '',
          }
        })

        setDbFriends(mapped)
      } catch {
        // ignore fetch errors so UI stays usable
      }
    }

    void loadFriendships()
    return () => {
      active = false
    }
  }, [showFriendsDirectory, supabase, tab, threads])

  const avatarSrc = profileAvatarUrl || fallbackAvatar

  const visibleTodayPosts = todayPosts.filter((p) => {
    if (todayCategory !== 'TOP' && p.category !== todayCategory) return false
    const q = searchQuery.trim().toLowerCase()
    if (!q) return true
    return p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q)
  })

  const groupThreads = threads.filter(
    (t) => Boolean(t.isGroup) || /กลุ่ม|group/i.test(t.role || '') || /กลุ่ม/.test(t.name)
  )
  const threadDirects = threads.filter((t) => !groupThreads.some((g) => g.id === t.id))

  const directThreads: DirectoryFriendItem[] = useMemo(() => {
    const map = new Map<string, DirectoryFriendItem>()
    for (const f of dbFriends) {
      map.set(f.name.toLowerCase(), f)
    }
    for (const t of threadDirects) {
      const key = t.name.toLowerCase()
      const existing = map.get(key)
      map.set(key, {
        ...t,
        avatarUrl: t.avatarUrl ?? existing?.avatarUrl ?? null,
        friendUserId: existing?.friendUserId,
      })
    }
    return Array.from(map.values())
  }, [dbFriends, threadDirects])

  const sourceList = directoryTab === 'friends' ? directThreads : groupThreads

  const filteredDirectory = sourceList.filter((t) => {
    const q = friendFilter.trim().toLowerCase()
    if (!q) return true
    return (
      t.name.toLowerCase().includes(q) ||
      (t.role || '').toLowerCase().includes(q) ||
      (t.lastMessage || '').toLowerCase().includes(q)
    )
  })

  const openDirectory = (initialTab: 'friends' | 'groups') => {
    setFriendFilter('')
    setSelectedFriend(null)
    setDirectoryTab(initialTab)
    setShowFriendsDirectory(true)
  }

  const handleSubmitPost = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canPostToday) {
      onNotify('เฉพาะผู้ที่ได้รับอนุญาตเท่านั้นที่โพสต์หน้า TODAY ได้')
      return
    }
    const title = draftTitle.trim()
    const body = draftBody.trim()
    if (!title || !body) return
    onCreateTodayPost?.({
      category: todayCategory === 'TOP' ? 'ข่าว' : todayCategory,
      title,
      body,
    })
    setDraftTitle('')
    setDraftBody('')
    setShowComposer(false)
    onNotify('เผยแพร่ประกาศบน TODAY แล้ว')
  }

  if (tab === 'home') {
    if (showFriendsDirectory) {
      return (
        <div className="relative flex-1 min-h-0 overflow-y-auto bg-white">
          <div className="sticky top-0 z-10 bg-white border-b border-slate-100">
            <div className="h-12 px-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFriend(null)
                    setShowFriendsDirectory(false)
                  }}
                  aria-label="กลับไปหน้าหลัก"
                  className="p-1.5 rounded-full hover:bg-slate-100 text-slate-800"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="text-base font-bold text-slate-900 truncate">รายชื่อเพื่อน</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenAddFriend?.()}
                className="px-2.5 py-1.5 rounded-lg bg-[#06C755] text-white text-xs font-semibold flex items-center gap-1 shrink-0"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>เพิ่มเพื่อน</span>
              </button>
            </div>

            <div className="px-4 flex items-center gap-5 text-sm">
              <button
                type="button"
                onClick={() => {
                  setSelectedFriend(null)
                  setDirectoryTab('friends')
                }}
                className={`pb-2 border-b-2 ${
                  directoryTab === 'friends'
                    ? 'border-slate-900 font-bold text-slate-900'
                    : 'border-transparent text-slate-400'
                }`}
              >
                เพื่อน ({directThreads.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedFriend(null)
                  setDirectoryTab('groups')
                }}
                className={`pb-2 border-b-2 ${
                  directoryTab === 'groups'
                    ? 'border-slate-900 font-bold text-slate-900'
                    : 'border-transparent text-slate-400'
                }`}
              >
                กลุ่ม ({groupThreads.length})
              </button>
            </div>
          </div>

          <div className="p-3 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={friendFilter}
                onChange={(e) => setFriendFilter(e.target.value)}
                placeholder="ค้นหาด้วยชื่อ"
                className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-100 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
            </div>

            {directoryTab === 'groups' && (
              <button
                type="button"
                onClick={onCreateThread}
                className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center gap-3 text-left"
              >
                <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">สร้างกลุ่ม</div>
                  <div className="text-xs text-slate-400">ตั้งชื่อกลุ่มและเริ่มแชทกับเพื่อน</div>
                </div>
              </button>
            )}

            {filteredDirectory.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center space-y-2">
                <div className="text-sm font-semibold text-slate-800">
                  {directoryTab === 'friends' ? 'ไม่พบรายชื่อเพื่อน' : 'ยังไม่มีกลุ่ม'}
                </div>
                <div className="text-xs text-slate-400">
                  {directoryTab === 'friends'
                    ? 'ลองเปลี่ยนคำค้นหา หรือกดปุ่มเพิ่มเพื่อนด้านบน'
                    : 'กดปุ่มสร้างกลุ่มด้านบนเพื่อเริ่มห้องกลุ่ม'}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredDirectory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedFriend(item)}
                    className="w-full py-2.5 px-2 flex items-center justify-between gap-3 text-left rounded-xl hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ThreadAvatar
                        name={item.name}
                        avatarText={item.avatarText}
                        avatarBg={item.avatarBg}
                        avatarUrl={item.avatarUrl}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {item.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {item.lastMessage || item.role || 'พร้อมสนทนา'}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedFriend && (
            <div className="fixed inset-0 z-30 bg-black/50 flex items-end sm:items-center justify-center p-4">
              <div className="w-full max-w-sm rounded-3xl bg-white p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-400">โปรไฟล์</span>
                  <button
                    type="button"
                    onClick={() => setSelectedFriend(null)}
                    aria-label="ปิดโปรไฟล์"
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-col items-center text-center gap-2 py-1">
                  <ThreadAvatar
                    name={selectedFriend.name}
                    avatarText={selectedFriend.avatarText}
                    avatarBg={selectedFriend.avatarBg}
                    avatarUrl={selectedFriend.avatarUrl}
                    sizeClass="w-16 h-16 text-xl"
                  />
                  <div className="text-lg font-bold text-slate-900">{selectedFriend.name}</div>
                  <div className="text-xs text-slate-500">
                    {selectedFriend.lastMessage || selectedFriend.role || 'สมาชิกในระบบ'}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedFriend(null)}
                    className="py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    ปิด
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const friend = selectedFriend
                      const targetId = friend.id
                      setSelectedFriend(null)
                      setShowFriendsDirectory(false)
                      if (!targetId.startsWith('friend:')) {
                        onSelectThread(targetId)
                      } else if (onStartChatWithFriend) {
                        const friendId = targetId.replace(/^friend:/, '')
                        onStartChatWithFriend({ id: friendId, name: friend.name })
                      } else {
                        onNotify(`ยังไม่พบห้องแชทของ ${friend.name}`)
                      }
                    }}
                    className="py-2.5 rounded-xl bg-[#06C755] text-white text-sm font-semibold flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>แชท</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )
    }

    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        <div className="sticky top-0 z-10 h-12 px-4 bg-white flex items-center justify-end gap-2.5 text-slate-800">
          <AdminRequestsButton role={profileRole} />
          <button
            type="button"
            onClick={() => onNotify('รายการที่บันทึกไว้')}
            aria-label="บันทึก"
            className="p-1.5 rounded-full hover:bg-slate-100"
          >
            <Bookmark className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNotify('ไม่มีการแจ้งเตือนใหม่')}
            aria-label="แจ้งเตือน"
            className="relative p-1.5 rounded-full hover:bg-slate-100"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#06C755]" />
          </button>
          <button
            type="button"
            onClick={() => onOpenAddFriend?.()}
            aria-label="เพิ่มเพื่อน"
            className="p-1.5 rounded-full hover:bg-slate-100"
          >
            <UserPlus className="w-5 h-5" />
          </button>
          <Link
            href={`/settings${querySuffix}`}
            aria-label="ตั้งค่า"
            className="relative p-1.5 rounded-full hover:bg-slate-100"
          >
            <Settings className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#06C755]" />
          </Link>
        </div>

        <div className="px-4 pb-6 space-y-4">
          <div className="flex items-start justify-between gap-3 pt-1">
            <div className="min-w-0">
              <div className="text-[22px] font-bold text-slate-900 leading-tight truncate">
                {profileName}
              </div>
              <button
                type="button"
                onClick={() => onNotify('แก้ไขข้อความสถานะได้ในหน้าตั้งค่า')}
                className="mt-1 text-xs text-slate-400 hover:text-slate-600 truncate block"
              >
                {profileStatus}
              </button>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onCreateThread}
                aria-label="เพิ่มเรื่องราว"
                className="w-10 h-10 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200"
              >
                <Plus className="w-5 h-5" />
              </button>
              <Link
                href={`/settings${querySuffix}`}
                className="w-14 h-14 rounded-full bg-slate-900 text-white font-semibold flex items-center justify-center overflow-hidden ring-1 ring-slate-200"
              >
                {avatarSrc && !avatarBroken ? (
                  <img
                    src={avatarSrc}
                    alt={profileName}
                    onError={() => setAvatarBroken(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{avatarFallback}</span>
                )}
              </Link>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหา"
              className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-slate-100 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">รายชื่อเพื่อน</span>
              <button
                type="button"
                onClick={() => openDirectory('friends')}
                className="text-slate-400 hover:text-slate-700"
              >
                ดูทั้งหมด
              </button>
            </div>

            <button
              type="button"
              onClick={() => openDirectory('friends')}
              className="w-full flex items-center justify-between py-1.5 hover:bg-slate-50 rounded-xl text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-xs flex items-center justify-center shrink-0">
                  เพ
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">เพื่อน</div>
                  <div className="text-xs text-slate-400 truncate">
                    {directThreads.map((t) => t.name).join(', ')}
                  </div>
                </div>
              </div>
              <span className="text-xs text-slate-400 flex items-center gap-0.5 shrink-0">
                {directThreads.length} <ChevronRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => openDirectory('groups')}
              className="w-full flex items-center justify-between py-1.5 hover:bg-slate-50 rounded-xl text-left"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-700 font-semibold text-xs flex items-center justify-center shrink-0">
                  กล
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900">กลุ่ม</div>
                  <div className="text-xs text-slate-400 truncate">
                    {groupThreads.length > 0
                      ? groupThreads.map((t) => t.name).join(', ')
                      : 'ห้องสนทนากลุ่ม'}
                  </div>
                </div>
              </div>
              <span className="text-xs text-slate-400 flex items-center gap-0.5 shrink-0">
                {groupThreads.length} <ChevronRight className="w-4 h-4" />
              </span>
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">บริการ</span>
              <Link href={`/settings${querySuffix}`} className="text-slate-400 hover:text-slate-700">
                ดูทั้งหมด
              </Link>
            </div>

            <div className="grid grid-cols-6 gap-1 text-center text-[10px] text-slate-600">
              <button
                type="button"
                onClick={() => onNotify('LINE Premium')}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full border border-slate-200 flex items-center justify-center text-[9px] font-bold text-slate-800">
                  PRE
                </span>
                <span className="leading-tight">LINE Premium</span>
              </button>
              <button
                type="button"
                onClick={() => onNotify('สติกเกอร์')}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                  <Smile className="w-4 h-4 text-slate-700" />
                </span>
                <span className="leading-tight">สติกเกอร์</span>
              </button>
              <button
                type="button"
                onClick={() => onNotify('LINE SHOPPING')}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 text-slate-700" />
                </span>
                <span className="leading-tight">LINE SHOPPING</span>
              </button>
              <Link
                href={`/settings${querySuffix}`}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                  <Music className="w-4 h-4 text-slate-700" />
                </span>
                <span className="leading-tight">ร้านเมโลดี้</span>
              </Link>
              <button
                type="button"
                onClick={() => onNotify('LINE GIFT')}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full bg-rose-50 flex items-center justify-center">
                  <Gift className="w-4 h-4 text-rose-500" />
                </span>
                <span className="leading-tight">LINE GIFT</span>
              </button>
              <button
                type="button"
                onClick={() => onNotify('บัญชีทางการ')}
                className="flex flex-col items-center gap-1 py-1 rounded-lg hover:bg-slate-50"
              >
                <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-slate-700" />
                </span>
                <span className="leading-tight">บัญชีทางการ</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-b from-sky-100 to-indigo-100 p-4 text-center space-y-3">
            <div className="text-xs font-semibold text-slate-700">แคมเปญและบัญชีทางการ</div>
            <button
              type="button"
              onClick={() => onNotify('เพิ่มบัญชีทางการเรียบร้อย')}
              className="w-full py-2.5 rounded-xl bg-[#06C755] text-white text-xs font-semibold"
            >
              เพิ่มบัญชีทางการเป็นเพื่อน
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (tab === 'chats') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        <div className="sticky top-0 z-10 h-12 px-4 bg-white flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeTab('chats')}
              className="text-lg font-bold text-slate-900 flex items-center gap-1"
            >
              แชท <ChevronDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                openDirectory('friends')
                onChangeTab('home')
              }}
              className="text-lg font-medium text-slate-400 hover:text-slate-700"
            >
              เพื่อน
            </button>
          </div>

          <div className="flex items-center gap-3 text-slate-800">
            <button
              type="button"
              onClick={onCreateThread}
              aria-label="สร้างห้องแชท"
              className="p-1.5 rounded-full hover:bg-slate-100"
            >
              <MessageSquarePlus className="w-5 h-5" />
            </button>
            <Link
              href={`/settings${querySuffix}`}
              aria-label="ตั้งค่า"
              className="p-1.5 rounded-full hover:bg-slate-100"
            >
              <Settings className="w-5 h-5" />
            </Link>
          </div>
        </div>

        <div className="p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหา"
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-100 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs flex items-center justify-between">
            <span className="font-semibold">AD • ประกาศองค์กร / LAN</span>
            <span className="text-[10px] opacity-75">สปอนเซอร์</span>
          </div>

          <div className="divide-y divide-slate-100">
            {threads.map((t) => {
              const active = t.id === activeThreadId
              const subtitle = (t.lastMessage || '').trim() || 'ยังไม่มีข้อความ'
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectThread(t.id)}
                  className={`w-full py-2.5 px-2 flex items-center justify-between gap-2.5 text-left rounded-xl ${
                    active ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ThreadAvatar
                      name={t.name}
                      avatarText={t.avatarText}
                      avatarBg={t.avatarBg}
                      avatarUrl={t.avatarUrl}
                    />
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-slate-900 truncate">
                        {t.name}
                      </div>
                      <div className="text-[13px] text-slate-500 truncate">{subtitle}</div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {t.lastTime && (
                      <span className="text-[11px] text-slate-400">{t.lastTime}</span>
                    )}
                    {t.unread > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-[#06C755] text-white text-[10px] font-bold flex items-center justify-center">
                        {t.unread}
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  if (tab === 'openchat') {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto bg-white">
        <div className="sticky top-0 z-10 h-12 px-4 bg-white flex items-center justify-between border-b border-slate-100">
          <div className="text-lg font-bold text-slate-900">โอเพนแชท</div>
          <div className="flex items-center gap-3 text-slate-800">
            <button
              type="button"
              onClick={() => onNotify('ค้นหาโอเพนแชท')}
              aria-label="ค้นหา"
              className="p-1.5 rounded-full hover:bg-slate-100"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onCreateThread}
              aria-label="สร้างโอเพนแชท"
              className="p-1.5 rounded-full hover:bg-slate-100"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-3 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ค้นหา"
              className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-100 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center space-y-2.5">
            <div className="text-sm font-semibold text-slate-800">ยังไม่มีโอเพนแชท</div>
            <div className="text-xs text-slate-400">เริ่มสร้างห้องโอเพนแชทแรกของคุณได้เลย</div>
            <button
              type="button"
              onClick={onCreateThread}
              className="px-4 py-2 rounded-xl bg-[#06C755] text-white text-xs font-semibold hover:opacity-95"
            >
              สร้างโอเพนแชท
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-white">
      <div className="sticky top-0 z-10 bg-white border-b border-slate-100">
        <div className="h-12 px-4 flex items-center justify-between">
          <div className="text-lg font-extrabold tracking-tight text-slate-900">TODAY</div>
          <div className="flex items-center gap-2 text-slate-800">
            {canPostToday ? (
              <button
                type="button"
                onClick={() => setShowComposer((v) => !v)}
                className="px-2.5 py-1 rounded-full bg-[#06C755] text-white text-xs font-semibold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>โพสต์</span>
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 text-[11px] font-medium flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>เฉพาะผู้ได้รับอนุญาต</span>
              </span>
            )}
          </div>
        </div>

        <div className="px-4 pb-2 flex items-center gap-4 overflow-x-auto text-sm">
          {TODAY_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => onChangeTodayCategory(cat)}
              className={`shrink-0 pb-1 border-b-2 ${
                todayCategory === cat
                  ? 'border-slate-900 font-bold text-slate-900'
                  : 'border-transparent text-slate-500'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="ค้นหาประกาศ"
            className="w-full pl-10 pr-3 py-2 rounded-xl bg-slate-100 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {canPostToday && showComposer && (
          <form
            onSubmit={handleSubmitPost}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-3 space-y-2"
          >
            <div className="text-xs font-bold text-slate-900">สร้างประกาศใหม่</div>
            <input
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="หัวข้อประกาศ"
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none"
            />
            <textarea
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              placeholder="รายละเอียดประกาศ..."
              rows={3}
              className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowComposer(false)}
                className="px-3 py-1.5 rounded-xl text-xs text-slate-600 hover:bg-slate-200/60"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-[#06C755] text-white text-xs font-semibold"
              >
                เผยแพร่
              </button>
            </div>
          </form>
        )}

        {visibleTodayPosts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 p-6 text-center space-y-1.5">
            <div className="text-sm font-semibold text-slate-800">ยังไม่มีประกาศบน TODAY</div>
            <div className="text-xs text-slate-400">
              {canPostToday
                ? 'กดปุ่ม “โพสต์” ด้านบนเพื่อเผยแพร่ประกาศแรก'
                : 'เฉพาะผู้ที่ได้รับอนุญาตเท่านั้นที่สามารถโพสต์ประกาศได้'}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {visibleTodayPosts.map((post) => (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200 bg-white p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                    {post.category}
                  </span>
                  <span>{post.createdAt}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{post.title}</h3>
                <p className="text-xs text-slate-600 whitespace-pre-line">{post.body}</p>
                <div className="text-[11px] text-slate-400">โดย {post.author}</div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}