/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

/**
 * A duration as a clock: "03:41", or "1:02:05" past the hour. Negative or
 * missing time reads as zero.
 */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor((Number.isFinite(ms) ? ms : 0) / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const sec = total % 60
  const two = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${two(m)}:${two(sec)}` : `${two(m)}:${two(sec)}`
}
