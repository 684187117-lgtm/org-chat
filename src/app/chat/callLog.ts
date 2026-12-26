import type { SupabaseClient } from '@supabase/supabase-js'

export type CallMode = 'audio' | 'video'
export type CallLogStatus = 'calling' | 'ringing' | 'connected' | 'ended' | 'missed' | 'declined'

export interface CallLogPayload {
  mode: CallMode
  status: CallLogStatus
  durationSec: number
  peerName: string
  callSessionId: string
}

export interface CallLogEntry {
  id: string
  conversationId: string
  senderId: string
  peerName: string
  mode: CallMode
  status: CallLogStatus
  durationSec: number
  createdAt: string
}

export function formatCallLogText(payload: CallLogPayload): string {
  const label = payload.mode === 'video' ? 'วิดีโอคอล' : 'โทรเสียง'
  const mins = Math.floor(payload.durationSec / 60)
  const secs = payload.durationSec % 60
  const durationText = `${mins}:${String(secs).padStart(2, '0')}`

  switch (payload.status) {
    case 'calling':
      return `กำลัง${label}...`
    case 'ringing':
      return `สายเข้า (${label})`
    case 'connected':
      return `กำลัง${label} · ${durationText}`
    case 'ended':
      return `จบ${label} · ${durationText}`
    case 'missed':
      return `ไม่ได้รับ${label}`
    case 'declined':
      return `ปฏิเสธ${label}`
  }
}

export function encodeCallLogContent(payload: CallLogPayload): string {
  // เก็บ JSON ใน content (text) เพื่อให้โหลดกลับมา parse ได้ทั้งสถานะ/ระยะเวลา/session และอ่านเป็นข้อความได้
  return JSON.stringify({
    __call_log: true,
    label: formatCallLogText(payload),
    ...payload,
  })
}

export function parseCallLogRow(row: {
  id: string
  conversation_id: string
  sender_id: string
  content: string | null
  created_at: string
}, fallbackPeerName = 'คู่สนทนา'): CallLogEntry {
  const raw = row.content ?? ''
  try {
    const parsed = JSON.parse(raw) as Partial<CallLogPayload> & { __call_log?: boolean }
    if (parsed && (parsed.__call_log || parsed.callSessionId)) {
      return {
        id: row.id,
        conversationId: row.conversation_id,
        senderId: row.sender_id,
        peerName: parsed.peerName || fallbackPeerName,
        mode: parsed.mode === 'video' ? 'video' : 'audio',
        status: parsed.status ?? 'ended',
        durationSec: typeof parsed.durationSec === 'number' ? parsed.durationSec : 0,
        createdAt: row.created_at,
      }
    }
  } catch {
    // ถ้าเป็นข้อความธรรมดา ไม่ใช่ JSON ก็ fallback ด้านล่าง
  }

  const isVideo = raw.includes('วิดีโอ')
  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    peerName: fallbackPeerName,
    mode: isVideo ? 'video' : 'audio',
    status: 'ended',
    durationSec: 0,
    createdAt: row.created_at,
  }
}

export async function insertCallLogMessage(
  supabase: SupabaseClient,
  params: {
    conversationId: string
    senderId: string
    payload: CallLogPayload
  }
) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      sender_id: params.senderId,
      type: 'CALL_LOG',
      content: encodeCallLogContent(params.payload),
    })
    .select('id, conversation_id, sender_id, type, content, created_at')
    .single()

  if (error) throw error
  return data
}

export async function updateCallLogMessage(
  supabase: SupabaseClient,
  params: {
    messageId: string
    payload: CallLogPayload
  }
) {
  const { data, error } = await supabase
    .from('messages')
    .update({
      content: encodeCallLogContent(params.payload),
    })
    .eq('id', params.messageId)
    .select('id, conversation_id, sender_id, type, content, created_at')
    .single()

  if (error) throw error
  return data
}