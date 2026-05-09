import styles from './ScoreGauge.module.css'

export default function ScoreGauge({ score }) {
  // SVG arc math
  const R = 54
  const CX = 64
  const CY = 64
  const circumference = Math.PI * R  // half-circle arc
  const progress = (score / 100) * circumference

  // Color interpolation based on score
  const color = score >= 70 ? 'var(--red)'
              : score >= 45 ? 'var(--yellow)'
              : 'var(--green)'

  return (
    <div className={styles.wrapper}>
      <svg viewBox="0 0 128 80" className={styles.svg} aria-label={`Score: ${score}%`}>
        {/* Track */}
        <path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke="var(--border)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d={`M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${circumference - progress}`}
          className={styles.fill}
        />
        {/* Score label */}
        <text x={CX} y={CY - 6} textAnchor="middle" className={styles.scoreText}>
          {score}
        </text>
        <text x={CX} y={CY + 10} textAnchor="middle" className={styles.pctText}>
          % AI
        </text>
        {/* Min/max labels */}
        <text x={CX - R} y={CY + 18} textAnchor="middle" className={styles.axisLabel}>0</text>
        <text x={CX + R} y={CY + 18} textAnchor="middle" className={styles.axisLabel}>100</text>
      </svg>
    </div>
  )
}