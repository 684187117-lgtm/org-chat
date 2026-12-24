'use client'

import { useEffect } from 'react'
import { useCall, type CallMode } from '@/hooks/useCall'
import { CallOverlay } from '@/components/CallOverlay'

type ChatCallDockProps = {
  threadId: string | null
  userId: string | null
  peerName?: string
}

export function ChatCallDock({
  threadId,
  userId,
  peerName = 'คู่สนทนา',
}: ChatCallDockProps) {
  const call = useCall(threadId, userId)

  useEffect(() => {
    const onStartCall = (event: Event) => {
      const custom = event as CustomEvent<{ mode?: CallMode }>
      const nextMode: CallMode = custom.detail?.mode === 'video' ? 'video' : 'audio'
      void call.startCall(nextMode)
    }

    window.addEventListener('lans:start-call', onStartCall)
    return () => window.removeEventListener('lans:start-call', onStartCall)
  }, [call])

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