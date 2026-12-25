'use client'

import { useMemo, useState } from 'react'
import { Check, Copy, Hash, Phone, Search, UserPlus, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export type ProfileCandidate = {
  id: string
  display_name: string | null
  phone_number: string | null
  avatar_url: string | null
}

type AddFriendModalProps = {
  open: boolean
  currentUserId: string | null
  onClose: () => void
  onNotify?: (msg: string) => void
  onAdded?: (friend: ProfileCandidate) => void
}

export function AddFriendModal({
  open,
  currentUserId,
  onClose,
  onNotify,
  onAdded,
}: AddFriendModalProps) {
  const supabase = useMemo(() => createClient(), [])

  const [mode, setMode] = useState<'phone' | 'id'>('phone')
  const [countryCode, setCountryCode] = useState('+66')
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<string[]>([])
  const [copiedId, setCopiedId] = useState(false)
  const [results, setResults] = useState<ProfileCandidate[]>([])
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  if (!open) return null

  const normalizePhone = (raw: string) => {
    const digits = raw.replace(/\D/g, '')
    if (!digits) return ''
    if (digits.startsWith('0')) return `${countryCode}${digits.slice(1)}`
    return digits.startsWith('66') ? `+${digits}` : `${countryCode}${digits}`
  }

  const handleCopyMyId = async () => {
    if (!currentUserId) return
    try {
      await navigator.clipboard.writeText(currentUserId)
      setCopiedId(true)
      onNotify?.('คัดลอก ID ของฉันแล้ว')
      setTimeout(() => setCopiedId(false), 1800)
    } catch {
      setErrorMsg('คัดลอก ID ไม่สำเร็จ')
    }
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return

    setLoading(true)
    setErrorMsg(null)
    setResults([])

    try {
      if (mode === 'phone') {
        const digitsOnly = trimmed.replace(/\D/g, '')
        const intlPhone = normalizePhone(trimmed)
        const candidates = Array.from(
          new Set([trimmed, digitsOnly, intlPhone].filter(Boolean))
        )

        const { data, error } = await supabase
          .from('profiles')
          .select('id, display_name, phone_number, avatar_url')
          .in('phone_number', candidates)
          .limit(10)

        if (error) {
          setErrorMsg('ค้นหาด้วยเบอร์ไม่สำเร็จ: ' + error.message)
          return
        }

        const filtered = (data ?? []).filter((p) => p.id !== currentUserId)
        setResults(filtered)
        if (filtered.length === 0) setErrorMsg('ไม่พบผู้ใช้จากหมายเลขโทรศัพท์นี้')
      } else {
        const { data, error } = await supabase
          .from('profiles')
          .select('id, display_name, phone_number, avatar_url')
          .eq('id', trimmed)
          .limit(5)

        if (error) {
          setErrorMsg('ค้นหาด้วย ID ไม่สำเร็จ: ' + error.message)
          return
        }

        const filtered = (data ?? []).filter((p) => p.id !== currentUserId)
        setResults(filtered)
        if (filtered.length === 0) setErrorMsg('ไม่พบผู้ใช้จาก ID นี้')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleAddFriend = async (person: ProfileCandidate) => {
    if (!currentUserId) {
      setErrorMsg('กรุณาเข้าสู่ระบบก่อนเพิ่มเพื่อน')
      return
    }
    setAddingId(person.id)
    setErrorMsg(null)

    try {
      const { error } = await supabase.from('friendships').insert({
        user_id: currentUserId,
        friend_id: person.id,
      })

      if (error) {
        if (error.code === '23505') {
          setAddedIds((prev) =>
            prev.includes(person.id) ? prev : [...prev, person.id]
          )
          onAdded?.(person)
          onNotify?.(`${person.display_name || 'ผู้ใช้'} เป็นเพื่อนกันอยู่แล้ว`)
          return
        }

        setErrorMsg('เพิ่มเพื่อนไม่สำเร็จ: ' + error.message)
        return
      }

      setAddedIds((prev) =>
        prev.includes(person.id) ? prev : [...prev, person.id]
      )
      onAdded?.(person)
      onNotify?.(`เพิ่ม ${person.display_name || 'เพื่อน'} แล้ว`)
    } finally {
      setAddingId(null)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/45 flex items-end sm:items-center justify-center p-3">
      <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 h-14 border-b border-slate-100">
          <h2 className="text-base font-bold">ค้นหาเพื่อน</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="p-1.5 rounded-full hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center gap-5 text-sm">
            <button
              type="button"
              onClick={() => {
                setMode('phone')
                setResults([])
                setErrorMsg(null)
              }}
              className="inline-flex items-center gap-2 font-medium"
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  mode === 'phone' ? 'border-emerald-600' : 'border-slate-300'
                }`}
              >
                {mode === 'phone' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                )}
              </span>
              <Phone className="w-4 h-4 text-slate-600" />
              หมายเลขโทรศัพท์
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('id')
                setResults([])
                setErrorMsg(null)
              }}
              className="inline-flex items-center gap-2 font-medium"
            >
              <span
                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                  mode === 'id' ? 'border-emerald-600' : 'border-slate-300'
                }`}
              >
                {mode === 'id' && (
                  <span className="w-2 h-2 rounded-full bg-emerald-600" />
                )}
              </span>
              <Hash className="w-4 h-4 text-slate-600" />
              ID
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex items-center gap-2">
            {mode === 'phone' && (
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                aria-label="รหัสประเทศ"
                className="h-11 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm focus:outline-none"
              >
                <option value="+66">+66</option>
                <option value="+81">+81</option>
                <option value="+82">+82</option>
                <option value="+1">+1</option>
              </select>
            )}

            <div className="flex-1 flex items-center gap-2 h-11 px-3 rounded-xl border border-slate-200 bg-slate-50">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type={mode === 'phone' ? 'tel' : 'text'}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  mode === 'phone' ? 'โปรดใส่หมายเลขโทรศัพท์' : 'โปรดใส่ ID ผู้ใช้'
                }
                className="w-full bg-transparent text-sm focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="h-11 px-4 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 shrink-0"
            >
              {loading ? '...' : 'ค้นหา'}
            </button>
          </form>

          {currentUserId && (
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 bg-slate-50 px-3 py-2 rounded-xl">
              <span className="truncate">
                ID ของฉัน: <span className="text-slate-700">{currentUserId}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMyId()}
                className="inline-flex items-center gap-1 text-emerald-700 font-medium shrink-0"
              >
                {copiedId ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId ? 'คัดลอกแล้ว' : 'คัดลอก'}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {errorMsg}
            </div>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
              {results.map((person) => {
                const isAdded = addedIds.includes(person.id)
                return (
                  <li
                    key={person.id}
                    className="flex items-center justify-between gap-3 p-3 bg-white"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                        {person.avatar_url ? (
                          <img
                            src={person.avatar_url}
                            alt={person.display_name || 'ผู้ใช้'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-semibold text-slate-600">
                            {(person.display_name || 'U').slice(0, 1).toUpperCase()}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          {person.display_name || 'ผู้ใช้'}
                        </p>
                        {person.phone_number && (
                          <p className="text-xs text-slate-500 truncate">
                            {person.phone_number}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isAdded || addingId === person.id}
                      onClick={() => void handleAddFriend(person)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 ${
                        isAdded
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-50'
                      }`}
                    >
                      {isAdded ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      {isAdded
                        ? 'เพิ่มแล้ว'
                        : addingId === person.id
                          ? 'กำลังเพิ่ม...'
                          : 'เพิ่มเพื่อน'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}