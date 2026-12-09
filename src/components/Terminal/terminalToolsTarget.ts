import type { InjectionKey } from 'vue'

/**
 * Where a console puts its tools (status, zoom, pop-out, timer): a lab run of
 * several machines gives each of its consoles a place in its one bar, beside
 * the machine tabs. Given a console's terminal session id, the selector of
 * that place, or null to keep the console's own header.
 */
export const TERMINAL_TOOLS_TARGET: InjectionKey<(sessionId: string) => string | null> = Symbol('terminal-tools-target')
