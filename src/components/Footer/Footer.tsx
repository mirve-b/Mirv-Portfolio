import { useCallback, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { ScrollPfp } from '../ScrollPfp'
import { useIsMobile } from '../../lib/useIsMobile'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { ContactOverlay } from './ContactOverlay'
import { SOCIAL_LINKS } from './constants'
import styles from './Footer.module.css'
import { scrollPageTo } from '../../lib/smoothScroll'

const EASE = [0.16, 1, 0.3, 1] as const

/** The sign-off: a hairline spec strip like the expertise pages', one line and one button (it slides
    the contact sheet down over the page) and a quiet bottom bar
    with the links. */
export function Footer({
  scrollPfpEnabled = true,
  scrollPfpKey = 'default',
}: {
  scrollPfpEnabled?: boolean
  /** Remount ScrollPfp on route changes so a previous reveal can't flash. */
  scrollPfpKey?: string
}) {
  const footerRef = useRef<HTMLElement>(null)
  const isMobile = useIsMobile()
  const reduced = useReducedMotion()
  const [asking, setAsking] = useState(false)
  const closeAsk = useCallback(() => setAsking(false), [])

  const pfp = scrollPfpEnabled ? (
    <ScrollPfp key={`${scrollPfpKey}-${isMobile ? 'm' : 'd'}`} zoneRef={footerRef} />
  ) : null

  const year = new Date().getFullYear()

  return (
    <footer ref={footerRef} className={styles.footer} aria-labelledby="footer-heading">
      <motion.div
        className={styles.sheet}
        initial={reduced ? false : { opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-8% 0px' }}
        transition={{ duration: 1, ease: EASE }}
      >
        <span className={styles.rule} aria-hidden="true" />
        <header className={styles.sheetHead}>
          <span className={styles.cross} aria-hidden="true" />
          <span>Contact / Say hello</span>
          <span className={styles.sheetHeadMid}>Designer × Engineer</span>
          <span>MRV-HELLO</span>
          <span className={styles.cross} aria-hidden="true" />
        </header>

        <div className={styles.lead}>
          <h2 id="footer-heading" className={styles.line}>
            Tell me about the idea you <em>can&apos;t stop</em> thinking about.
          </h2>
          <button type="button" className={styles.create} onClick={() => setAsking(true)} aria-haspopup="dialog">
            <span>Let&apos;s create</span>
            <span className={styles.createArrow} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>
      </motion.div>

      <ContactOverlay open={asking} onClose={closeAsk} />

      {/* Desktop: the mascot is pinned to the screen's bottom edge, rising into the space under the line */}
      {!isMobile ? pfp : null}

      <div className={styles.bottomBar}>
        {/* Mobile: the mascot stands on this bar's top hairline, behind its black plate */}
        {isMobile && pfp ? <div className={styles.mobilePfpRail}>{pfp}</div> : null}
        <span>© {year} MIRVÉ</span>
        <ul className={styles.links} aria-label="Elsewhere">
          {SOCIAL_LINKS.map(({ id, label, href }) => (
            <li key={id}>
              <a href={href} target="_blank" rel="noopener noreferrer">
                {label}
              </a>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className={styles.toTop}
          onClick={() => scrollPageTo(0, { immediate: reduced })}
        >
          Back to top ↑
        </button>
      </div>

    </footer>
  )
}
