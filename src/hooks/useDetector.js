/**
 * useDetector.js — State Machine Hook
 *
 * States: IDLE → ANALYZING → RESULT → IDLE
 *
 * In heuristic-only mode (no API key), ANALYZING runs synchronously
 * but uses a small async delay to show the loading UI steps.
 *
 * State shape:
 * {
 *   phase: 'IDLE' | 'ANALYZING' | 'RESULT' | 'ERROR',
 *   result: DetectionResult | null,
 *   progress: { step: number, label: string },
 *   error: string | null,
 * }
 */

import { useReducer, useCallback, useRef } from 'react'
import { analyzeText } from '../engine/detector'

// ─── Constants ─────────────────────────────────────────────────────────────────
const PHASES = {
  IDLE:      'IDLE',
  ANALYZING: 'ANALYZING',
  RESULT:    'RESULT',
  ERROR:     'ERROR',
}

const PROGRESS_STEPS = [
  { step: 1, label: 'Running heuristic signals…' },
  { step: 2, label: 'Computing entropy & n-grams…' },
  { step: 3, label: 'Fusing signal scores…' },
  { step: 4, label: 'Generating verdict…' },
]

// ─── Reducer ───────────────────────────────────────────────────────────────────
const initialState = {
  phase:    PHASES.IDLE,
  result:   null,
  progress: PROGRESS_STEPS[0],
  error:    null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'START_ANALYSIS':
      return {
        ...initialState,
        phase:    PHASES.ANALYZING,
        progress: PROGRESS_STEPS[0],
      }

    case 'SET_PROGRESS':
      return {
        ...state,
        progress: action.payload,
      }

    case 'ANALYSIS_COMPLETE':
      return {
        ...state,
        phase:  PHASES.RESULT,
        result: action.payload,
        error:  null,
      }

    case 'ANALYSIS_ERROR':
      return {
        ...state,
        phase:  PHASES.ERROR,
        error:  action.payload,
        result: null,
      }

    case 'RESET':
      return { ...initialState }

    default:
      return state
  }
}

// ─── Hook ──────────────────────────────────────────────────────────────────────
export function useDetector() {
  const [state, dispatch] = useReducer(reducer, initialState)

  // Track in-flight analysis so we can cancel on reset
  const abortRef = useRef(false)

  const analyze = useCallback(async (text) => {
    // Guard: must have text
    if (!text || !text.trim()) return

    abortRef.current = false
    dispatch({ type: 'START_ANALYSIS' })

    try {
      // Step 1 — signal computation (shown immediately)
      dispatch({ type: 'SET_PROGRESS', payload: PROGRESS_STEPS[0] })
      await delay(300)
      if (abortRef.current) return

      // Step 2 — entropy & n-grams
      dispatch({ type: 'SET_PROGRESS', payload: PROGRESS_STEPS[1] })
      await delay(350)
      if (abortRef.current) return

      // ── Run the heuristic engine (synchronous, pure JS) ─────────────────────
      // We run it here rather than in step 1 so the UI has time to render
      // the loading state before the main thread is briefly busy.
      const result = analyzeText(text)

      // Guard: engine returned an error (e.g. insufficient words)
      if (result.error && result.wordCount < 50) {
        dispatch({ type: 'ANALYSIS_ERROR', payload: result.error })
        return
      }

      // Step 3 — score fusion
      dispatch({ type: 'SET_PROGRESS', payload: PROGRESS_STEPS[2] })
      await delay(300)
      if (abortRef.current) return

      // Step 4 — verdict
      dispatch({ type: 'SET_PROGRESS', payload: PROGRESS_STEPS[3] })
      await delay(250)
      if (abortRef.current) return

      // ── Done ────────────────────────────────────────────────────────────────
      dispatch({ type: 'ANALYSIS_COMPLETE', payload: result })

    } catch (err) {
      // Catch any unexpected engine error — never show a blank screen
      console.error('[useDetector] Unexpected error:', err)
      dispatch({
        type:    'ANALYSIS_ERROR',
        payload: err?.message || 'An unexpected error occurred. Please try again.',
      })
    }
  }, [])

  const reset = useCallback(() => {
    abortRef.current = true   // cancel any in-flight analysis
    dispatch({ type: 'RESET' })
  }, [])

  return {
    // State
    phase:      state.phase,
    result:     state.result,
    progress:   state.progress,
    error:      state.error,

    // Derived booleans for convenient conditional rendering
    isIdle:      state.phase === PHASES.IDLE,
    isAnalyzing: state.phase === PHASES.ANALYZING,
    isResult:    state.phase === PHASES.RESULT,
    isError:     state.phase === PHASES.ERROR,

    // Actions
    analyze,
    reset,

    // Constants exposed for components
    PHASES,
    PROGRESS_STEPS,
  }
}

// ─── Utility ───────────────────────────────────────────────────────────────────
function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}