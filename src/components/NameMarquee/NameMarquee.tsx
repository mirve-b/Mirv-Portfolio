import styles from './NameMarquee.module.css'

const NAMES = Array.from({ length: 16 }, () => 'MIRVÉ')

/**
 * Two strips of tape crossing the page: cream polka dots, and a black one printed with the
 * name. They stay still, on every device.
 */
export function NameMarquee() {
  return (
    <section className={styles.section} aria-hidden="true">
      <div className={styles.polka}>
        <div className={styles.dots} />
      </div>
      <div className={styles.nameTape}>
        <div className={styles.track}>
          {[0, 1].map((copy) => (
            <div className={styles.copy} key={copy}>
              {NAMES.map((word, i) => (
                <span key={i} className={styles.word}>
                  {word}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
