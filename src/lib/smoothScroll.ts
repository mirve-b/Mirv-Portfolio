import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

/**
 * Smooth, eased page scrolling (Lenis) for mouse wheels and trackpads.
 *
 * The page still scrolls natively underneath (Lenis only eases how far each wheel step goes), so
 * sticky sections, CSS scroll timelines, IntersectionObservers and scroll listeners all keep working
 * unchanged. Touch screens keep their own native scrolling, which already glides, and anyone who
 * asks their system for reduced motion gets plain scrolling too.
 */
let lenis: Lenis | null = null

export function startSmoothScroll(): void {
  if (lenis || typeof window === 'undefined') return
  const touchOnly = window.matchMedia('(hover: none) and (pointer: coarse)').matches
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (touchOnly || reduced) return
  lenis = new Lenis({
    autoRaf: true,
    // time-based glide: every wheel step, slow or fast, eases out over the same stretch (expo out),
    // so a quick flick feels as smooth as a slow scroll instead of rushing to catch up
    duration: 1.2,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    wheelMultiplier: 1,
    smoothWheel: true,
    syncTouch: false,
  })
}

/** Scroll the page to a position: eased through Lenis when it's on, otherwise the browser's own. */
export function scrollPageTo(top: number, { immediate = false } = {}): void {
  if (lenis) {
    lenis.scrollTo(top, { immediate, force: true })
    return
  }
  window.scrollTo({ top, behavior: immediate ? 'auto' : 'smooth' })
}

/** Hold the page still (e.g. while a full-screen viewer is open), and let it scroll again. */
export function pauseSmoothScroll(): void {
  lenis?.stop()
}

export function resumeSmoothScroll(): void {
  lenis?.start()
}
