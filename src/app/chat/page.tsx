'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
import {
  insertCallLogMessage,
  parseCallLogRow,
  type CallLogPayload,
  type CallMode,
  updateCallLogMessage,
} from './callLog'

const INITIAL_THREADS: ChatThreadItem[] = [
  {
    id: 'c1e065d2-0a2b-4535-ae91-d5565fdd13c7',
    name: 'Admin',
    role: 'DIRECT',
    avatarText: 'A',
    avatarBg: 'bg-slate-700',
    unread: 0,
    lastMessage: 'ยังไม่มีข้อความ',
    lastTime: '',
    online: true,
    pinned: true,
  },
]

const INITIAL_CALL_LOGS: ChatCallLogItem[] = []

function formatTime(isoOrDate?: string | Date) {
  const d = isoOrDate ? new Date(isoOrDate) : new Date()
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
}

function get24hCutoffIso() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
}

function mapKindToDbType(kind: ChatMessageItem['kind']): string {
  const value = String(kind).toLowerCase()
  if (value === 'image') return 'IMAGE'
  if (value === 'file') return 'FILE'
  if (value === 'call_log') return 'CALL_LOG'
  return 'TEXT'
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

  const activeThreadIdRef = useRef<string | null>(threadId)
 type ReadMap = Map<string, string>
  const initialReadMap: ReadMap = new Map()
  const lastReadMapRef = useRef(initialReadMap)
  const activeCallLogRef = useRef<{
    messageId: string
    payload: CallLogPayload
    conversationId: string
  } | null>(null)

  useEffect(() => {
    activeThreadIdRef.current = threadId
  }, [threadId])

  const isAdmin = useMemo(() => {
    const normalized = (profileRole || '').trim().toLowerCase()
    return normalized === 'admin' || normalized === 'super_admin' || normalized === 'owner'
  }, [profileRole])

  const [threads, setThreads] = useState<ChatThreadItem[]>(INITIAL_THREADS)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileView, setMobileView] = useState<'list' | 'room'>('list')

  const [messagesByThread, setMessagesByThread] = useState<Record<string, ChatMessageItem[]>>({})
  const [callLogs, setCallLogs] = useState<ChatCallLogItem[]>(INITIAL_CALL_LOGS)
  const [toast, setToast] = useState<string | null>(null)

  const markConversationRead = useCallback(
    async (uid: string, convId: string, latestMessageAt?: string) => {
      const candidateTs = latestMessageAt ? new Date(latestMessageAt).getTime() : 0
      const nextReadIso = new Date(Math.max(Date.now(), candidateTs)).toISOString()
      lastReadMapRef.current.set(convId, nextReadIso)

      setThreads((prev) => prev.map((t) => (t.id === convId ? { ...t, unread: 0 } : t)))

      const { error } = await supabase
        .from('conversation_members')
        .update({ last_read_at: nextReadIso })
        .eq('conversation_id', convId)
        .eq('user_id', uid)

      if (error) {
        console.error('update last_read_at failed:', error.message)
      }
    },
    [supabase]
  )

  const loadThreadsFromDb = useCallback(
    async (uid: string) => {
      const { data: memberships, error: memErr } = await supabase
        .from('conversation_members')
        .select('conversation_id, user_id, last_read_at')
        .eq('user_id', uid)

      if (memErr || !memberships?.length) return

      const lastReadByConv = new Map<string, string>()
      for (const m of memberships) {
        const row = m as { conversation_id: string; last_read_at?: string | null }
        const readAt = row.last_read_at || '1970-01-01T00:00:00.000Z'
        const prev = lastReadByConv.get(row.conversation_id)
        if (!prev || new Date(readAt).getTime() > new Date(prev).getTime()) {
          lastReadByConv.set(row.conversation_id, readAt)
        }
      }
      lastReadMapRef.current = lastReadByConv
      const convIds = Array.from(lastReadByConv.keys())
      const cutoffIso = get24hCutoffIso()

      const [{ data: convs }, { data: allMembers }, { data: recentMsgs }] = await Promise.all([
        supabase
          .from('conversations')
          .select('id, name, type, is_group, avatar_url, created_at')
          .in('id', convIds)
          .order('created_at', { ascending: false }),
        supabase
          .from('conversation_members')
          .select('conversation_id, user_id')
          .in('conversation_id', convIds),
        supabase
          .from('messages')
          .select('conversation_id, sender_id, type, content, created_at')
          .in('conversation_id', convIds)
          .gte('created_at', cutoffIso)
          .order('created_at', { ascending: false })
          .limit(500),
      ])

      if (!convs?.length) return

      const senderIdsFromMsgs = (recentMsgs ?? [])
        .map((m) => (m as { sender_id?: string | null }).sender_id)
        .filter((id): id is string => Boolean(id))

      const peerIds = Array.from(
        new Set([
          ...(allMembers ?? [])
            .map((m) => (m as { user_id: string }).user_id)
            .filter((id) => id && id !== uid),
          ...senderIdsFromMsgs,
        ])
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
          profileMap.set(row.id, {
            name: row.display_name?.trim() || 'ผู้ใช้',
            avatar: row.avatar_url ?? null,
          })
        }
      }

      const membersByConv = new Map<string, string[]>()
      for (const m of allMembers ?? []) {
        const row = m as { conversation_id: string; user_id: string }
        const list = membersByConv.get(row.conversation_id) ?? []
        list.push(row.user_id)
        membersByConv.set(row.conversation_id, list)
      }

      const latestMsgByConv = new Map<
        string,
        { senderId?: string | null; content: string; createdAt?: string }
      >()
      const unreadCountByConv = new Map<string, number>()

      for (const msg of recentMsgs ?? []) {
        const row = msg as {
          conversation_id: string
          sender_id?: string | null
          content?: string | null
          created_at?: string
        }
        if (!row.conversation_id) continue

        if (!latestMsgByConv.has(row.conversation_id)) {
          latestMsgByConv.set(row.conversation_id, {
            senderId: row.sender_id,
            content: (row.content || '').trim(),
            createdAt: row.created_at,
          })
        }

        const isCurrentOpenRoom = activeThreadIdRef.current === row.conversation_id
        if (isCurrentOpenRoom) continue
        if (!row.sender_id || row.sender_id === uid) continue

        const lastReadIso = lastReadByConv.get(row.conversation_id) || '1970-01-01T00:00:00.000Z'
        if (row.created_at && new Date(row.created_at).getTime() > new Date(lastReadIso).getTime()) {
          unreadCountByConv.set(
            row.conversation_id,
            (unreadCountByConv.get(row.conversation_id) ?? 0) + 1
          )
        }
      }

      const mapped: ChatThreadItem[] = convs.map((c) => {
        const row = c as {
          id: string
          name?: string | null
          type?: string | null
          is_group?: boolean | null
          avatar_url?: string | null
        }
        const isGroup = Boolean(row.is_group) || row.type === 'GROUP'
        const memberIds = membersByConv.get(row.id) ?? []
        const peerId = !isGroup ? memberIds.find((id) => id !== uid) ?? null : null
        const peerProf = peerId ? profileMap.get(peerId) : null

        const displayName = isGroup
          ? row.name?.trim() || 'กลุ่มไม่มีชื่อ'
          : peerProf?.name || row.name?.trim() || 'ผู้ใช้'

        const avatarUrl = isGroup
          ? row.avatar_url ?? null
          : peerProf?.avatar ?? row.avatar_url ?? null

        const latest = latestMsgByConv.get(row.id)
        const senderLabel =
          latest?.senderId === uid
            ? 'คุณ'
            : (latest?.senderId ? profileMap.get(latest.senderId)?.name : null) || 'สมาชิก'

        const lastMessage = latest?.content
          ? isGroup
            ? `${senderLabel}: ${latest.content}`
            : latest.content
          : ''

        return {
          id: row.id,
          name: displayName,
          role: isGroup ? 'GROUP' : 'DIRECT',
          avatarText: displayName.slice(0, 1).toUpperCase() || 'C',
          avatarBg: isGroup ? 'bg-emerald-700' : 'bg-slate-700',
          avatarUrl,
          isGroup,
          unread:
            activeThreadIdRef.current === row.id ? 0 : (unreadCountByConv.get(row.id) ?? 0),
          lastMessage,
          lastTime: latest?.createdAt ? formatTime(latest.createdAt) : '',
          online: true,
        } as ChatThreadItem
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
      const uid = u?.id ?? null
      setUserId(uid)

      if (uid) {
        void loadThreadsFromDb(uid)
      }

      let dbName: string | null = null
      let dbAvatar: string | null = null
      let dbRole: string | null = null

      if (uid) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('display_name, avatar_url, role')
          .eq('id', uid)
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

      const resolvedRole = dbRole || (u?.app_metadata?.role as string | undefined) || null
      const resolvedName =
        dbName ||
        (u?.user_metadata?.full_name as string | undefined) ||
        u?.email?.split('@')[0] ||
        'Td01'
      const resolvedAvatar = dbAvatar || localAvatar || null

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
      if (rawTab === 'home' || rawTab === 'chats' || rawTab === 'openchat' || rawTab === 'today') {
        setTab(rawTab)
      }

      if (rawThread) {
        setThreadId(rawThread)
        activeThreadIdRef.current = rawThread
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
                  lastMessage: '',
                  lastTime: '',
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
    return () => {
      active = false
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
    if (!userId) return

    const channel = supabase
      .channel(`messages:inbox:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        (payload) => {
          const row = payload.new as {
            id?: string
            conversation_id?: string
            sender_id?: string
            type?: string
            content?: string
            created_at?: string
          }
          if (!row?.id || !row.conversation_id || !row.content) return

          const convId = row.conversation_id
          const isMe = row.sender_id === userId
          const isCurrentOpenRoom = activeThreadIdRef.current === convId
         if (row.type === 'CALL_LOG') {
      const parsed = parseCallLogRow({
        id: row.id!,
        conversation_id: convId,
        sender_id: row.sender_id || 'peer',
        content: row.content || '',
        created_at: row.created_at || new Date().toISOString(),
      })

      const logItem: ChatCallLogItem = {
        id: parsed.id,
        peerName: parsed.peerName,
        mode: parsed.mode,
        direction: isMe ? 'outgoing' : 'incoming',
        duration:
          parsed.status === 'calling'
            ? 'กำลังเชื่อมต่อ'
            : `${Math.floor(parsed.durationSec / 60)}:${String(parsed.durationSec % 60).padStart(2, '0')}`,
        time: formatTime(parsed.createdAt),
      }

      setCallLogs((prev) => {
        if (prev.some((c) => c.id === logItem.id)) return prev
        return [logItem, ...prev]
      })
      return
    }

          if (isCurrentOpenRoom) {
            setMessagesByThread((prev) => {
              const list = prev[convId] ?? []
              if (list.some((m) => m.id === row.id)) return prev
              return {
                ...prev,
                [convId]: [
                  ...list,
                  {
                    id: row.id!,
                    thread_id: convId,
                    sender_id: row.sender_id || 'peer',
                    sender_name: isMe ? profileName || 'คุณ' : 'สมาชิก',
                    content: row.content!,
                    kind: (row.type as ChatMessageItem['kind']) || 'text',
                    created_at: row.created_at || new Date().toISOString(),
                    isMe,
                  },
                ],
              }
            })

            if (!isMe) {
              void markConversationRead(userId, convId, row.created_at)
            }
          }

          setThreads((prev) => {
            const exists = prev.some((t) => t.id === convId)
            if (!exists) return prev

            return prev.map((t) => {
              if (t.id !== convId) return t
              const isGroup = t.role === 'GROUP'
              const senderLabel = isMe ? 'คุณ' : 'สมาชิก'
              const shouldIncrement = !isCurrentOpenRoom && !isMe
              return {
                ...t,
                lastMessage: isGroup ? `${senderLabel}: ${row.content}` : row.content!,
                lastTime: formatTime(row.created_at),
                unread: isCurrentOpenRoom
                  ? 0
                  : shouldIncrement
                    ? (t.unread ?? 0) + 1
                    : (t.unread ?? 0),
              }
            })
          })
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [supabase, userId, profileName, markConversationRead])

  useEffect(() => {
    if (!threadId || threadId.startsWith('room-')) return
    let active = true
    const currentThreadId = threadId

    const loadRoomMessages = async () => {
      const cutoffIso = get24hCutoffIso()
      const { data, error } = await supabase
        .from('messages')
        .select('id, conversation_id, sender_id, type, content, created_at')
        .eq('conversation_id', currentThreadId)
        .gte('created_at', cutoffIso)
        .order('created_at', { ascending: true })
        .limit(100)

      if (error || !active) return
      const rows = data ?? []
      if (rows.length === 0) return
     const callRows = rows.filter(
        (row) => (row as { type?: string | null }).type === 'CALL_LOG'
      )
      const chatRows = rows.filter(
        (row) => (row as { type?: string | null }).type !== 'CALL_LOG'
      )

      if (callRows.length > 0) {
        const peerFallback =
          threads.find((t) => t.id === currentThreadId)?.name || 'คู่สนทนา'
        const mappedCalls: ChatCallLogItem[] = callRows.map((row) => {
          const r = row as {
            id: string
            conversation_id: string
            sender_id?: string | null
            content?: string | null
            created_at?: string
          }
          const parsed = parseCallLogRow(
            {
              id: r.id,
              conversation_id: r.conversation_id,
              sender_id: r.sender_id || 'peer',
              content: r.content || '',
              created_at: r.created_at || new Date().toISOString(),
            },
            peerFallback
          )
          const isMe = Boolean(userId && r.sender_id === userId)
          return {
            id: parsed.id,
            peerName: parsed.peerName,
            mode: parsed.mode,
            direction: isMe ? 'outgoing' : 'incoming',
            duration:
              parsed.status === 'calling'
                ? 'กำลังเชื่อมต่อ'
                : `${Math.floor(parsed.durationSec / 60)}:${String(parsed.durationSec % 60).padStart(2, '0')}`,
            time: formatTime(parsed.createdAt),
          }
        })

        setCallLogs((prev) => {
          const map = new Map<string, ChatCallLogItem>()
          for (const item of [...mappedCalls, ...prev]) {
            map.set(item.id, item)
          }
          return Array.from(map.values())
        })
      }
      const list: ChatMessageItem[] = chatRows.map((row) => {
        const r = row as {
          id: string
          conversation_id: string
          sender_id?: string | null
          type?: string | null
          content?: string | null
          created_at?: string
        }
        const isMe = Boolean(userId && r.sender_id === userId)
        return {
          id: r.id,
          thread_id: r.conversation_id,
          sender_id: r.sender_id || 'peer',
          sender_name: isMe ? profileName || 'คุณ' : 'สมาชิก',
          content: r.content || '',
          kind: (r.type as ChatMessageItem['kind']) || 'text',
          created_at: r.created_at || new Date().toISOString(),
          isMe,
        }
      })

      if (list.length > 0) {
        setMessagesByThread((prev) => ({
          ...prev,
          [currentThreadId]: list,
        }))

        const last = list[list.length - 1]
        if (last) {
          setThreads((prev) =>
            prev.map((t) => {
              if (t.id !== currentThreadId) return t
              const isGroup = t.role === 'GROUP'
              const senderLabel = last.isMe ? 'คุณ' : last.sender_name || 'สมาชิก'
              return {
                ...t,
                unread: 0,
                lastMessage: isGroup ? `${senderLabel}: ${last.content}` : last.content,
                lastTime: formatTime(last.created_at),
              }
            })
          )
          if (userId) {
            void markConversationRead(userId, currentThreadId, last.created_at)
          }
        }
      }
    }

    void loadRoomMessages()
    return () => {
      active = false
    }
  }, [supabase, threadId, userId, profileName, markConversationRead])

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
        sender_name: profileName || 'ฉัน',
        content: trimmed,
        kind,
        created_at: nowIso,
        isMe: true,
      }

      setMessagesByThread((prev) => ({
        ...prev,
        [activeThread.id]: [...(prev[activeThread.id] ?? []), localMsg],
      }))

      const previewText = kind === 'sticker' ? `สติกเกอร์ ${trimmed}` : trimmed
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                lastMessage: t.role === 'GROUP' ? `คุณ: ${previewText}` : previewText,
                lastTime: formatTime(nowIso),
                unread: 0,
              }
            : t
        )
      )

      if (!userId || activeThread.id.startsWith('room-')) {
        setToast('ยังไม่ได้ล็อกอิน หรือเป็นห้องชั่วคราว จึงไม่ได้บันทึกลงฐานข้อมูล')
        return
      }

      const { data: inserted, error: insertError } = await supabase
        .from('messages')
        .insert({
          conversation_id: activeThread.id,
          sender_id: userId,
          type: mapKindToDbType(kind),
          content: trimmed,
        })
        .select('id, conversation_id, sender_id, type, content, created_at')
        .single()

      if (insertError) {
        console.error('insert message failed:', insertError.message)
        setToast(`บันทึกข้อความไม่สำเร็จ: ${insertError.message}`)
        return
      }

      void markConversationRead(userId, activeThread.id, inserted?.created_at || nowIso)

      if (inserted?.id) {
        const r = inserted as {
          id: string
          conversation_id: string
          sender_id: string
          type?: string | null
          content?: string | null
          created_at?: string
        }
        setMessagesByThread((prev) => {
          const list = prev[activeThread.id] ?? []
          const withoutLocal = list.filter((m) => m.id !== localMsg.id)
          if (withoutLocal.some((m) => m.id === r.id)) return prev
          return {
            ...prev,
            [activeThread.id]: [
              ...withoutLocal,
              {
                id: r.id,
                thread_id: r.conversation_id,
                sender_id: r.sender_id,
                sender_name: profileName || 'คุณ',
                content: r.content || trimmed,
                kind: (r.type as ChatMessageItem['kind']) || kind,
                created_at: r.created_at || nowIso,
                isMe: true,
              },
            ],
          }
        })
      }
    },
    [activeThread, markConversationRead, profileName, supabase, userId]
  )

  const handleStartCall = useCallback(
    (mode: CallMode, peerNameOverride?: string) => {
      const targetName = peerNameOverride || activeThread?.name || 'Admin'
      const tempId = `cl-${Date.now()}`
      const callSessionId =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `sess-${Date.now()}`

      const payload: CallLogPayload = {
        mode,
        status: 'calling',
        durationSec: 0,
        peerName: targetName,
        callSessionId,
      }

      setCallLogs((prev) => [
        {
          id: tempId,
          peerName: targetName,
          mode,
          direction: 'outgoing',
          duration: 'กำลังเชื่อมต่อ',
          time: `วันนี้ ${formatTime()}`,
        },
        ...prev,
      ])

      triggerCall(mode)

      if (!userId || !activeThread || activeThread.id.startsWith('room-')) return

      void insertCallLogMessage(supabase, {
        conversationId: activeThread.id,
        senderId: userId,
        payload,
      })
        .then((inserted) => {
          activeCallLogRef.current = {
            messageId: inserted.id,
            payload,
            conversationId: activeThread.id,
          }
          setCallLogs((prev) =>
            prev.map((item) => (item.id === tempId ? { ...item, id: inserted.id } : item))
          )
        })
        .catch((err) => {
          console.error('insert CALL_LOG failed:', err)
        })
    },
    [activeThread, supabase, userId]
  )

  const handleSelectThread = useCallback(
    (id: string) => {
      setThreadId(id)
      activeThreadIdRef.current = id
      setThreads((prev) => prev.map((t) => (t.id === id ? { ...t, unread: 0 } : t)))
      setTab('chats')
      setMobileView('room')
      if (userId) {
        void markConversationRead(userId, id)
      }
    },
    [markConversationRead, userId]
  )

  const handleCreateThread = () => {
    const groupName =
      typeof window !== 'undefined'
        ? window.prompt('ตั้งชื่อกลุ่มแชท')?.trim() || ''
        : ''
    if (!groupName) return

    const newId = `room-${Date.now().toString().slice(-4)}`
    const item: ChatThreadItem = {
      id: newId,
      name: groupName,
      role: 'GROUP',
      avatarText: groupName.slice(0, 1).toUpperCase() || 'ก',
      avatarBg: 'bg-emerald-700',
      unread: 0,
      lastMessage: 'สร้างกลุ่มเรียบร้อย',
      lastTime: formatTime(),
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
     onCallEvent={({ status, durationSec }) => {
       const active = activeCallLogRef.current
       if (!active) return

       let nextStatus: CallLogPayload['status'] = active.payload.status
       let displayStatus: 'calling' | 'connected' | 'missed' | 'ended' = 'calling'

       if (status === 'connected') {
         nextStatus = 'connected'
         displayStatus = 'connected'
       } else if (status === 'idle') {
         displayStatus = durationSec > 0 ? 'ended' : 'missed'
         nextStatus = durationSec > 0 ? 'connected' : 'missed'
       }

       const nextPayload: CallLogPayload = {
         ...active.payload,
         status: nextStatus,
         durationSec: status === 'idle' ? durationSec : active.payload.durationSec,
       }

       activeCallLogRef.current = { ...active, payload: nextPayload }

       void updateCallLogMessage(supabase, {
         messageId: active.messageId,
         payload: nextPayload,
       })
         .then(() => {
           setCallLogs((prev) =>
             prev.map((item) =>
               item.id === active.messageId
                 ? {
                     ...item,
                     duration:
                       displayStatus === 'connected'
                         ? 'กำลังสนทนา'
                         : displayStatus === 'missed'
                           ? 'ไม่ได้รับสาย'
                           : `${Math.floor(durationSec / 60)}:${String(durationSec % 60).padStart(2, '0')}`,
                   }
                 : item
             )
           )
           if (status === 'idle') {
             activeCallLogRef.current = null
           }
         })
         .catch((err) => {
           console.error('update CALL_LOG failed:', err)
         })
}}
  />
    </div>
  )
}