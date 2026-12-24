'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type Props = {
  role?: string | null
  className?: string
}

export function AdminRequestsButton({ role, className = '' }: Props) {
  const [pendingCount, setPendingCount] = useState<number>(0)
  const isAdmin = (role ?? '').toUpperCase() === 'ADMIN'

  useEffect(() => {
    if (!isAdmin) return

    let active = true
    const supabase = createClient()

    const loadPendingCount = async () => {
      const { count, error } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'PENDING')

      if (!active || error) return
      setPendingCount(count ?? 0)
    }

    void loadPendingCount()

    const channel = supabase
      .channel('admin-pending-profiles-count')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          void loadPendingCount()
        }
      )
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [isAdmin])

  if (!isAdmin) return null

  return (
    <Link
      href="/admin"
      className={`inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-[#06C755] hover:bg-emerald-100 transition ${className}`}
    >
      <ShieldCheck className="w-4 h-4 shrink-0" />
      <span>คำขอ</span>
      {pendingCount > 0 && (
        <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold inline-flex items-center justify-center">
          {pendingCount}
        </span>
      )}
    </Link>
  )
}