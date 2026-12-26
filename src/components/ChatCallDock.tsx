'use client'

import { useEffect, useRef } from 'react'
import { useCall, type CallMode } from '@/hooks/useCall'
import { CallOverlay } from '@/components/CallOverlay'

export type CallDockEvent = {
  status: string
  mode: CallMode
  durationSec: number
}

type ChatCallDockProps = {
  threadId: string | null
  userId: string | null
  peerName?: string
  onCallEvent?: (event: CallDockEvent) => void
}

export function ChatCallDock({
  threadId,
  userId,
  peerName = 'คู่สนทนา',
  onCallEvent,
}: ChatCallDockProps) {
  const call = useCall(threadId, userId)
  const prevStatusRef = useRef<string>(call.status)
  const connectedAtRef = useRef<number | null>(null)

  useEffect(() => {
    const onStartCall = (event: Event) => {
      const custom = event as CustomEvent<{ mode?: CallMode }>
      const nextMode: CallMode = custom.detail?.mode === 'video' ? 'video' : 'audio'
      void call.startCall(nextMode)
    }

    window.addEventListener('lans:start-call', onStartCall)
    return () => window.removeEventListener('lans:start-call', onStartCall)
  }, [call])

  useEffect(() => {
    const prev = prevStatusRef.current
    const curr = call.status
    if (prev === curr) return
    prevStatusRef.current = curr

    if (curr === 'connected' && connectedAtRef.current === null) {
      connectedAtRef.current = Date.now()
    }

    const durationSec =
      connectedAtRef.current !== null
        ? Math.max(0, Math.round((Date.now() - connectedAtRef.current) / 1000))
        : 0

    onCallEvent?.({
      status: curr,
      mode: call.mode,
      durationSec,
    })

    if (curr === 'idle') {
      connectedAtRef.current = null
    }
  }, [call.mode, call.status, onCallEvent])

  return (
    <CallOverlay
      status={call.status}
      mode={call.mode}
      peerName={peerName}
      localStream={call.localStream}
      remoteStream={call.remoteStream}
      muted={call.muted}
      cameraOff={call.cameraOff}
      error={call.error}
      permissionGuideOpen={call.permissionGuideOpen}
      onClosePermissionGuide={call.closePermissionGuide}
      onRetryCall={() => void call.startCall(call.mode)}
      onAccept={() => void call.acceptCall()}
      onToggleMute={call.toggleMute}
      onToggleCamera={() => void call.toggleCamera()}
      onHangup={call.hangup}
    />
  )
}