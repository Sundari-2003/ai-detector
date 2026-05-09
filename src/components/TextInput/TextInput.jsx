import styles from './TextInput.module.css'

export default function TextInput({ value, onChange, disabled }) {
  const wordCount = value.trim() ? value.trim().split(/\s+/).filter(Boolean).length : 0
  const ready = wordCount >= 50
  const pct = Math.min((wordCount / 50) * 100, 100)

  return (
    <div className={styles.wrapper}>
      <div className={styles.topBar}>
        <label className={styles.label} htmlFor="text-input">
          PASTE OR TYPE TEXT
        </label>
        <span className={`${styles.wordCount} ${ready ? styles.ready : ''}`}>
          {wordCount} / 50 words min
        </span>
      </div>

      <textarea
        id="text-input"
        className={styles.textarea}
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        placeholder="Paste any text here — an essay, email, article, blog post, or social media caption. Minimum 50 words required for analysis."
        spellCheck={false}
      />

      {/* Progress bar toward 50 words */}
      <div className={styles.progressTrack}>
        <div
          className={`${styles.progressFill} ${ready ? styles.progressDone : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {!ready && wordCount > 0 && (
        <p className={styles.hint}>
          {50 - wordCount} more word{50 - wordCount !== 1 ? 's' : ''} needed
        </p>
      )}
    </div>
  )
}