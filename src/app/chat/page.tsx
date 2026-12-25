'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  ChatSidebar,
  type ChatCallLogItem,
  type ChatThreadItem,
  type SidebarTabKey,
} from './ChatSidebar'
import type { TodayAnnouncementItem } from '@/components/LineTabViews'
import { ChatRoomPane, type ChatMessageItem } from './ChatRoomPane'
import { ChatCallDock } from '@/components/ChatCallDock'
import { triggerCall } from '@/lib/triggerCall'

const INITIAL_THREADS: ChatThreadItem[] = [
  {
    id: 'c1e065d2-0a2b-4535-ae91-d5565fdd13c7',
    name: 'Admin',
    role: 'DIRECT',
    avatarText: 'A',
    avatarBg: 'bg-slate-700',
    unread: 1,
    lastMessage: '0000000000',
    lastTime: 'วันนี้',
    online: true,
    pinned: true,
  },
]

const INITIAL_CALL_LOGS: ChatCallLogItem[] = []

function formatTime(isoOrDate?: string | Date) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date()
  if (Number.isNaN(d.getTime())) return '00:00'
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
}

export default function ChatPage() {
  const supabase = useMemo(() => createClient(), [])

  const [tab, setTab] = useState<SidebarTabKey>('home')
  const [todayCategory, setTodayCategory] = useState('TOP')
  const [todayPosts, setTodayPosts] = useState<TodayAnnouncementItem[]>([])
  const [canPostToday, setCanPostToday] = useState(false)
  const [threadId, setThreadId] = useState<string | null>(INITIAL_THREADS[0].id)
  const [userId, setUserId] = useState<string | null>(null)
  const [profileName, setProfileName] = useState('Td01')
  const [profileRole, setProfileRole] = useState<string | null>(null)
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null)

  const isAdmin = useMemo(() => {
    const normalized = (profileRole || '').trim().toLowerCase()
    return normalized === 'admin' || normalized === 'super_admin' || normalized === 'owner'
  }, [profileRole])

  const [threads, setThreads] = useState<ChatThreadItem[]>(INITIAL_THREADS)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileView, setMobileView] = useState<'list' | 'room'>('list')

  const [messagesByThread, setMessagesByThread] = useState<Record<string, ChatMessageItem[]>>({
    [INITIAL_THREADS[0].id]: [
      {
        id: 'm-init-1',
        thread_id: INITIAL_THREADS[0].id,
        sender_id: 'me',
        sender_name: 'ฉัน',
        content: '้สส่',
        kind: 'text',
        created_at: new Date().toISOString(),
        isMe: true,
      },
    ],
  })

  const [callLogs, setCallLogs] = useState<ChatCallLogItem[]>(INITIAL_CALL_LOGS)
  const [toast, setToast] = useState<string | null>(null)

  const loadThreadsFromDb = useCallback(
    async (uid: string) => {
      const { data: memberships, error: memErr } = await supabase
        .from('conversation_members')
        .select('conversation_id, user_id')
        .eq('user_id', uid)

      if (memErr || !memberships?.length) return

      const convIds = Array.from(
        new Set(memberships.map((m) => (m as { conversation_id: string }).conversation_id))
      )

      const [{ data: convs }, { data: allMembers }] = await Promise.all([
        supabase
          .from('conversations')
          .select('id, name, type, is_group, created_at')
          .in('id', convIds)
          .order('created_at', { ascending: false }),
        supabase
          .from('conversation_members')
          .select('conversation_id, user_id')
          .in('conversation_id', convIds),
      ])

      if (!convs?.length) return

      const peerIds = Array.from(
        new Set(
          (allMembers ?? [])
            .map((m) => (m as { user_id: string }).user_id)
            .filter((id) => id && id !== uid)
        )
      )

      const profileMap = new Map<string, { name: string; avatar: string | null }>()
      if (peerIds.length) {
        const { data: profs } = await supabase
          .from('profiles')
          .select('id, display_name, avatar_url')
          .in('id', peerIds)

        for (const p of profs ?? []) {
          const row = p as {
            id: string
            display_name?: string | null
            avatar_url?: string | null
          }
          const label = row.display_name?.trim() || 'ผู้ใช้'
          profileMap.set(row.id, { name: label, avatar: row.avatar_url ?? null })
        }
      }

      const membersByConv = new Map<string, string[]>()
      for (const m of allMembers ?? []) {
        const row = m as { conversation_id: string; user_id: string }
        const list = membersByConv.get(row.conversation_id) ?? []
        list.push(row.user_id)
        membersByConv.set(row.conversation_id, list)
      }

      const mapped: ChatThreadItem[] = convs.map((c) => {
        const row = c as {
          id: string
          name?: string | null
          type?: string | null
          is_group?: boolean | null
        }
        const isGroup = Boolean(row.is_group) || row.type === 'GROUP'
        const peerId = !isGroup
          ? (membersByConv.get(row.id) ?? []).find((id) => id !== uid) ?? null
          : null
        const peerProf = peerId ? profileMap.get(peerId) : null

        const displayName = isGroup
          ? row.name?.trim() || 'แชทกลุ่ม'
          : peerProf?.name || row.name?.trim() || 'แชทส่วนตัว'

        return {
          id: row.id,
          name: displayName,
          role: isGroup ? 'GROUP' : 'DIRECT',
          avatarText: displayName.slice(0, 1).toUpperCase() || 'C',
          avatarBg: isGroup ? 'bg-emerald-700' : 'bg-slate-700',
          unread: 0,
          lastMessage: isGroup ? 'ห้องกลุ่ม' : 'แชทส่วนตัว',
          lastTime: 'วันนี้',
          online: true,
        }
      })

      setThreads(mapped)
    },
    [supabase]
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    let active = true

    const sp = new URLSearchParams(window.location.search)
    const rawTab = sp.get('tab')
    const rawThread = sp.get('thread')
    const peerName = sp.get('peer') || 'Admin'

    const localAvatar =
      localStorage.getItem('org_profile_avatar_v1') ||
      localStorage.getItem('org_avatar_url') ||
      localStorage.getItem('profile_avatar_url')

    const syncSessionAndProfile = async () => {
      const { data } = await supabase.auth.getUser()
      if (!active) return

      const u = data.user
      const uid = u?.id ?? 'guest-user'
      setUserId(uid)

      if (u?.id) {
        void loadThreadsFromDb(u.id)
      }

      let dbName: string | null = null
      let dbAvatar: string | null = null
      let dbRole: string | null = null

      if (u?.id) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('display_name, avatar_url, role')
          .eq('id', u.id)
          .maybeSingle()

        if (prof) {
          const row = prof as {
            display_name?: string | null
            avatar_url?: string | null
            role?: string | null
          }
          dbName = row.display_name || null
          dbAvatar = row.avatar_url || null
          dbRole = row.role || null
        }
      }

      const metaName =
        (u?.user_metadata?.full_name as string | undefined) ||
        (u?.user_metadata?.name as string | undefined) ||
        null
      const metaAvatar = (u?.user_metadata?.avatar_url as string | undefined) || null
      const metaRole =
        (u?.app_metadata?.role as string | undefined) ||
        (u?.user_metadata?.role as string | undefined) ||
        null

      const resolvedRole = dbRole || metaRole || null
      const resolvedName = dbName || metaName || u?.email?.split('@')[0] || 'Td01'
      const resolvedAvatar = dbAvatar || metaAvatar || localAvatar || null

      if (!active) return
      setProfileRole(resolvedRole)
      setProfileName(resolvedName)
      setProfileAvatarUrl(resolvedAvatar)

      const normalizedRole = (resolvedRole || '').toLowerCase()
      setCanPostToday(
        Boolean(u?.user_metadata?.can_post_today) ||
          normalizedRole === 'admin' ||
          normalizedRole === 'moderator'
      )
    }

    queueMicrotask(() => {
      if (!active) return
      if (
        rawTab === 'home' ||
        rawTab === 'chats' ||
        rawTab === 'openchat' ||
        rawTab === 'today'
      ) {
        setTab(rawTab)
      }

      if (rawThread) {
        setThreadId(rawThread)
        setThreads((prev) =>
          prev.some((t) => t.id === rawThread)
            ? prev
            : [
                {
                  id: rawThread,
                  name: peerName,
                  role: 'DIRECT',
                  avatarText: peerName.slice(0, 1).toUpperCase(),
                  avatarBg: 'bg-slate-700',
                  unread: 0,
                  lastMessage: '0000000000',
                  lastTime: 'วันนี้',
                  online: true,
                },
                ...prev,
              ]
        )
      }

      if (localAvatar) {
        setProfileAvatarUrl(localAvatar)
      }
    })

    void syncSessionAndProfile()

    const onStorage = (e: StorageEvent) => {
      if (
        e.key === 'org_profile_avatar_v1' ||
        e.key === 'org_avatar_url' ||
        e.key === 'profile_avatar_url'
      ) {
        setProfileAvatarUrl(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      active = false
      window.removeEventListener('storage', onStorage)
    }
  }, [supabase, loadThreadsFromDb])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('tab', tab)
    if (threadId) url.searchParams.set('thread', threadId)
    window.history.replaceState({}, '', url.toString())
  }, [tab, threadId])

  useEffect(() => {
    if (!threadId) return
    const currentThreadId = threadId
    const channel = supabase
      .channel(`messages:${currentThreadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `thread_id=eq.${currentThreadId}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string
            sender_id?: string
            sender_name?: string
            content?: string
            created_at?: string
          }
          if (!row?.id || !row.content) return
          const msgId = row.id
          const msgContent = row.content
          const isMe = Boolean(userId && row.sender_id === userId)

          setMessagesByThread((prev) => {
            const list: ChatMessageItem[] = prev[currentThreadId] ?? []
            if (list.some((m) => m.id === msgId)) return prev
            return {
              ...prev,
              [currentThreadId]: [
                ...list,
                {
                  id: msgId,
                  thread_id: currentThreadId,
                  sender_id: row.sender_id || 'peer',
                  sender_name: row.sender_name || 'Admin',
                  content: msgContent,
                  kind: 'text',
                  created_at: row.created_at || new Date().toISOString(),
                  isMe,
                },
              ],
            }
          })
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [supabase, threadId, userId])

  const activeThread = useMemo(
    () => threads.find((t) => t.id === threadId) ?? (threadId ? null : threads[0] ?? null),
    [threads, threadId]
  )

  const filteredThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return threads
    return threads.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q) ||
        t.role.toLowerCase().includes(q)
    )
  }, [threads, searchQuery])

  const querySuffix = useMemo(() => {
    const qs = new URLSearchParams()
    qs.set('tab', tab)
    if (activeThread?.id) qs.set('thread', activeThread.id)
    return `?${qs.toString()}`
  }, [tab, activeThread?.id])

  const handleSendMessage = useCallback(
    async (content: string, kind: ChatMessageItem['kind'] = 'text') => {
      if (!activeThread) return
      const trimmed = content.trim()
      if (!trimmed) return

      const nowIso = new Date().toISOString()
      const localMsg: ChatMessageItem = {
        id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        thread_id: activeThread.id,
        sender_id: userId || 'guest-user',
        sender_name: 'ฉัน',
        content: trimmed,
        kind,
        created_at: nowIso,
        isMe: true,
      }

      setMessagesByThread((prev) => ({
        ...prev,
        [activeThread.id]: [...(prev[activeThread.id] ?? []), localMsg],
      }))

      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                lastMessage: kind === 'sticker' ? `สติกเกอร์ ${trimmed}` : trimmed,
                lastTime: formatTime(nowIso),
                unread: 0,
              }
            : t
        )
      )

      try {
        await supabase.from('messages').insert({
          thread_id: activeThread.id,
          sender_id: userId || 'guest-user',
          sender_name: 'ฉัน',
          content: trimmed,
        })
      } catch {
        // fallback local-only
      }
    },
    [activeThread, supabase, userId]
  )

  const handleStartCall = useCallback(
    (mode: 'audio' | 'video', peerNameOverride?: string) => {
      const targetName = peerNameOverride || activeThread?.name || 'Admin'
      setCallLogs((prev) => [
        {
          id: `cl-${Date.now()}`,
          peerName: targetName,
          mode,
          direction: 'outgoing',
          duration: 'กำลังเชื่อมต่อ',
          time: `วันนี้ ${formatTime()}`,
        },
        ...prev,
      ])
      triggerCall(mode)
    },
    [activeThread?.name]
  )

  const handleSelectThread = (id: string) => {
    setThreadId(id)
    setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)))
    setTab('chats')
    setMobileView('room')
    if (userId && userId !== 'guest-user') {
      void loadThreadsFromDb(userId)
    }
  }

  const handleCreateThread = () => {
    const newId = `room-${Date.now().toString().slice(-4)}`
    const item: ChatThreadItem = {
      id: newId,
      name: `กลุ่ม ${newId.slice(-2)}`,
      role: 'GROUP',
      avatarText: 'ก',
      avatarBg: 'bg-emerald-700',
      unread: 0,
      lastMessage: 'สร้างกลุ่มเรียบร้อย',
      lastTime: 'วันนี้',
      online: true,
    }
    setThreads((prev) => [item, ...prev])
    handleSelectThread(newId)
  }

  const handleClearRoom = () => {
    if (!activeThread) return
    setMessagesByThread((prev) => ({ ...prev, [activeThread.id]: [] }))
    setToast('ล้างประวัติข้อความในห้องนี้แล้ว')
  }

  return (
    <div className="h-dvh w-full max-w-full overflow-x-hidden overflow-y-hidden bg-slate-900/15 text-slate-900 flex">
      {toast && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-full bg-slate-900/90 text-white text-xs flex items-center gap-3 shadow">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-emerald-400 font-semibold">
            ปิด
          </button>
        </div>
      )}

      <div
        className={`${
          mobileView === 'room' ? 'hidden md:flex' : 'flex'
        } w-full md:w-[280px] lg:w-[320px] xl:w-[360px] shrink-0 h-full bg-white border-r border-slate-200 flex-col min-h-0 overflow-hidden`}
      >
        <ChatSidebar
          tab={tab}
          threads={filteredThreads}
          activeThreadId={activeThread?.id ?? null}
          searchQuery={searchQuery}
          callLogs={callLogs}
          hiddenOnMobileRoom={false}
          querySuffix={querySuffix}
          profileName={profileName}
          profileRole={profileRole}
          isAdmin={isAdmin}
          profileAvatarUrl={profileAvatarUrl}
          todayCategory={todayCategory}
          canPostToday={canPostToday}
          todayPosts={todayPosts}
          onCreateTodayPost={({ category, title, body }) => {
            setTodayPosts((prev) => [
              {
                id: `today-${Date.now()}`,
                category,
                title,
                body,
                author: profileName || 'Admin',
                createdAt: 'วันนี้',
              },
              ...prev,
            ])
          }}
          onChangeTab={(nextTab) => {
            setTab(nextTab)
            setMobileView('list')
          }}
          onChangeTodayCategory={setTodayCategory}
          onSearchChange={setSearchQuery}
          onSelectThread={handleSelectThread}
          onCreateThread={handleCreateThread}
          onStartCall={handleStartCall}
          onNotify={(msg) => setToast(msg)}
        />
      </div>

      <div
        className={`${
          mobileView === 'list' ? 'hidden md:flex' : 'flex'
        } flex-1 h-full min-w-0 flex-col min-h-0 bg-slate-50`}
      >
        <ChatRoomPane
          thread={activeThread}
          messages={activeThread ? messagesByThread[activeThread.id] ?? [] : []}
          querySuffix={querySuffix}
          onBackToList={() => setMobileView('list')}
          onSendMessage={(content, kind) => void handleSendMessage(content, kind)}
          onStartCall={(mode) => handleStartCall(mode)}
          onClearRoom={handleClearRoom}
          onNotify={(msg) => setToast(msg)}
        />
      </div>

      <ChatCallDock
        threadId={activeThread?.id ?? null}
        userId={userId}
        peerName={activeThread?.name ?? 'Admin'}
      />
    </div>
  )
}