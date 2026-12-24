'use client'

import Link from 'next/link'

export type HomeTab = 'home' | 'chats' | 'openchat' | 'today'

interface BottomNavProps {
  activeTab: HomeTab
  onSelectTab: (tab: HomeTab) => void
  chatUnreadCount?: number
  openChatUnreadCount?: number
  hasTodayDot?: boolean
  adminHref?: string | null
}

export function BottomNav({
  activeTab,
  onSelectTab,
  chatUnreadCount = 0,
  openChatUnreadCount = 0,
  hasTodayDot = true,
  adminHref = null,
}: BottomNavProps) {
  const formatBadge = (n: number) => {
    if (n <= 0) return null
    return n > 999 ? '999+' : String(n)
  }

  const chatBadge = formatBadge(chatUnreadCount)
  const openChatBadge = formatBadge(openChatUnreadCount)

  return (
    <footer className="bg-white border-t border-slate-200/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 z-20">
      <div className="max-w-3xl mx-auto flex items-center justify-around">
        {/* หน้าหลัก */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[64px] transition"
        >
          <svg
            className={`w-6 h-6 ${
              activeTab === 'home' ? 'text-slate-950' : 'text-slate-700'
            }`}
            viewBox="0 0 24 24"
            fill={activeTab === 'home' ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z" />
          </svg>
          <span
            className={`text-[11px] leading-tight ${
              activeTab === 'home' ? 'font-bold text-slate-950' : 'font-medium text-slate-700'
            }`}
          >
            หน้าหลัก
          </span>
        </button>

        {/* แชท */}
        <button
          type="button"
          onClick={() => onSelectTab('chats')}
          className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[64px] transition"
        >
          <div className="relative">
            <svg
              className={`w-6 h-6 ${
                activeTab === 'chats' ? 'text-slate-950' : 'text-slate-700'
              }`}
              viewBox="0 0 24 24"
              fill={activeTab === 'chats' ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.4 0-2.75-.34-3.95-.95L3 21l1.95-5.55A8.46 8.46 0 0 1 4 11.5 8.5 8.5 0 0 1 12.5 3 8.5 8.5 0 0 1 21 11.5Z" />
            </svg>
            {activeTab !== 'chats' && (
              <span className="w-2 h-2 rounded-full bg-[#ff3b30] -top-0.5 -right-0.5 absolute" />
            )}
            {chatBadge && (
              <span className="px-1.5 h-[18px] rounded-full bg-[#ff3b30] text-white text-[10px] font-bold flex items-center justify-center -top-1.5 -right-3 absolute leading-none">
                {chatBadge}
              </span>
            )}
          </div>
          <span
            className={`text-[11px] leading-tight ${
              activeTab === 'chats' ? 'font-bold text-slate-950' : 'font-medium text-slate-700'
            }`}
          >
            แชท
          </span>
        </button>

        {/* โอเพนแชท */}
        <button
          type="button"
          onClick={() => onSelectTab('openchat')}
          className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[64px] transition"
        >
          <div className="relative">
            <svg
              className={`w-6 h-6 ${
                activeTab === 'openchat' ? 'text-slate-950' : 'text-slate-700'
              }`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M21 12a9 9 0 1 1-3.3-7" />
              <circle cx="12" cy="12" r="3" />
              <path d="M15 12v1.5a1.5 1.5 0 0 0 3 0V12" />
            </svg>
            {openChatBadge && (
              <span className="px-1.5 h-[18px] rounded-full bg-[#ff3b30] text-white text-[10px] font-bold flex items-center justify-center -top-1.5 -right-3.5 absolute leading-none">
                {openChatBadge}
              </span>
            )}
          </div>
          <span
            className={`text-[11px] leading-tight ${
              activeTab === 'openchat' ? 'font-bold text-slate-950' : 'font-medium text-slate-700'
            }`}
          >
            โอเพนแชท
          </span>
        </button>

        {/* TODAY */}
        <button
          type="button"
          onClick={() => onSelectTab('today')}
          className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[64px] transition"
        >
          <div className="relative">
            <svg
              className={`w-6 h-6 ${
                activeTab === 'today' ? 'text-slate-950' : 'text-slate-700'
              }`}
              viewBox="0 0 24 24"
              fill={activeTab === 'today' ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M12 3a8.5 8.5 0 1 0 8.5 8.5c0-.6-.06-1.2-.18-1.78A6.5 6.5 0 0 1 12.2 3.18 8.6 8.6 0 0 0 12 3Z" />
            </svg>
            {hasTodayDot && (
              <span className="w-2 h-2 rounded-full bg-[#ff3b30] -top-0.5 -right-0.5 absolute" />
            )}
          </div>
          <span
            className={`text-[11px] leading-tight ${
              activeTab === 'today' ? 'font-bold text-slate-950' : 'font-medium text-slate-700'
            }`}
          >
            TODAY
          </span>
        </button>

        {/* ปุ่ม Admin (เฉพาะบัญชีแอดมิน ถ้ามี) */}
        {adminHref && (
          <Link
            href={adminHref}
            className="hidden sm:flex flex-col items-center justify-center gap-0.5 py-1 px-3 min-w-[64px] text-amber-700 hover:text-amber-600 transition"
          >
            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30">
              Admin
            </span>
            <span className="text-[11px] leading-tight font-medium">จัดการ</span>
          </Link>
        )}
      </div>
    </footer>
  )
}