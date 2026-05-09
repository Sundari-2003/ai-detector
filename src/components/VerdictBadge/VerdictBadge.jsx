import styles from './VerdictBadge.module.css'

const VERDICT_CONFIG = {
  'Likely AI-Generated':      { cls: 'ai',      icon: '⬡', short: 'AI' },
  'Uncertain — Mixed Signals':{ cls: 'mixed',   icon: '◈', short: '?' },
  'Likely Human-Written':     { cls: 'human',   icon: '◎', short: 'H' },
  'Insufficient Text':        { cls: 'neutral', icon: '○', short: '—' },
}

export default function VerdictBadge({ verdict, confidence, finalScore }) {
  const cfg = VERDICT_CONFIG[verdict] || VERDICT_CONFIG['Insufficient Text']

  return (
    <div className={`${styles.badge} ${styles[cfg.cls]}`}>
      <span className={styles.icon}>{cfg.icon}</span>
      <div className={styles.text}>
        <span className={styles.verdict}>{verdict}</span>
        <span className={styles.meta}>
          {finalScore}% AI probability · confidence: {confidence}
        </span>
      </div>
    </div>
  )
}