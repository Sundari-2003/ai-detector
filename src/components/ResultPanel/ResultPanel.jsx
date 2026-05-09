import styles from './ResultPanel.module.css'
import VerdictBadge from '../VerdictBadge/VerdictBadge'
import ScoreGauge from '../ScoreGauge/ScoreGauge'
import SignalBreakdown from '../SignalBreakdown/SignalBreakdown'

export default function ResultPanel({ result, onReset }) {
  if (!result) return null

  const { finalScore, heuristicScore, verdict, confidence, wordCount, signals } = result

  return (
    <div className={styles.panel}>

      {/* Top: gauge + verdict */}
      <div className={styles.top}>
        <ScoreGauge score={finalScore} />
        <div className={styles.topRight}>
          <VerdictBadge
            verdict={verdict}
            confidence={confidence}
            finalScore={finalScore}
          />
          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>SCORE</span>
              <span className={styles.metaValue}>{heuristicScore}%</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>WORDS</span>
              <span className={styles.metaValue}>{wordCount}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>CONFIDENCE</span>
              <span className={styles.metaValue}>{confidence}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>SIGNALS</span>
              <span className={styles.metaValue}>8</span>
            </div>
          </div>
        </div>
      </div>

      {/* Signal breakdown */}
      <SignalBreakdown signals={signals} />

      {/* Reset */}
      <button className={styles.resetBtn} onClick={onReset}>
        ↩ Analyze another text
      </button>
    </div>
  )
}

// import styles from './ResultPanel.module.css'
// import VerdictBadge from '../VerdictBadge/VerdictBadge'
// import ScoreGauge from '../ScoreGauge/ScoreGauge'
// import SignalBreakdown from '../SignalBreakdown/SignalBreakdown'

// export default function ResultPanel({ result, onReset }) {
//   if (!result) return null

//   const { finalScore, heuristicScore, verdict, confidence, wordCount, signals } = result

//   return (
//     <div className={styles.panel}>

//       {/* Top: gauge + verdict side by side */}
//       <div className={styles.top}>
//         <ScoreGauge score={finalScore} />
//         <div className={styles.topRight}>
//           <VerdictBadge
//             verdict={verdict}
//             confidence={confidence}
//             finalScore={finalScore}
//           />
//           <div className={styles.metaGrid}>
//             <div className={styles.metaItem}>
//               <span className={styles.metaLabel}>HEURISTIC</span>
//               <span className={styles.metaValue}>{heuristicScore}%</span>
//             </div>
//             <div className={styles.metaItem}>
//               <span className={styles.metaLabel}>SEMANTIC</span>
//               <span className={styles.metaValue} style={{ color: 'var(--text-dim)' }}>N/A</span>
//             </div>
//             <div className={styles.metaItem}>
//               <span className={styles.metaLabel}>WORDS</span>
//               <span className={styles.metaValue}>{wordCount}</span>
//             </div>
//             <div className={styles.metaItem}>
//               <span className={styles.metaLabel}>CONFIDENCE</span>
//               <span className={styles.metaValue}>{confidence}</span>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* API banner */}
//       <div className={styles.apiBanner}>
//         ◈ Semantic analysis not configured — heuristic result only.
//         Add <code>VITE_ANTHROPIC_API_KEY</code> to <code>.env</code> for full hybrid scoring.
//       </div>

//       {/* Signal breakdown */}
//       <SignalBreakdown signals={signals} />

//       {/* Reset */}
//       <button className={styles.resetBtn} onClick={onReset}>
//         ↩ Analyze another text
//       </button>
//     </div>
//   )
// }