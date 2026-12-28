import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { pauseSmoothScroll, resumeSmoothScroll } from '../../lib/smoothScroll'
import { useReducedMotion } from '../../lib/useReducedMotion'
import { WEB3FORMS_ACCESS_KEY } from './constants'
import styles from './ContactOverlay.module.css'

/* "Let's create" opens this: a sheet that slides down from the top and takes the whole screen, on the
   same hairline grid as the expertise pages. Three questions, one at a time: a name, an email to
   write back to, and a big open field for whatever's on their mind. */

type Status = 'idle' | 'sending' | 'sent' | 'error'
const EASE = [0.16, 1, 0.3, 1] as const
const TOTAL = 3
const pad = (n: number) => String(n).padStart(2, '0')
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ContactOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [dir, setDir] = useState(1)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)
  const botRef = useRef<HTMLInputElement>(null)
  const fieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null)
  const first = name.trim().split(/\s+/)[0] ?? ''

  // the page stays put underneath while it's open
  useEffect(() => {
    if (!open) return
    pauseSmoothScroll()
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => {
      document.documentElement.style.overflow = prev
      resumeSmoothScroll()
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  // a fresh start each time it opens, unless it was left mid-way
  useEffect(() => {
    if (open && status === 'sent') {
      setStep(0); setName(''); setEmail(''); setMessage(''); setStatus('idle'); setTouched(false)
    }
  }, [open])

  // the cursor waits in the field, once the sheet has landed
  useEffect(() => {
    if (!open || status === 'sent') return
    const id = window.setTimeout(() => fieldRef.current?.focus({ preventScroll: true }), reduced ? 50 : 650)
    return () => window.clearTimeout(id)
  }, [open, step, status, reduced])

  const valid = [name.trim().length > 0, EMAIL_RE.test(email.trim()), message.trim().length > 0]
  const canNext = valid[step]

  function go(to: number) {
    setTouched(false); setDir(to > step ? 1 : -1); setStep(to)
  }

  function next() {
    if (!canNext) { setTouched(true); return }
    if (step < TOTAL - 1) go(step + 1)
    else void send()
  }

  async function send() {
    if (status === 'sending') return
    if (!WEB3FORMS_ACCESS_KEY) { setStatus('error'); setError('Could not send right now. Try the email instead.'); return }
    setStatus('sending'); setError('')
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_ACCESS_KEY,
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          botcheck: botRef.current?.checked ? 'on' : '',
          subject: `New idea from ${name.trim()} · MIRVÉ portfolio`,
        }),
      })
      const out = (await res.json()) as { success?: boolean; message?: string }
      if (!res.ok || !out.success) throw new Error(out.message ?? 'Something went wrong.')
      setStatus('sent')
    } catch (err) {
      setStatus('error'); setError(err instanceof Error ? err.message : 'Could not send.')
    }
  }

  function onSubmit(e: FormEvent) { e.preventDefault(); next() }

  const QUESTIONS = [
    { q: 'What should I call you?', hint: 'Your name' },
    { q: first ? `Nice to meet you, ${first}. Where can I write back?` : 'Where can I write back?', hint: 'Your email' },
    { q: "What's on your mind?", hint: 'The idea' },
  ]
  const HELP = ['Enter ↵ to continue', 'Enter ↵ to continue', '⌘ / Ctrl + Enter ↵ to send']
  const WHY = ['Just a name. First is fine.', "That's an email I can't write to yet.", 'Even a few words will do.']

  const slide = {
    initial: (d: number) => ({ opacity: 0, y: d * 40 }),
    animate: { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
    exit: (d: number) => ({ opacity: 0, y: d * -30, transition: { duration: 0.3, ease: EASE } }),
  }

  if (typeof document === 'undefined') return null

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className={styles.overlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-q"
          initial={reduced ? { opacity: 0 } : { y: '-100%' }}
          animate={reduced ? { opacity: 1 } : { y: '0%' }}
          exit={reduced ? { opacity: 0 } : { y: '-100%' }}
          transition={{ duration: reduced ? 0.2 : 0.85, ease: EASE }}
          data-lenis-prevent
        >
          <div className={styles.sheet}>
            <span className={styles.rule} aria-hidden="true" />
            <header className={styles.head}>
              <span className={styles.cross} aria-hidden="true" />
              <span>Contact / {status === 'sent' ? 'Sent' : `${pad(step + 1)} — ${pad(TOTAL)}`}</span>
              <span className={styles.track} aria-hidden="true">
                <motion.i animate={{ scaleX: status === 'sent' ? 1 : (step + 1) / TOTAL }} transition={{ duration: 0.7, ease: EASE }} />
              </span>
              <button type="button" className={styles.close} onClick={onClose}>
                Close <span aria-hidden="true">✕</span>
              </button>
              <span className={styles.cross} aria-hidden="true" />
            </header>

            <div className={styles.cell}>
              <span className={styles.corner} data-pos="tl" aria-hidden="true" />
              <span className={styles.corner} data-pos="tr" aria-hidden="true" />
              <span className={styles.corner} data-pos="bl" aria-hidden="true" />
              <span className={styles.corner} data-pos="br" aria-hidden="true" />

              {status === 'sent' ? (
                <motion.div className={styles.body} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }} role="status">
                  <p className={styles.num}>✓</p>
                  <h2 id="contact-q" className={styles.q}>
                    Got it, {first}. <em>I&apos;ll write back</em> within two days.
                  </h2>
                  <div className={styles.nav}>
                    <span />
                    <button type="button" className={styles.next} onClick={onClose}>
                      <span>Back to the site</span>
                      <span className={styles.ring} aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </span>
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form className={styles.body} onSubmit={onSubmit} noValidate>
                  <input ref={botRef} type="checkbox" name="botcheck" tabIndex={-1} autoComplete="off" className={styles.honeypot} aria-hidden="true" />
                  <AnimatePresence mode="wait" custom={dir} initial={false}>
                    <motion.div key={step} className={styles.step} custom={dir} variants={slide} initial="initial" animate="animate" exit="exit">
                      <p className={styles.num}>{pad(step + 1)}</p>
                      <h2 id="contact-q" className={styles.q}>{QUESTIONS[step].q}</h2>
                      {step === 0 ? (
                        <input
                          ref={(el) => { fieldRef.current = el }}
                          className={styles.input}
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          autoComplete="name"
                          placeholder="Type your name"
                          aria-label={QUESTIONS[0].hint}
                        />
                      ) : step === 1 ? (
                        <input
                          ref={(el) => { fieldRef.current = el }}
                          className={styles.input}
                          type="email"
                          inputMode="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          autoComplete="email"
                          placeholder="you@email.com"
                          aria-label={QUESTIONS[1].hint}
                        />
                      ) : (
                        <textarea
                          ref={(el) => { fieldRef.current = el }}
                          className={styles.textarea}
                          value={message}
                          onChange={(e) => setMessage(e.target.value)}
                          onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); next() } }}
                          placeholder="Bark it all out. Half-formed is perfect: what it is, who it's for, what it should feel like…"
                          aria-label={QUESTIONS[2].hint}
                        />
                      )}
                      <p className={`${styles.help} ${touched && !canNext ? styles.helpWarn : ''}`} aria-live="polite">
                        {touched && !canNext ? WHY[step] : HELP[step]}
                      </p>
                    </motion.div>
                  </AnimatePresence>

                  <div className={styles.nav}>
                    {step > 0 ? (
                      <button type="button" className={styles.back} onClick={() => go(step - 1)}>← Back</button>
                    ) : <span />}
                    <button type="submit" className={styles.next} disabled={status === 'sending'} data-ready={canNext ? '' : undefined}>
                      <span>{step < TOTAL - 1 ? 'Next' : status === 'sending' ? 'Sending…' : 'Send it'}</span>
                      <span className={styles.ring} aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                      </span>
                    </button>
                  </div>
                  {status === 'error' ? <p className={`${styles.help} ${styles.helpWarn}`} role="alert">{error}</p> : null}
                </form>
              )}
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  )
}
