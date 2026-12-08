/**
 * Moves a time the server stamped onto this computer's clock. A visitor's
 * computer is often seconds off: a clock counted from the server's ready_at
 * against Date.now() would start late or early by that much. serverTime is the
 * server's clock when it answered, read by this computer at receivedAt.
 */
export function onThisClock(serverStamp: string, serverTime: string | undefined, receivedAt: number): string {
  const offset = serverTime ? Date.parse(serverTime) - receivedAt : 0
  return new Date(Date.parse(serverStamp) - offset).toISOString()
}
