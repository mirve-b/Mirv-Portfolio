import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { NowPlaying } from '../NowPlaying'
import type { ExpertiseCategory } from '../../lib/pageNavigation'
import styles from './Navbar.module.css'

type NavbarProps = {
  isHome: boolean
  /** The work page being viewed, underlined in the bar. */
  activeCategory?: ExpertiseCategory
  onNavigateHome: () => void
  onSelectCategory: (category: ExpertiseCategory) => void
}

const LINKS: { label: string; category: ExpertiseCategory }[] = [
  { label: 'Art', category: 'art' },
  { label: 'Development', category: 'development' },
  { label: 'Design', category: 'ui-ux' },
]

/**
 * How many px of scrolling ago the hero's MIRVÉ Portfolio wordmark left the screen (negative
 * while it's still showing). On phones it simply scrolls off the top. On larger screens the hero
 * is pinned and the wordmark fades out instead, gone at 40% of the hero's scroll.
 */
function wordmarkGoneBy(): number {
  const logo = document.querySelector<HTMLElement>('[data-hero-logo]')
  const hero = logo?.closest('section')
  if (!logo || !hero) return window.scrollY - window.innerHeight * 0.35
  if (hero.hasAttribute('data-still')) return -logo.getBoundingClientRect().bottom
  const pin = hero.firstElementChild as HTMLElement | null
  const travel = hero.offsetHeight - (pin?.offsetHeight ?? 0)
  return -hero.getBoundingClientRect().top - travel * 0.4
}

export function Navbar({ isHome, activeCategory, onNavigateHome, onSelectCategory }: NavbarProps) {
  // Off the home page the bar is always there. On the home page it glides down (slowly, on its own)
  // the moment the MIRVÉ Portfolio wordmark is gone, and back up once it's showing again.
  const alwaysShown = !isHome
  const barRef = useRef<HTMLDivElement>(null)
  const [barShown, setBarShown] = useState(alwaysShown)
  useEffect(() => {
    if (alwaysShown) {
      setBarShown(true)
      return
    }
    // checked at most once per frame, and React only hears about it when it actually flips
    let frame = 0
    let shown: boolean | null = null
    const update = () => {
      frame = 0
      const next = wordmarkGoneBy() > 0
      if (next === shown) return
      shown = next
      // start the slide in this same frame, without waiting for React to re-render
      const bar = barRef.current
      if (bar) {
        if (next) bar.setAttribute('data-shown', '')
        else bar.removeAttribute('data-shown')
      }
      setBarShown(next)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [alwaysShown])

  const handleBrandClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault()
      if (isHome) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      onNavigateHome()
    },
    [isHome, onNavigateHome],
  )

  return (
    <header className={styles.navbar}>
      <div ref={barRef} className={styles.topBar} data-shown={barShown ? '' : undefined} aria-hidden={!barShown}>
        <a href="/" className={styles.barBrand} onClick={handleBrandClick} tabIndex={barShown ? 0 : -1}>
          <span className={styles.barMark}>MIRVÉ</span>
          <span className={styles.barRule} aria-hidden="true" />
          <span className={styles.barRole}>Designer × Engineer</span>
        </a>
        <nav className={styles.barLinks} aria-label="Work">
          {LINKS.map((link) => (
            <button
              key={link.category}
              type="button"
              className={styles.barLink}
              data-active={activeCategory === link.category ? '' : undefined}
              aria-current={activeCategory === link.category ? 'page' : undefined}
              onClick={() => {
                if (activeCategory === link.category) window.scrollTo({ top: 0, behavior: 'smooth' })
                else onSelectCategory(link.category)
              }}
              tabIndex={barShown ? 0 : -1}
            >
              {link.label}
            </button>
          ))}
        </nav>
      </div>

      <div className={styles.container}>
        <div className={styles.nowPlayingWrap}>
          <NowPlaying />
        </div>
      </div>

    </header>
  )
}
