/**
 * Composable for formatting status values consistently
 * Provides reusable status formatters to avoid duplication across stores
 */

import type { Component } from 'vue'
import {
  Ban, CircleAlert, CircleCheck, CircleHelp, CirclePlay, CircleStop, CircleX, Clock,
  File, FlaskConical, Hourglass, Loader2, RotateCcw, TriangleAlert
} from 'lucide-vue-next'

/**
 * Status class mappings for common status types
 */
export const STATUS_CLASS_MAPS = {
  // Invoice statuses
  invoice: {
    paid: 'text-success',
    unpaid: 'text-warning',
    draft: 'text-muted',
    // A void invoice is cancelled, not in trouble: it reads as neutral.
    void: 'text-muted',
    refunded: 'text-info',
    partially_refunded: 'text-warning',
  },
  // Subscription statuses
  subscription: {
    active: 'text-success',
    trialing: 'text-info',
    canceled: 'text-warning',
    past_due: 'text-danger',
    unpaid: 'text-danger',
    incomplete: 'text-muted',
  },
  // Terminal statuses
  terminal: {
    running: 'text-success',
    stopped: 'text-muted',
    error: 'text-danger',
    pending: 'text-warning',
  },
  // Generation statuses
  generation: {
    completed: 'text-success',
    pending: 'text-warning',
    processing: 'text-info',
    failed: 'text-danger',
    error: 'text-danger',
  },
  // Generic boolean/active statuses
  active: {
    active: 'text-success',
    inactive: 'text-muted',
    true: 'text-success',
    false: 'text-muted',
  },
} as const

/**
 * Status icon mappings for common status types
 */
export const STATUS_ICON_MAPS: Record<keyof typeof STATUS_CLASS_MAPS, Record<string, Component>> = {
  invoice: {
    paid: CircleCheck,
    unpaid: Clock,
    draft: File,
    void: CircleX,
    refunded: RotateCcw,
    partially_refunded: RotateCcw,
  },
  subscription: {
    active: CircleCheck,
    trialing: FlaskConical,
    canceled: Ban,
    past_due: TriangleAlert,
    unpaid: CircleAlert,
    incomplete: Hourglass,
  },
  terminal: {
    running: CirclePlay,
    stopped: CircleStop,
    error: CircleAlert,
    pending: Hourglass,
  },
  generation: {
    completed: CircleCheck,
    pending: Clock,
    processing: Loader2,
    failed: CircleX,
    error: TriangleAlert,
  },
  active: {
    active: CircleCheck,
    inactive: CircleX,
    true: CircleCheck,
    false: CircleX,
  },
}

/**
 * Create status formatters for a specific status type
 * @param type - Type of status (invoice, subscription, terminal, generation, active)
 * @returns Status formatter functions
 *
 * @example
 * // In a store:
 * const { getStatusClass, getStatusIcon } = useStatusFormatters('invoice')
 *
 * const invoiceStatusClass = getStatusClass('paid') // 'text-success'
 * const invoiceStatusIcon = getStatusIcon('paid') // CircleCheck
 */
export function useStatusFormatters(
  type: keyof typeof STATUS_CLASS_MAPS = 'active'
) {
  /**
   * Get CSS class for a status value
   * @param status - Status value (case-insensitive)
   * @returns CSS class name
   */
  const getStatusClass = (status: string | boolean): string => {
    const normalizedStatus = String(status).toLowerCase()
    const classMap = STATUS_CLASS_MAPS[type] as Record<string, string>
    return classMap[normalizedStatus] || 'text-secondary'
  }

  /**
   * Get the lucide icon for a status value
   * @param status - Status value (case-insensitive)
   * @returns lucide icon component
   */
  const getStatusIcon = (status: string | boolean): Component => {
    const normalizedStatus = String(status).toLowerCase()
    return STATUS_ICON_MAPS[type][normalizedStatus] || CircleHelp
  }

  return {
    getStatusClass,
    getStatusIcon,
  }
}
