'use client'

import { useEffect, useRef } from 'react'
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  ShieldAlert,
  Video,
  VideoOff,
  X,
} from 'lucide-react'
import type { CallMode, CallStatus } from '@/hooks/useCall'

type CallOverlayProps = {
  status: CallStatus
  mode: CallMode
  peerName: string
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  muted: boolean
  cameraOff: boolean
  error: string | null
  permissionGuideOpen: boolean
  onClosePermissionGuide: () => void
  onRetryCall: () => void
  onAccept: () => void
  onToggleMute: () => void
  onToggleCamera: () => void
  onHangup: () => void
}

export function CallOverlay({
  status,
  mode,
  peerName,
  localStream,
  remoteStream,
  muted,
  cameraOff,
  error,
  permissionGuideOpen,
  onClosePermissionGuide,
  onRetryCall,
  onAccept,
  onToggleMute,
  onToggleCamera,
  onHangup,
}: CallOverlayProps) {
  const localVideoRef = useRef<HTMLVideoElement | null>(null)
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStream
    }
  }, [remoteStream])

  return (
    <>
      {status !== 'idle' && (
        <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold">{peerName}</div>
              <div className="text-xs text-slate-300">
                {status === 'calling' &&
                  (mode === 'video' ? 'กำลังวิดีโอคอล...' : 'กำลังโทรออก...')}
                {status === 'incoming' &&
                  (mode === 'video' ? 'สายวิดีโอคอลเข้า' : 'สายเรียกเข้า')}
                {status === 'connected' && 'เชื่อมต่อแล้ว'}
              </div>
            </div>
            {error && (
              <div className="text-xs bg-amber-500/20 text-amber-200 px-3 py-1 rounded-full">
                {error}
              </div>
            )}
          </div>

          <div className="relative flex-1 my-4 rounded-3xl overflow-hidden bg-slate-900 flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className={`w-full h-full object-cover ${
                mode === 'video' && status === 'connected' ? 'block' : 'hidden'
              }`}
            />

            {(mode !== 'video' || status !== 'connected') && (
              <div className="flex flex-col items-center gap-3 text-center px-4">
                <div className="w-24 h-24 rounded-full bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-3xl font-bold text-emerald-300">
                  {peerName.slice(0, 1).toUpperCase()}
                </div>
                <div className="text-sm text-slate-300">
                  {status === 'connected' ? 'กำลังสนทนาด้วยเสียง' : 'รออีกฝ่ายตอบรับ'}
                </div>
              </div>
            )}

            {localStream && !cameraOff && (
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="absolute bottom-4 right-4 w-28 h-40 rounded-2xl object-cover border border-white/20 shadow-lg bg-slate-800"
              />
            )}
          </div>

          <div className="flex items-center justify-center gap-5 pb-2">
            {status === 'incoming' ? (
              <>
                <button
                  type="button"
                  onClick={onHangup}
                  aria-label="ปฏิเสธสาย"
                  className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center shadow-lg hover:bg-red-500"
                >
                  <PhoneOff className="w-7 h-7" />
                </button>
                <button
                  type="button"
                  onClick={onAccept}
                  aria-label="รับสาย"
                  className="w-16 h-16 rounded-full bg-[#06c755] flex items-center justify-center shadow-lg hover:bg-[#05b34c]"
                >
                  <Phone className="w-7 h-7" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'เปิดไมค์' : 'ปิดไมค์'}
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    muted ? 'bg-white text-slate-950' : 'bg-white/15 text-white'
                  }`}
                >
                  {muted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </button>

                <button
                  type="button"
                  onClick={onToggleCamera}
                  aria-label={cameraOff ? 'เปิดกล้อง' : 'ปิดกล้อง'}
                  className={`w-14 h-14 rounded-full flex items-center justify-center ${
                    cameraOff ? 'bg-white text-slate-950' : 'bg-white/15 text-white'
                  }`}
                >
                  {cameraOff ? (
                    <VideoOff className="w-6 h-6" />
                  ) : (
                    <Video className="w-6 h-6" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onHangup}
                  aria-label="วางสาย"
                  className="w-16 h-16 rounded-full bg-red-600 flex items-center justify-center shadow-lg hover:bg-red-500"
                >
                  <PhoneOff className="w-7 h-7" />
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {permissionGuideOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white text-slate-900 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-base">
                <ShieldAlert className="w-5 h-5 text-amber-500 shrink-0" />
                <span>ต้องอนุญาตไมค์ / กล้องก่อน</span>
              </div>
              <button
                type="button"
                onClick={onClosePermissionGuide}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>กดไอคอนรูปกุญแจหรือตั้งค่าข้างแถบ URL ของเว็บ</li>
              <li>
                เปลี่ยน <strong>Microphone</strong> และ <strong>Camera</strong> เป็น{' '}
                <strong>Allow</strong>
              </li>
              <li>รีเฟรชหน้า 1 ครั้ง แล้วกดโทรหรือเปิดกล้องใหม่อีกครั้ง</li>
            </ol>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClosePermissionGuide}
                className="px-3.5 py-2 rounded-xl text-xs text-slate-600 hover:bg-slate-100"
              >
                ปิด
              </button>
              <button
                type="button"
                onClick={() => {
                  onClosePermissionGuide()
                  onRetryCall()
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#06c755] text-white"
              >
                ลองขอสิทธิ์อีกครั้ง
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}