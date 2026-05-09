import styles from './Header.module.css'

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.logo}>
        <span className={styles.diamond}>◆</span>
        <span className={styles.title}>AI DETECTOR</span>
      </div>
      <p className={styles.subtitle}>8-signal heuristic analysis · heuristic-only mode</p>
    </header>
  )
}