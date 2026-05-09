import { useState } from 'react'
import styles from './App.module.css'
import { useDetector } from './hooks/useDetector'
import Header from './components/Header/Header'
import TextInput from './components/TextInput/TextInput'
import ResultPanel from './components/ResultPanel/ResultPanel'
import CalibrationPanel from './components/CalibrationPanel/CalibrationPanel'

export default function App() {
  const [text, setText] = useState('')
  const { result, progress, error, isAnalyzing, isResult, analyze, reset } = useDetector()

  const wordCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0
  const canAnalyze = wordCount >= 50 && !isAnalyzing

  function handleAnalyze() {
    if (canAnalyze) analyze(text)
  }

  function handleReset() {
    reset()
    setText('')
  }

  function handleLoadTest(testText) {
    reset()
    setText(testText)
  }

  return (
    <div className={styles.app}>
      <Header />
      <main className={styles.main}>
        <div className={styles.container}>

          {!isResult && (
            <>
              <TextInput value={text} onChange={setText} disabled={isAnalyzing} />

              <button
                className={styles.analyzeBtn}
                onClick={handleAnalyze}
                disabled={!canAnalyze}
              >
                {isAnalyzing ? (
                  <span className={styles.analyzing}>
                    <span className={styles.spinner}>◆</span>
                    {progress.label}
                  </span>
                ) : 'ANALYZE TEXT →'}
              </button>

              {isAnalyzing && (
                <div className={styles.steps}>
                  {[1, 2, 3, 4].map(n => (
                    <div key={n} className={`${styles.step} ${n <= progress.step ? styles.stepDone : ''}`}>
                      <span className={styles.stepDot} />
                      <span className={styles.stepNum}>{n}</span>
                    </div>
                  ))}
                </div>
              )}

              {error && <div className={styles.errorBox}>⚠ {error}</div>}

              <CalibrationPanel onLoadTest={handleLoadTest} />
            </>
          )}

          {isResult && <ResultPanel result={result} onReset={handleReset} />}

        </div>
      </main>
    </div>
  )
}