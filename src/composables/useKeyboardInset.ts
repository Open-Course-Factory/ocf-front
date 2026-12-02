import { ref, onMounted, onBeforeUnmount } from 'vue'

/**
 * The height, in CSS pixels, that a phone's on-screen keyboard covers at the
 * bottom of the window: 0 while it is closed, or where the browser has no
 * visual viewport. The layout viewport keeps its height when the keyboard
 * opens (iOS Safari, Android Chrome by default); only the visual one shrinks.
 */
export function useKeyboardInset() {
  const inset = ref(0)
  const viewport = window.visualViewport

  function measure() {
    if (!viewport) return
    inset.value = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop))
  }

  onMounted(() => {
    measure()
    viewport?.addEventListener('resize', measure)
    viewport?.addEventListener('scroll', measure)
  })
  onBeforeUnmount(() => {
    viewport?.removeEventListener('resize', measure)
    viewport?.removeEventListener('scroll', measure)
  })

  return inset
}
