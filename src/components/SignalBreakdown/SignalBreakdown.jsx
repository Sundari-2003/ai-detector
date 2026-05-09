import styles from './SignalBreakdown.module.css'

const SIGNAL_ORDER = [
  'ngram', 'cliche', 'burstiness', 'passive',
  'punctuation', 'uniformity', 'ttr', 'entropy',
]

export default function SignalBreakdown({ signals }) {
  if (!signals || Object.keys(signals).length === 0) return null

  return (
    <div className={styles.wrapper}>
      <h3 className={styles.heading}>SIGNAL BREAKDOWN</h3>
      <div className={styles.list}>
        {SIGNAL_ORDER.map(key => {
          const sig = signals[key]
          if (!sig) return null
          const isDisabled = sig.disabled
          const score = isDisabled ? 0 : sig.score
          const barColor = score >= 70 ? 'var(--red)'
                         : score >= 45 ? 'var(--yellow)'
                         : 'var(--green)'

          return (
            <div key={key} className={styles.row}>
              <div className={styles.labelRow}>
                <span className={styles.label}>{sig.label}</span>
                <span className={styles.score} style={{ color: barColor }}>
                  {isDisabled ? 'N/A' : `${score}`}
                </span>
              </div>
              <div className={styles.track}>
                <div
                  className={styles.bar}
                  style={{
                    width: isDisabled ? '0%' : `${score}%`,
                    background: barColor,
                  }}
                />
              </div>
              <p className={styles.detail}>{sig.detail}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}