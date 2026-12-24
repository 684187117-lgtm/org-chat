'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { requestCallMedia, type MediaCallMode } from '../lib/mediaPermission'

export type CallMode = MediaCallMode
export type CallStatus = 'idle' | 'calling' | 'incoming' | 'connected'

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
}

export function useCall(threadId: string | null, userId: string | null) {
  const supabase = useMemo(() => createClient(), [])
  const pcRef = useRef<RTCPeerConnection | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null)
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  const [status, setStatus] = useState<CallStatus>('idle')
  const [mode, setMode] = useState<CallMode>('audio')
  const [remoteUserId, setRemoteUserId] = useState<string | null>(null)
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null)
  const [muted, setMuted] = useState(false)
  const [cameraOff, setCameraOff] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [permissionGuideOpen, setPermissionGuideOpen] = useState(false)

  const cleanupPeer = useCallback(() => {
    pcRef.current?.close()
    pcRef.current = null
    localStreamRef.current?.getTracks().forEach((t: MediaStreamTrack) => t.stop())
    localStreamRef.current = null
    pendingOfferRef.current = null
    setLocalStream(null)
    setRemoteStream(null)
    setRemoteUserId(null)
    setMuted(false)
    setCameraOff(false)
    setStatus('idle')
  }, [])

  const createPeerWithMedia = useCallback(
    async (callMode: CallMode) => {
      const media = await requestCallMedia(callMode)
      if (!media.stream) {
        if (media.blocked) setPermissionGuideOpen(true)
        throw new Error(media.errorMessage || 'เปิดไมค์หรือกล้องไม่สำเร็จ')
      }

      if (media.errorMessage) {
        setError(media.errorMessage)
      }

      const effectiveMode: CallMode = media.fallbackAudioOnly ? 'audio' : callMode
      setMode(effectiveMode)

      const stream = media.stream
      localStreamRef.current = stream
      setLocalStream(stream)
      setCameraOff(effectiveMode === 'audio' || stream.getVideoTracks().length === 0)

      const pc = new RTCPeerConnection(RTC_CONFIG)
      stream.getTracks().forEach((track: MediaStreamTrack) => pc.addTrack(track, stream))

      const remote = new MediaStream()
      setRemoteStream(remote)

      pc.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track: MediaStreamTrack) => remote.addTrack(track))
      }

      pc.onicecandidate = (event) => {
        if (!event.candidate || !threadId || !userId) return
        void channelRef.current?.send({
          type: 'broadcast',
          event: 'ice',
          payload: { from: userId, candidate: event.candidate.toJSON() },
        })
      }

      pcRef.current = pc
      return { pc, effectiveMode }
    },
    [threadId, userId]
  )

  useEffect(() => {
    if (!threadId || !userId) return

    const channel = supabase.channel(`call:${threadId}`, {
      config: { broadcast: { self: false } },
    })

    channel
      .on('broadcast', { event: 'invite' }, ({ payload }) => {
        if (payload?.from === userId) return
        setRemoteUserId(payload.from)
        setMode(payload.mode === 'video' ? 'video' : 'audio')
        setError(null)
        setStatus('incoming')
      })
      .on('broadcast', { event: 'offer' }, async ({ payload }) => {
        if (payload?.from === userId || !payload?.sdp) return
        pendingOfferRef.current = payload.sdp
        if (pcRef.current) {
          await pcRef.current.setRemoteDescription(
            new RTCSessionDescription(payload.sdp)
          )
          const answer = await pcRef.current.createAnswer()
          await pcRef.current.setLocalDescription(answer)
          await channel.send({
            type: 'broadcast',
            event: 'answer',
            payload: { from: userId, sdp: answer },
          })
          setStatus('connected')
        }
      })
      .on('broadcast', { event: 'answer' }, async ({ payload }) => {
        if (payload?.from === userId || !payload?.sdp || !pcRef.current) return
        await pcRef.current.setRemoteDescription(
          new RTCSessionDescription(payload.sdp)
        )
        setStatus('connected')
      })
      .on('broadcast', { event: 'ice' }, async ({ payload }) => {
        if (payload?.from === userId || !payload?.candidate || !pcRef.current) return
        try {
          await pcRef.current.addIceCandidate(
            new RTCIceCandidate(payload.candidate)
          )
        } catch {
          // ignore early candidate error
        }
      })
      .on('broadcast', { event: 'hangup' }, ({ payload }) => {
        if (payload?.from === userId) return
        cleanupPeer()
      })
      .subscribe()

    channelRef.current = channel
    return () => {
      cleanupPeer()
      void supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [supabase, threadId, userId, cleanupPeer])

  const startCall = useCallback(
    async (callMode: CallMode) => {
      if (!threadId || !userId) return
      setError(null)
      setPermissionGuideOpen(false)
      setMode(callMode)
      setStatus('calling')

      try {
        const { pc, effectiveMode } = await createPeerWithMedia(callMode)

        await channelRef.current?.send({
          type: 'broadcast',
          event: 'invite',
          payload: { from: userId, mode: effectiveMode },
        })

        const offer = await pc.createOffer()
        await pc.setLocalDescription(offer)

        await channelRef.current?.send({
          type: 'broadcast',
          event: 'offer',
          payload: { from: userId, sdp: offer },
        })
      } catch (err) {
        setError(err instanceof Error ? err.message : 'เปิดไมค์หรือกล้องไม่สำเร็จ')
        cleanupPeer()
      }
    },
    [threadId, userId, createPeerWithMedia, cleanupPeer]
  )

  const acceptCall = useCallback(async () => {
    if (!threadId || !userId) return
    setError(null)
    setPermissionGuideOpen(false)

    try {
      const { pc } = await createPeerWithMedia(mode)
      if (pendingOfferRef.current) {
        await pc.setRemoteDescription(
          new RTCSessionDescription(pendingOfferRef.current)
        )
        const answer = await pc.createAnswer()
        await pc.setLocalDescription(answer)
        await channelRef.current?.send({
          type: 'broadcast',
          event: 'answer',
          payload: { from: userId, sdp: answer },
        })
      }
      setStatus('connected')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'รับสายไม่สำเร็จ')
      cleanupPeer()
    }
  }, [threadId, userId, mode, createPeerWithMedia, cleanupPeer])

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current
    if (!stream) return
    const next = !muted
    stream.getAudioTracks().forEach((t: MediaStreamTrack) => {
      t.enabled = !next
    })
    setMuted(next)
  }, [muted])

  const toggleCamera = useCallback(async () => {
    const stream = localStreamRef.current
    const pc = pcRef.current
    if (!stream || !pc) return

    const videoTrack = stream.getVideoTracks()[0]
    if (videoTrack) {
      const nextOff = !cameraOff
      videoTrack.enabled = !nextOff
      setCameraOff(nextOff)
      return
    }

    const media = await requestCallMedia('video')
    if (!media.stream) {
      if (media.blocked) setPermissionGuideOpen(true)
      setError(media.errorMessage || 'เปิดกล้องไม่สำเร็จ')
      return
    }

    const newTrack = media.stream.getVideoTracks()[0]
    if (!newTrack) return

    stream.addTrack(newTrack)
    pc.addTrack(newTrack, stream)
    setMode('video')
    setCameraOff(false)
    setLocalStream(new MediaStream(stream.getTracks()))
  }, [cameraOff])

  const hangup = useCallback(() => {
    if (threadId && userId) {
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'hangup',
        payload: { from: userId },
      })
    }
    cleanupPeer()
  }, [threadId, userId, cleanupPeer])

  return {
    status,
    mode,
    remoteUserId,
    localStream,
    remoteStream,
    muted,
    cameraOff,
    error,
    permissionGuideOpen,
    closePermissionGuide: () => setPermissionGuideOpen(false),
    startCall,
    acceptCall,
    toggleMute,
    toggleCamera,
    hangup,
  }
}