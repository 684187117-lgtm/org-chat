'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { Calendar, Home, MessageCircle, MessagesSquare, ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { AddFriendModal } from '@/components/AddFriendModal'
import {
  LineTabViews,
  type LineSidebarThreadItem,
  type LineTabKey,
  type TodayAnnouncementItem,
} from '@/components/LineTabViews'

export type SidebarTabKey = LineTabKey
export type ChatThreadItem = LineSidebarThreadItem

export type ChatCallLogItem = {
  id: string
  peerName: string
  mode: 'audio' | 'video'
  direction: 'incoming' | 'outgoing'
  duration: string
  time: string
}

type ChatSidebarProps = {
  tab: SidebarTabKey
  threads: ChatThreadItem[]
  activeThreadId: string | null
  searchQuery: string
  callLogs: ChatCallLogItem[]
  hiddenOnMobileRoom?: boolean
  querySuffix?: string
  currentUserId?: string | null
  profileName?: string
  profileRole?: string | null
  isAdmin?: boolean
  profileStatus?: string
  profileAvatarUrl?: string | null
  todayCategory?: string
  canPostToday?: boolean
  todayPosts?: TodayAnnouncementItem[]
  onCreateTodayPost?: (post: { category: string; title: string; body: string }) => void
  onChangeTab: (tab: SidebarTabKey) => void
  onChangeTodayCategory?: (cat: string) => void
  onSearchChange: (q: string) => void
  onSelectThread: (id: string) => void
  onCreateThread: () => void
  onStartCall: (mode: 'audio' | 'video', peerName?: string) => void
  onNotify?: (msg: string) => void
}

export function ChatSidebar({
  tab,
  threads,
  activeThreadId,
  searchQuery,
  hiddenOnMobileRoom = false,
  querySuffix = '',
  currentUserId = null,
  profileName = 'Supachok',
  profileRole = null,
  isAdmin = false,
  profileStatus = 'ใส่ข้อความสถานะ',
  profileAvatarUrl = null,
  todayCategory = 'TOP',
  canPostToday = false,
  todayPosts = [],
  onCreateTodayPost,
  onChangeTab,
  onChangeTodayCategory,
  onSearchChange,
  onSelectThread,
  onCreateThread,
  onNotify,
}: ChatSidebarProps) {
  const supabase = useMemo(() => createClient(), [])
  const [resolvedUserId, setResolvedUserId] = useState<string | null>(currentUserId)
  const [addFriendOpen, setAddFriendOpen] = useState(false)

  useEffect(() => {
    if (currentUserId) {
      queueMicrotask(() => setResolvedUserId(currentUserId))
      return
    }
    let active = true
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setResolvedUserId(data.user?.id ?? null)
    })
    return () => {
      active = false
    }
  }, [currentUserId, supabase])

  const unreadTotal = threads.reduce((sum, t) => sum + (t.unread || 0), 0)

  return (
    <aside
      className={`${
        hiddenOnMobileRoom ? 'hidden md:flex' : 'flex'
      } w-full h-full bg-white flex-col min-h-0 overflow-hidden select-none`}
    >
      <LineTabViews
        tab={tab}
        threads={threads}
        activeThreadId={activeThreadId}
        searchQuery={searchQuery}
        profileName={profileName}
        profileRole={profileRole}
        profileStatus={profileStatus}
        profileAvatarUrl={profileAvatarUrl}
        querySuffix={querySuffix}
        todayCategory={todayCategory}
        canPostToday={canPostToday}
        todayPosts={todayPosts}
        onCreateTodayPost={onCreateTodayPost}
        onChangeTab={onChangeTab}
        onChangeTodayCategory={(cat) => onChangeTodayCategory?.(cat)}
        onSearchChange={onSearchChange}
        onSelectThread={onSelectThread}
        onCreateThread={onCreateThread}
        onOpenAddFriend={() => setAddFriendOpen(true)}
        onStartChatWithFriend={async ({ id, name }) => {
  const normalized = name.trim().toLowerCase()
  const existing = threads.find(
    (t) => t.name.trim().toLowerCase() === normalized
  )
  if (existing) {
    onSelectThread(existing.id)
    return
  }

  if (!id) {
    onNotify?.(`ยังไม่พบห้องแชทของ ${name}`)
    return
  }

  const { data, error } = await supabase.rpc('get_or_create_dm', {
    p_other_user_id: id,
  })

  if (error || !data) {
    onNotify?.(`เปิดห้องแชทของ ${name} ไม่สำเร็จ: ${error?.message ?? 'ไม่พบห้อง'}`)
    return
  }

  onSelectThread(String(data))
}}
        onNotify={(msg) => onNotify?.(msg)}
      />

      {isAdmin && (
        <div className="px-3 py-1.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <Link
            href="/admin"
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 transition"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin Panel</span>
          </Link>
        </div>
      )}

      <AddFriendModal
        open={addFriendOpen}
        currentUserId={resolvedUserId}
        onClose={() => setAddFriendOpen(false)}
        onNotify={(msg) => onNotify?.(msg)}
        onAdded={(friend) => {
          onNotify?.(`เพิ่ม ${friend.display_name || 'เพื่อน'} แล้ว`)
        }}
      />

      <nav className="h-14 px-1 border-t border-slate-200 bg-white grid grid-cols-4 items-center shrink-0 text-[10px]">
        <button
          type="button"
          onClick={() => onChangeTab('home')}
          className={`flex flex-col items-center justify-center py-1 ${
            tab === 'home' ? 'text-slate-900 font-bold' : 'text-slate-500'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5" />
          <span>หน้าหลัก</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('chats')}
          className={`relative flex flex-col items-center justify-center py-1 ${
            tab === 'chats' ? 'text-slate-900 font-bold' : 'text-slate-500'
          }`}
        >
          <MessageCircle className="w-4 h-4 mb-0.5" />
          <span>แชท</span>
          {unreadTotal > 0 && (
            <span className="absolute top-0.5 right-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold leading-4">
              {unreadTotal}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('openchat')}
          className={`relative flex flex-col items-center justify-center py-1 ${
            tab === 'openchat' ? 'text-slate-900 font-bold' : 'text-slate-500'
          }`}
        >
          <MessagesSquare className="w-4 h-4 mb-0.5" />
          <span>โอเพนแชท</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeTab('today')}
          className={`relative flex flex-col items-center justify-center py-1 ${
            tab === 'today' ? 'text-slate-900 font-bold' : 'text-slate-500'
          }`}
        >
          <Calendar className="w-4 h-4 mb-0.5" />
          <span>TODAY</span>
          <span className="absolute top-1 right-4 w-1.5 h-1.5 rounded-full bg-rose-500" />
        </button>
      </nav>
    </aside>
  )
}