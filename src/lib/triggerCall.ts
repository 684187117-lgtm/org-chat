'use client'
import type { CallMode } from '@/hooks/useCall'
export function triggerCall(mode: CallMode) { if (typeof window === 'undefined') return; window.dispatchEvent(new CustomEvent('lans:start-call', { detail: { mode } })) }
