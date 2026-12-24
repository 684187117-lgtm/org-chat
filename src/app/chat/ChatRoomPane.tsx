'use client'

import { useEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  Copy,
  Image as ImageIcon,
  Link2,
  Menu,
  Mic,
  Palette,
  Phone,
  Plus,
  Search,
  Send,
  Share2,
  Smile,
  Square,
  Trash2,
  X,
} from 'lucide-react'
import type { ChatThreadItem } from './ChatSidebar'

export type ChatMessageItem = {
  id: string
  thread_id: string
  sender_id: string
  sender_name: string
  content: string
  kind: 'text' | 'sticker' | 'image' | 'audio' | 'system'
  created_at: string
  isMe: boolean
  avatarUrl?: string | null
  failedToLoad?: boolean
}

export type ChatThemeKey = 'sky' | 'line' | 'dark' | 'rose'

type ChatThemeConfig = {
  key: ChatThemeKey
  label: string
  swatchClass: string
  roomBgClass: string
  headerClass: string
  headerTextClass: string
  searchBarClass: string
  senderNameClass: string
  timeTextClass: string
  systemBubbleClass: string
  peerBubbleClass: string
  myBubbleClass: string
  bottomBarClass: string
  inputWrapClass: string
  inputTextClass: string
  iconButtonClass: string
}

type GroupNoteItem = {
  id: string
  date: string
  title: string
}

const CHAT_THEMES: Record<ChatThemeKey, ChatThemeConfig> = {
  sky: {
    key: 'sky',
    label: 'ฟ้า LINE',
    swatchClass: 'bg-[#9eb4cf]',
    roomBgClass: 'bg-[#9eb4cf]',
    headerClass: 'bg-[#9eb4cf]/95 backdrop-blur border-slate-900/10',
    headerTextClass: 'text-slate-900',
    searchBarClass: 'bg-[#8ea6c4] border-slate-900/10',
    senderNameClass: 'text-slate-800/85',
    timeTextClass: 'text-slate-700/80',
    systemBubbleClass: 'bg-slate-900/20 text-white',
    peerBubbleClass: 'bg-white text-slate-900',
    myBubbleClass: 'bg-white text-slate-900',
    bottomBarClass: 'bg-white border-slate-200',
    inputWrapClass: 'bg-slate-100',
    inputTextClass: 'text-slate-900 placeholder:text-slate-400',
    iconButtonClass: 'text-slate-700 hover:bg-slate-100',
  },
  line: {
    key: 'line',
    label: 'เขียว LINE',
    swatchClass: 'bg-[#06C755]',
    roomBgClass: 'bg-[#8fa9c7]',
    headerClass: 'bg-[#8fa9c7]/95 backdrop-blur border-slate-900/10',
    headerTextClass: 'text-slate-900',
    searchBarClass: 'bg-[#7d99ba] border-slate-900/10',
    senderNameClass: 'text-slate-800/85',
    timeTextClass: 'text-slate-700/80',
    systemBubbleClass: 'bg-slate-900/20 text-white',
    peerBubbleClass: 'bg-white text-slate-900',
    myBubbleClass: 'bg-[#85e249] text-slate-950',
    bottomBarClass: 'bg-white border-slate-200',
    inputWrapClass: 'bg-slate-100',
    inputTextClass: 'text-slate-900 placeholder:text-slate-400',
    iconButtonClass: 'text-slate-700 hover:bg-slate-100',
  },
  dark: {
    key: 'dark',
    label: 'โหมดมืด',
    swatchClass: 'bg-slate-900',
    roomBgClass: 'bg-slate-900',
    headerClass: 'bg-slate-950/95 backdrop-blur border-slate-800',
    headerTextClass: 'text-slate-100',
    searchBarClass: 'bg-slate-800 border-slate-700',
    senderNameClass: 'text-slate-300',
    timeTextClass: 'text-slate-400',
    systemBubbleClass: 'bg-slate-800 text-slate-200',
    peerBubbleClass: 'bg-slate-800 text-slate-100',
    myBubbleClass: 'bg-emerald-500 text-slate-950',
    bottomBarClass: 'bg-slate-950 border-slate-800',
    inputWrapClass: 'bg-slate-800',
    inputTextClass: 'text-slate-100 placeholder:text-slate-400',
    iconButtonClass: 'text-slate-300 hover:bg-slate-800',
  },
  rose: {
    key: 'rose',
    label: 'ชมพูพาสเทล',
    swatchClass: 'bg-rose-200',
    roomBgClass: 'bg-rose-100',
    headerClass: 'bg-rose-200/95 backdrop-blur border-rose-900/10',
    headerTextClass: 'text-slate-900',
    searchBarClass: 'bg-rose-200 border-rose-900/10',
    senderNameClass: 'text-rose-950/80',
    timeTextClass: 'text-rose-900/70',
    systemBubbleClass: 'bg-rose-900/20 text-white',
    peerBubbleClass: 'bg-white text-slate-900',
    myBubbleClass: 'bg-rose-500 text-white',
    bottomBarClass: 'bg-white border-rose-100',
    inputWrapClass: 'bg-rose-50',
    inputTextClass: 'text-slate-900 placeholder:text-slate-400',
    iconButtonClass: 'text-slate-700 hover:bg-rose-50',
  },
}

const THEME_STORAGE_KEY = 'org_chat_theme_v1'
const NOTES_STORAGE_PREFIX = 'org_chat_notes_v1:'
const QUICK_STICKERS = ['👍', '❤️', '😂', '🙏', '🎉', '😮']

type ChatRoomPaneProps = {
  thread: ChatThreadItem | null
  messages: ChatMessageItem[]
  querySuffix?: string
  memberCount?: number
  onBackToList: () => void
  onSendMessage: (content: string, kind?: ChatMessageItem['kind']) => void
  onStartCall: (mode: 'audio' | 'video') => void
  onClearRoom: () => void
  onNotify: (msg: string) => void
}

function isThemeKey(value: string | null): value is ChatThemeKey {
  return value === 'sky' || value === 'line' || value === 'dark' || value === 'rose'
}

function formatClock(iso: string) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })} น.`
}

export function ChatRoomPane({
  thread,
  messages,
  memberCount,
  onBackToList,
  onSendMessage,
  onStartCall,
  onClearRoom,
  onNotify,
}: ChatRoomPaneProps) {
  const [themeKey, setThemeKey] = useState<ChatThemeKey>('sky')
  const [draft, setDraft] = useState('')
  const [showSearch, setShowSearch] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [showMenu, setShowMenu] = useState(false)
  const [showThemePicker, setShowThemePicker] = useState(false)
  const [showStickers, setShowStickers] = useState(false)
  const [showAttachSheet, setShowAttachSheet] = useState(false)
  const [showCalendarModal, setShowCalendarModal] = useState(false)
  const [showCameraModal, setShowCameraModal] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)

  const [notes, setNotes] = useState<GroupNoteItem[]>([])
  const [noteTitle, setNoteTitle] = useState('')
  const [noteDate, setNoteDate] = useState(() => new Date().toISOString().slice(0, 10))

  const [isRecording, setIsRecording] = useState(false)
  const [recordingSeconds, setRecordingSeconds] = useState(0)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const recordTimerRef = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (isThemeKey(saved)) setThemeKey(saved)

    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY && isThemeKey(e.newValue)) {
        setThemeKey(e.newValue)
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined' || !thread?.id) {
      setNotes([])
      return
    }
    try {
      const raw = localStorage.getItem(`${NOTES_STORAGE_PREFIX}${thread.id}`)
      setNotes(raw ? (JSON.parse(raw) as GroupNoteItem[]) : [])
    } catch {
      setNotes([])
    }
  }, [thread?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, thread?.id])

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
      }
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current)
      }
    }
  }, [])

  const theme = CHAT_THEMES[themeKey]

  const saveNotes = (next: GroupNoteItem[]) => {
    setNotes(next)
    if (typeof window !== 'undefined' && thread?.id) {
      localStorage.setItem(`${NOTES_STORAGE_PREFIX}${thread.id}`, JSON.stringify(next))
    }
  }

  const handleSelectTheme = (nextTheme: ChatThemeKey) => {
    setThemeKey(nextTheme)
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme)
    }
    setShowThemePicker(false)
    setShowMenu(false)
    onNotify(`เปลี่ยนธีมเป็น "${CHAT_THEMES[nextTheme].label}" แล้ว`)
  }

  const visibleMessages = searchTerm.trim()
    ? messages.filter((m) => m.content.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : messages

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    onSendMessage(text, 'text')
    setDraft('')
    setShowStickers(false)
    setShowAttachSheet(false)
  }

  const handleImageFile = (file?: File | null) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSendMessage(reader.result, 'image')
        setShowAttachSheet(false)
        onNotify('ส่งรูปภาพเรียบร้อย')
      }
    }
    reader.readAsDataURL(file)
  }

  const handleAttachDoc = (file?: File | null) => {
    if (!file) return
    const kb = Math.max(1, Math.round(file.size / 1024))
    onSendMessage(`📎 ${file.name} (${kb} KB)`, 'text')
    setShowAttachSheet(false)
    onNotify(`แนบไฟล์ ${file.name} แล้ว`)
  }

  const handleShareLink = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : ''
    try {
      if (navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl)
      }
      onNotify('คัดลอกลิงก์ห้องแชทแล้ว')
    } catch {
      onNotify('ไม่สามารถคัดลอกลิงก์ได้')
    }
    setShowAttachSheet(false)
  }

  const handleShareImage = async (src: string) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: thread?.name || 'รูปภาพจากแชท', url: src })
        return
      }
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(src)
      }
      onNotify('คัดลอกลิงก์รูปภาพแล้ว')
    } catch {
      onNotify('ยกเลิกการแชร์')
    }
  }

  const openCamera = async () => {
    setCameraError(null)
    setShowAttachSheet(false)
    setShowCameraModal(true)
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('เบราว์เซอร์นี้ไม่รองรับการเปิดกล้องโดยตรง')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      setCameraError('ไม่สามารถเข้าถึงกล้องได้ กรุณาอนุญาตสิทธิ์หรือเลือกรูปจากเครื่อง')
    }
  }

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setShowCameraModal(false)
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
    onSendMessage(dataUrl, 'image')
    closeCamera()
    onNotify('ถ่ายรูปและส่งในห้องแล้ว')
  }

  const toggleVoiceRecording = async () => {
    if (isRecording) {
      recorderRef.current?.stop()
      setIsRecording(false)
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current)
        recordTimerRef.current = null
      }
      return
    }

    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        onNotify('เบราว์เซอร์นี้ไม่รองรับการบันทึกเสียง')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data)
      }
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const reader = new FileReader()
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            onSendMessage(reader.result, 'audio')
            onNotify('ส่งข้อความเสียงเรียบร้อย')
          }
        }
        reader.readAsDataURL(blob)
        setRecordingSeconds(0)
      }

      recorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
      setRecordingSeconds(0)
      recordTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1)
      }, 1000)
    } catch {
      onNotify('ไม่สามารถเข้าถึงไมโครโฟนได้')
    }
  }

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault()
    const title = noteTitle.trim()
    if (!title) return
    const next: GroupNoteItem[] = [
      { id: `note-${Date.now()}`, date: noteDate, title },
      ...notes,
    ]
    saveNotes(next)
    setNoteTitle('')
    onNotify('บันทึกนัดหมาย/โน้ตกลุ่มแล้ว')
  }

  if (!thread) {
    return (
      <div
        className={`flex-1 h-full ${theme.roomBgClass} flex items-center justify-center ${theme.headerTextClass} text-sm`}
      >
        เลือกห้องแชททางซ้ายเพื่อเริ่มสนทนา
      </div>
    )
  }

  const titleLabel = memberCount ? `${thread.name}(${memberCount})` : thread.name

  return (
    <section
      className={`flex-1 h-full min-h-0 flex flex-col ${theme.roomBgClass} relative select-none`}
    >
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          handleImageFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          handleAttachDoc(e.target.files?.[0])
          e.target.value = ''
        }}
      />

      <header
        className={`h-14 px-3 ${theme.headerClass} border-b flex items-center justify-between gap-2 shrink-0 z-20`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onBackToList}
            aria-label="กลับไปรายการแชท"
            className={`p-1.5 rounded-full ${theme.headerTextClass} hover:bg-black/5`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <div className="min-w-0">
            <h1
              className={`text-[17px] font-semibold ${theme.headerTextClass} truncate leading-tight`}
            >
              {titleLabel}
            </h1>
          </div>
        </div>

        <div className={`flex items-center gap-1.5 ${theme.headerTextClass} shrink-0 relative`}>
          <button
            type="button"
            onClick={() => setShowSearch((v) => !v)}
            aria-label="ค้นหาในห้อง"
            className="p-2 rounded-full hover:bg-black/5"
          >
            <Search className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onStartCall('audio')}
            aria-label="โทร"
            className="p-2 rounded-full hover:bg-black/5"
          >
            <Phone className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCalendarModal(true)
              setShowMenu(false)
            }}
            aria-label="ปฏิทินกลุ่ม"
            className="relative p-2 rounded-full hover:bg-black/5"
          >
            <CalendarDays className="w-5 h-5" />
            {notes.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowMenu((v) => !v)
              setShowThemePicker(false)
            }}
            aria-label="เมนูห้อง"
            className="p-2 rounded-full hover:bg-black/5"
          >
            <Menu className="w-5 h-5" />
          </button>

          {showMenu && (
            <div className="absolute right-0 top-12 w-52 rounded-xl bg-white shadow-lg border border-slate-200 py-1 text-xs text-slate-800 z-30">
              <button
                type="button"
                onClick={() => setShowThemePicker((v) => !v)}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-50 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <Palette className="w-3.5 h-3.5 text-slate-600" />
                  เปลี่ยนธีมแชท
                </span>
                <span className="text-[10px] text-slate-400">{theme.label}</span>
              </button>

              {showThemePicker && (
                <div className="px-2.5 py-2 border-y border-slate-100 bg-slate-50/70 space-y-1">
                  {(Object.keys(CHAT_THEMES) as ChatThemeKey[]).map((key) => {
                    const item = CHAT_THEMES[key]
                    const active = key === themeKey
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleSelectTheme(key)}
                        className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between text-left ${
                          active
                            ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                            : 'hover:bg-white/70 text-slate-700'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className={`w-3.5 h-3.5 rounded-full ring-1 ring-black/15 ${item.swatchClass}`}
                          />
                          <span>{item.label}</span>
                        </span>
                        {active && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                      </button>
                    )
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowMenu(false)
                  setShowCalendarModal(true)
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-50"
              >
                ปฏิทิน / โน้ตกลุ่ม ({notes.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false)
                  onStartCall('video')
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-50"
              >
                วิดีโอคอล
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false)
                  void handleShareLink()
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-slate-50"
              >
                คัดลอกลิงก์ห้องแชท
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMenu(false)
                  onClearRoom()
                }}
                className="w-full px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50"
              >
                ล้างประวัติแชท
              </button>
            </div>
          )}
        </div>
      </header>

      {showSearch && (
        <div
          className={`px-3 py-2 ${theme.searchBarClass} border-b flex items-center gap-2`}
        >
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหาข้อความในห้อง..."
            className="flex-1 px-3 py-1.5 rounded-lg bg-white text-sm text-slate-900 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              setSearchTerm('')
              setShowSearch(false)
            }}
            className={`text-xs font-semibold ${theme.headerTextClass} px-2`}
          >
            ปิด
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 space-y-3">
        {visibleMessages.map((msg, idx) => {
          if (msg.kind === 'system') {
            return (
              <div key={msg.id} className="flex justify-center my-2">
                <div
                  className={`px-3.5 py-1.5 rounded-2xl ${theme.systemBubbleClass} text-[11px] text-center leading-snug`}
                >
                  {msg.content}
                </div>
              </div>
            )
          }

          const prev = visibleMessages[idx - 1]
          const showSender =
            !msg.isMe &&
            (!prev || prev.isMe || prev.kind === 'system' || prev.sender_name !== msg.sender_name)

          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${msg.isMe ? 'justify-end' : 'justify-start'}`}
            >
              {!msg.isMe && (
                <div className="w-8 h-8 shrink-0 self-start mt-0.5">
                  {showSender ? (
                    msg.avatarUrl ? (
                      <img
                        src={msg.avatarUrl}
                        alt={msg.sender_name}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-slate-700 text-white text-xs font-semibold flex items-center justify-center">
                        {(msg.sender_name || 'U').slice(0, 1).toUpperCase()}
                      </div>
                    )
                  ) : null}
                </div>
              )}

              {msg.isMe && (
                <span className={`text-[10px] ${theme.timeTextClass} pb-0.5 shrink-0`}>
                  {formatClock(msg.created_at)}
                </span>
              )}

              <div
                className={`max-w-[74%] flex flex-col ${msg.isMe ? 'items-end' : 'items-start'}`}
              >
                {showSender && (
                  <div className={`text-[11px] font-medium ${theme.senderNameClass} mb-1 px-0.5`}>
                    {msg.sender_name}
                  </div>
                )}

                {msg.kind === 'image' ? (
                  <div className="relative rounded-2xl overflow-hidden bg-white shadow-sm">
                    <img
                      src={msg.content}
                      alt="attachment"
                      className="max-w-[240px] max-h-[280px] object-cover block"
                    />
                    <button
                      type="button"
                      onClick={() => void handleShareImage(msg.content)}
                      aria-label="แชร์รูปภาพ"
                      className="absolute right-2 bottom-2 w-8 h-8 rounded-full bg-slate-900/55 text-white flex items-center justify-center hover:bg-slate-900/75"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  </div>
                ) : msg.kind === 'audio' ? (
                  <div
                    className={`px-3 py-2 rounded-2xl shadow-xs ${
                      msg.isMe
                        ? `${theme.myBubbleClass} rounded-br-sm`
                        : `${theme.peerBubbleClass} rounded-bl-sm`
                    }`}
                  >
                    <audio controls src={msg.content} className="h-8 max-w-[220px]" />
                  </div>
                ) : msg.kind === 'sticker' ? (
                  <div className="text-5xl leading-none py-1">{msg.content}</div>
                ) : (
                  <div
                    className={`px-3.5 py-2 rounded-2xl text-[15px] leading-snug break-words shadow-xs ${
                      msg.isMe
                        ? `${theme.myBubbleClass} rounded-br-sm`
                        : `${theme.peerBubbleClass} rounded-bl-sm`
                    } ${msg.failedToLoad ? 'italic opacity-60' : ''}`}
                  >
                    {msg.failedToLoad ? 'ไม่สามารถโหลดข้อความได้' : msg.content}
                  </div>
                )}
              </div>

              {!msg.isMe && (
                <span className={`text-[10px] ${theme.timeTextClass} pb-0.5 shrink-0`}>
                  {formatClock(msg.created_at)}
                </span>
              )}
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      {showAttachSheet && (
        <div
          className={`px-3 py-2.5 ${theme.bottomBarClass} border-t flex items-center gap-3 overflow-x-auto text-xs`}
        >
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-1.5 font-medium ${theme.iconButtonClass}`}
          >
            <Plus className="w-4 h-4" />
            <span>แนบไฟล์</span>
          </button>
          <button
            type="button"
            onClick={() => void handleShareLink()}
            className={`px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-1.5 font-medium ${theme.iconButtonClass}`}
          >
            <Link2 className="w-4 h-4" />
            <span>แชร์ลิงก์ห้อง</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowAttachSheet(false)
              setShowCalendarModal(true)
            }}
            className={`px-3 py-2 rounded-xl border border-slate-200 flex items-center gap-1.5 font-medium ${theme.iconButtonClass}`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>สร้างนัดหมาย</span>
          </button>
        </div>
      )}

      {showStickers && (
        <div
          className={`px-3 py-2 ${theme.bottomBarClass} border-t flex items-center gap-2 overflow-x-auto`}
        >
          {QUICK_STICKERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                onSendMessage(st, 'sticker')
                setShowStickers(false)
              }}
              className={`text-2xl p-1.5 rounded-xl ${theme.iconButtonClass}`}
            >
              {st}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className={`px-2.5 py-2 ${theme.bottomBarClass} border-t flex items-center gap-2 shrink-0`}
      >
        <button
          type="button"
          onClick={() => {
            setShowAttachSheet((v) => !v)
            setShowStickers(false)
          }}
          aria-label="เพิ่มเติม"
          className={`p-1.5 ${theme.iconButtonClass} rounded-full`}
        >
          <Plus className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => void openCamera()}
          aria-label="กล้อง"
          className={`p-1.5 ${theme.iconButtonClass} rounded-full`}
        >
          <Camera className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => galleryInputRef.current?.click()}
          aria-label="แกลเลอรี"
          className={`p-1.5 ${theme.iconButtonClass} rounded-full`}
        >
          <ImageIcon className="w-5 h-5" />
        </button>

        <div
          className={`flex-1 flex items-center ${theme.inputWrapClass} rounded-full px-3.5 py-1.5`}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              isRecording ? `กำลังบันทึกเสียง... ${recordingSeconds}s` : 'พิมพ์ข้อความ'
            }
            disabled={isRecording}
            className={`flex-1 bg-transparent text-sm ${theme.inputTextClass} focus:outline-none`}
          />
          <button
            type="button"
            onClick={() => {
              setShowStickers((v) => !v)
              setShowAttachSheet(false)
            }}
            aria-label="สติกเกอร์"
            className={`${theme.iconButtonClass} ml-1 rounded-full p-0.5`}
          >
            <Smile className="w-5 h-5" />
          </button>
        </div>

        {draft.trim() ? (
          <button
            type="submit"
            aria-label="ส่งข้อความ"
            className="p-2 rounded-full bg-[#06C755] text-white hover:opacity-95"
          >
            <Send className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void toggleVoiceRecording()}
            aria-label={isRecording ? 'หยุดบันทึกเสียง' : 'บันทึกเสียง'}
            className={`p-2 rounded-full ${
              isRecording
                ? 'bg-rose-500 text-white animate-pulse'
                : `${theme.iconButtonClass}`
            }`}
          >
            {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-5 h-5" />}
          </button>
        )}
      </form>

      {showCalendarModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white text-slate-900 shadow-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="font-bold text-sm">ปฏิทิน / โน้ตกลุ่ม</div>
              <button
                type="button"
                onClick={() => setShowCalendarModal(false)}
                className="p-1 rounded-full hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddNote} className="p-3.5 space-y-2.5 border-b border-slate-100">
              <div className="flex gap-2">
                <input
                  type="date"
                  value={noteDate}
                  onChange={(e) => setNoteDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                />
                <input
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="หัวข้อนัดหมาย / โน้ต..."
                  className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-[#06C755] text-white text-xs font-semibold"
              >
                เพิ่มโน้ตลงกลุ่ม
              </button>
            </form>
            <div className="max-h-60 overflow-y-auto p-3 space-y-2">
              {notes.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-6">
                  ยังไม่มีนัดหมายในห้องนี้
                </div>
              ) : (
                notes.map((n) => (
                  <div
                    key={n.id}
                    className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-emerald-700 font-semibold">{n.date}</div>
                      <div className="text-xs font-medium text-slate-800 truncate">{n.title}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onSendMessage(`📅 ${n.date}: ${n.title}`, 'text')
                          setShowCalendarModal(false)
                        }}
                        title="ส่งเข้าแชท"
                        className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => saveNotes(notes.filter((x) => x.id !== n.id))}
                        title="ลบ"
                        className="p-1.5 rounded-lg hover:bg-rose-100 text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showCameraModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950 text-white overflow-hidden space-y-3 p-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">ถ่ายรูปส่งในห้อง</span>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {cameraError ? (
              <div className="py-8 text-center text-xs text-rose-300 space-y-3">
                <div>{cameraError}</div>
                <button
                  type="button"
                  onClick={() => {
                    closeCamera()
                    galleryInputRef.current?.click()
                  }}
                  className="px-4 py-2 rounded-xl bg-white text-slate-900 font-semibold"
                >
                  เลือกรูปจากเครื่องแทน
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full h-64 object-cover rounded-xl bg-black"
                />
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="w-full py-2.5 rounded-xl bg-[#06C755] text-white text-sm font-semibold"
                >
                  ถ่ายรูปและส่ง
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  )
}