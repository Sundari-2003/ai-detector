import { useState } from 'react'
import styles from './CalibrationPanel.module.css'
import { TEST_CASES } from '../../constants/testCases'
import { analyzeText } from '../../engine/detector'

export default function CalibrationPanel({ onLoadTest }) {
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState({})

  function runAll() {
    const out = {}
    TEST_CASES.forEach(tc => {
      out[tc.id] = analyzeText(tc.text)
    })
    setResults(out)
  }

  return (
    <div className={styles.wrapper}>
      <button className={styles.toggle} onClick={() => setOpen(o => !o)}>
        {open ? '▲' : '▼'} CALIBRATION TESTS
      </button>

      {open && (
        <div className={styles.body}>
          <div className={styles.actions}>
            <button className={styles.runBtn} onClick={runAll}>Run all 4 tests</button>
            <span className={styles.hint}>§8 calibration suite</span>
          </div>

          <div className={styles.cases}>
            {TEST_CASES.map(tc => {
              const r = results[tc.id]
              const inRange = r && tc.expectedRange
                ? r.heuristicScore >= tc.expectedRange[0] && r.heuristicScore <= tc.expectedRange[1]
                : null
              const verdictOk = r ? r.verdict === tc.expectedVerdict : null

              return (
                <div key={tc.id} className={styles.case}>
                  <div className={styles.caseHeader}>
                    <span className={styles.caseId}>TEST {tc.id}</span>
                    <span className={styles.caseLabel}>{tc.label.replace(/Test [A-D] — /, '')}</span>
                    <button
                      className={styles.loadBtn}
                      onClick={() => onLoadTest(tc.text)}
                    >
                      Load ↗
                    </button>
                  </div>
                  <p className={styles.caseDesc}>{tc.description}</p>

                  {r && (
                    <div className={styles.caseResult}>
                      <span className={inRange ? styles.pass : styles.fail}>
                        {inRange === null ? '—' : inRange ? '✅' : '❌'} Score: {r.heuristicScore}
                        {tc.expectedRange ? ` (exp ${tc.expectedRange[0]}–${tc.expectedRange[1]})` : ''}
                      </span>
                      <span className={verdictOk ? styles.pass : styles.fail}>
                        {verdictOk ? '✅' : '❌'} {r.verdict}
                      </span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}