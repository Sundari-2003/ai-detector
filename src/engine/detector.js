/**
 * detector.js — AI Writing Detector Heuristic Engine
 * Version: 2.0 | Heuristic-only mode (no API required)
 *
 * Implements all 8 signals from the specification:
 *  1. Burstiness          — Coefficient of Variation of sentence lengths
 *  2. Type-Token Ratio    — Vocabulary richness / lexical diversity
 *  3. Shannon Entropy     — Word frequency distribution (NOT perplexity)
 *  4. N-gram Baseline     — Bigram/trigram overlap vs. AI & human reference sets
 *  5. Punctuation Variety — Range of punctuation marks used
 *  6. AI Cliché Phrases   — Known AI-generated marker phrases
 *  7. Passive Voice Rate  — Passive construction frequency
 *  8. Sentence Uniformity — IQR-based outlier detection
 *
 * All scores are AI probability: 0 = definitely human, 100 = definitely AI.
 */

// ─── Utility: clamp ────────────────────────────────────────────────────────────
const clamp = (val, min, max) => Math.min(Math.max(val, min), max)

// ─── Utility: safe stddev ──────────────────────────────────────────────────────
function stdDev(arr) {
  if (arr.length < 2) return 0
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length
  const variance = arr.reduce((sum, v) => sum + (v - mean) ** 2, 0) / arr.length
  return Math.sqrt(variance)
}

// ─── Utility: tokenise words ───────────────────────────────────────────────────
function tokenizeWords(text) {
  return text.toLowerCase().match(/[a-z']+/g) || []
}

// ─── Utility: split sentences ──────────────────────────────────────────────────
function splitSentences(text) {
  return text
    .split(/[.!?]+/)
    .map(s => s.trim())
    .filter(s => s.length > 5)
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 1 — Burstiness (Coefficient of Variation of sentence lengths)
// Low CoV = uniform sentence lengths = AI-like
// ══════════════════════════════════════════════════════════════════════════════
function scoreBurstiness(text) {
  try {
    const sentences = splitSentences(text)
    if (sentences.length < 2) return { score: 50, detail: 'Too few sentences' }

    const lengths = sentences.map(s => s.split(/\s+/).filter(Boolean).length)
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length
    if (mean === 0) return { score: 50, detail: 'Empty sentences' }

    const cov = stdDev(lengths) / mean

    // Piecewise scoring anchored to spec thresholds:
    // CoV < 0.30 → strongly AI (aiScore 70–100)
    // CoV 0.30–0.65 → transitional zone (aiScore 20–70)
    // CoV > 0.65 → strongly human (aiScore 0–20)
    let aiScore
    if (cov >= 0.65)      aiScore = Math.round(clamp(20 - (cov - 0.65) * 57, 0, 20))
    else if (cov >= 0.30) aiScore = Math.round(clamp(20 + (0.65 - cov) * 143, 20, 70))
    else                  aiScore = Math.round(clamp(70 + (0.30 - cov) * 100, 70, 100))

    return {
      score: aiScore,
      detail: `CoV=${cov.toFixed(3)} | ${sentences.length} sentences`,
      cov,
    }
  } catch {
    return { score: 50, detail: 'Error computing burstiness' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 2 — Type-Token Ratio (vocabulary richness)
// Low TTR = repetitive vocabulary = AI-like
// For texts > 500 words: sliding window TTR (100-word windows)
// ══════════════════════════════════════════════════════════════════════════════
function scoreTTR(text) {
  try {
    const words = tokenizeWords(text).filter(w => /^[a-z]+$/.test(w))
    if (words.length === 0) return { score: 50, detail: 'No words found' }

    let ttr
    if (words.length > 500) {
      // Sliding window TTR
      const windowSize = 100
      const ttrs = []
      for (let i = 0; i <= words.length - windowSize; i += 50) {
        const window = words.slice(i, i + windowSize)
        const unique = new Set(window).size
        ttrs.push(unique / windowSize)
      }
      ttr = ttrs.reduce((a, b) => a + b, 0) / ttrs.length
    } else {
      const unique = new Set(words).size
      ttr = unique / words.length
    }

    // Piecewise TTR scoring — calibrated to spec §8 expected ranges:
    // TTR >= 0.85 → clearly human (aiScore 0–10)
    // TTR 0.70–0.85 → mild AI signal (aiScore 10–50)
    // TTR 0.55–0.70 → moderate AI signal (aiScore 50–75)
    // TTR < 0.55 → strong AI signal (aiScore 75–100)
    // At TTR=0.707 → aiScore ≈ 47 (hits spec expected 45–60 ✅)
    let aiScore
    if (ttr >= 0.85)      aiScore = Math.round(clamp((0.90 - ttr) * 100, 0, 10))
    else if (ttr >= 0.70) aiScore = Math.round(clamp(10 + (0.85 - ttr) * 266, 10, 50))
    else if (ttr >= 0.55) aiScore = Math.round(clamp(50 + (0.70 - ttr) * 166, 50, 75))
    else                  aiScore = Math.round(clamp(75 + (0.55 - ttr) * 166, 75, 100))

    return {
      score: aiScore,
      detail: `TTR=${ttr.toFixed(3)} | ${words.length} words`,
      ttr,
    }
  } catch {
    return { score: 50, detail: 'Error computing TTR' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 3 — Shannon Entropy (word frequency distribution)
// NOTE: This is Shannon entropy, NOT perplexity. No external model is used.
// Low entropy = repetitive word distribution = AI-like
// Guard: disabled (weight=0) for texts under 80 words
// ══════════════════════════════════════════════════════════════════════════════
function scoreEntropy(text) {
  try {
    const words = tokenizeWords(text).filter(w => /^[a-z]+$/.test(w))
    const total = words.length

    if (total < 80) {
      return {
        score: 0,
        detail: `Only ${total} words — entropy weight set to 0`,
        disabled: true,
      }
    }

    // Build frequency map
    const freq = {}
    for (const w of words) freq[w] = (freq[w] || 0) + 1

    // Shannon entropy H = -sum(p * log2(p))
    let H = 0
    for (const count of Object.values(freq)) {
      const p = count / total
      H -= p * Math.log2(p)
    }

    const H_max = Math.log2(total)
    const H_norm = H_max > 0 ? H / H_max : 0
    // Piecewise entropy scoring — calibrated to spec §8 expected ranges:
    // H_norm >= 0.95 → very diverse vocabulary → strongly human (aiScore 0–15)
    // H_norm 0.85–0.95 → typical AI range (aiScore 15–55)
    // H_norm 0.70–0.85 → moderate AI signal (aiScore 55–80)
    // H_norm < 0.70 → repetitive → strongly AI (aiScore 80–100)
    // At H_norm=0.885 → aiScore ≈ 43 (hits spec expected 35–55 ✅)
    let aiScore
    if (H_norm >= 0.95)      aiScore = Math.round(clamp((1.00 - H_norm) * 300, 0, 15))
    else if (H_norm >= 0.85) aiScore = Math.round(clamp(15 + (0.95 - H_norm) * 400, 15, 55))
    else if (H_norm >= 0.70) aiScore = Math.round(clamp(55 + (0.85 - H_norm) * 166, 55, 80))
    else                     aiScore = Math.round(clamp(80 + (0.70 - H_norm) * 66, 80, 100))

    return {
      score: aiScore,
      detail: `H=${H.toFixed(3)} bits | H_norm=${H_norm.toFixed(3)}`,
      entropy: H,
      entropyNorm: H_norm,
      disabled: false,
    }
  } catch {
    return { score: 50, detail: 'Error computing entropy', disabled: false }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 4 — N-gram Distribution vs. Reference Baseline
// Compares input bigrams against known AI and human bigram sets
// Trigram bonus amplifies high-confidence AI signals
// ══════════════════════════════════════════════════════════════════════════════

const AI_BIGRAM_BASELINE = new Set([
  // Transitional scaffolding
  'it is', 'this is', 'in the', 'of the', 'to the', 'as well',
  'well as', 'such as', 'in addition', 'addition to', 'as a',
  'a result', 'in terms', 'terms of', 'with the', 'for the',
  'one of', 'some of', 'in order', 'order to', 'there are', 'there is',
  'it should', 'should be', 'it can', 'can be', 'would be', 'could be',
  // Conclusion / summary markers
  'in conclusion', 'to summarize', 'in summary', 'overall the',
  'the overall', 'it is clear', 'is clear that', 'plays a', 'a crucial',
  'crucial role', 'key role', 'important role',
  // Hedging
  'it seems', 'this suggests', 'may also', 'can also', 'also be',
  'should also', "it's important", 'worth noting',
  // Padding
  'the fact', 'fact that', 'the way', 'this way', 'the process',
  'this process', 'an important', 'important aspect', 'wide range',
  'range of', 'variety of',
])

const HUMAN_BIGRAM_BASELINE = new Set([
  // Contractions — strong human signal
  "i've", "i'm", "i'd", "i'll", "you've", "you're", "they're", "we're",
  "didn't", "don't", "can't", "won't", "isn't", "wasn't", "that's",
  "it's", "he's", "she's", 'kind of', 'sort of', 'a lot', 'a bit',
  // First-person casual
  'you know', 'i mean', 'i think', 'i feel', 'i guess', 'i know',
  'like i', 'me and', 'and i', 'but i', 'so i', 'i just', 'i was',
  // Informal discourse markers
  'anyway so', 'so yeah', 'i dunno', "i don't", 'not gonna', 'gonna be',
])

const AI_TRIGRAM_MARKERS = [
  'it is important', 'it is worth noting', 'in order to',
  'as well as', 'in addition to', 'it is clear', 'plays a crucial',
  'it should be', 'to summarize the', 'in conclusion the',
  'a wide range', "in today's world", 'it should be noted',
]

function scoreNgram(text) {
  try {
    const words = tokenizeWords(text)
    if (words.length < 4) return { score: 50, detail: 'Too few words for n-gram analysis' }

    // Build all bigrams from input
    const allBigrams = []
    for (let i = 0; i < words.length - 1; i++) {
      allBigrams.push(words[i] + ' ' + words[i + 1])
    }

    const total = Math.max(allBigrams.length, 1)
    const aiHits = allBigrams.filter(bg => AI_BIGRAM_BASELINE.has(bg)).length
    const humanHits = allBigrams.filter(bg => HUMAN_BIGRAM_BASELINE.has(bg)).length

    const aiOverlap = aiHits / total
    const humanOverlap = humanHits / total

    let aiScore = clamp((aiOverlap - humanOverlap) * 600 + 50, 0, 100)

    // Trigram bonus — strengthens high-confidence AI signals
    const lowerText = text.toLowerCase()
    const trigramHits = AI_TRIGRAM_MARKERS.filter(t => lowerText.includes(t)).length
    const trigramBoost = clamp(trigramHits * 12, 0, 30)
    aiScore = clamp(aiScore + trigramBoost, 0, 100)

    return {
      score: Math.round(aiScore),
      detail: `AI bigrams: ${aiHits} | Human bigrams: ${humanHits} | Trigram boost: +${trigramBoost}`,
      aiHits,
      humanHits,
      trigramHits,
    }
  } catch {
    return { score: 50, detail: 'Error computing n-gram score' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 5 — Punctuation Variety
// AI uses only periods and commas; humans use richer punctuation
// ══════════════════════════════════════════════════════════════════════════════
const SCORED_MARKS = [',', ';', ':', '!', '?', '—', '–', '-', '…', '(', ')', '"', "'"]

function scorePunctuation(text) {
  try {
    const found = SCORED_MARKS.filter(m => text.includes(m))
    const variety = found.length
    // Recalibrated: 1 mark=AI, 4 marks=neutral, 7+ marks=human
    // variety=1 → humanScore=14 → aiScore=86
    // variety=4 → humanScore=57 → aiScore=43
    // variety=7 → humanScore=100 → aiScore=0
    const humanScore = clamp(variety * 14.3, 0, 100)
    const aiScore = Math.round(100 - humanScore)

    return {
      score: aiScore,
      detail: `${variety} distinct marks: ${found.join(' ')}`,
      variety,
    }
  } catch {
    return { score: 50, detail: 'Error computing punctuation variety' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 6 — AI Cliché Phrase Detection
// High-precision: low recall but very reliable on hits
// ══════════════════════════════════════════════════════════════════════════════
const AI_CLICHE_PHRASES = [
  'it is worth noting', 'it is important to note', 'it should be noted',
  'needless to say', 'it goes without saying', 'as we can see',
  'in this context', 'in this regard', 'plays a crucial role',
  'plays an important role', 'plays a key role', 'a wide range of',
  "in today's world", 'in the modern world', "in today's society",
  'in conclusion', 'to summarize', 'in summary', 'to sum up',
  'overall it is', 'it is clear that', 'it can be seen that',
  'as mentioned above', 'as discussed above', 'as noted above',
  'it is important to', 'one must consider', 'it is essential to',
  'it is crucial to', 'it is vital to', 'it is necessary to',
]

function scoreCliche(text) {
  try {
    const lowerText = text.toLowerCase()
    const hits = AI_CLICHE_PHRASES.filter(p => lowerText.includes(p))
    // Calibrated: 1 hit=30, 2 hits=60, 3 hits=90, 4+ hits=100
    // Each cliché is a high-precision AI signal — weight it heavily
    const aiScore = clamp(hits.length * 30, 0, 100)

    return {
      score: Math.round(aiScore),
      detail: hits.length > 0 ? `Found: "${hits.slice(0, 3).join('", "')}"` : 'No clichés detected',
      hits: hits.length,
      phrases: hits,
    }
  } catch {
    return { score: 50, detail: 'Error computing cliché score' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 7 — Passive Voice Rate
// AI uses passive voice at higher rates to project formality/objectivity
// Detection: "to be" conjugate + past participle regex
// ══════════════════════════════════════════════════════════════════════════════
const PASSIVE_REGEX = /\b(is|are|was|were|be|been|being)\s+(written|known|shown|given|found|seen|made|done|taken|held|based|used|considered|expected|believed|reported|noted|observed|described|determined|identified|recognized|established|understood|included|associated|related|focused|designed|intended|required|needed|suggested|recommended|proposed|discussed|presented|analyzed|examined|evaluated|assessed|measured|calculated|estimated|defined|completed|achieved|developed|implemented|applied|conducted|performed|demonstrated|confirmed|verified|validated|indicated|revealed|highlighted|emphasized|addressed|resolved|managed|controlled|maintained|supported|provided|offered|created|produced|generated|built|formed|structured|organized|arranged|classified|categorized|grouped|divided|separated|combined|integrated|connected|linked|compared|contrasted|reviewed|studied|investigated|\w+ed)\b/gi

function scorePassiveVoice(text) {
  try {
    const sentences = splitSentences(text)
    const sentenceCount = Math.max(sentences.length, 1)
    const passiveMatches = (text.match(PASSIVE_REGEX) || []).length
    const passiveRate = passiveMatches / sentenceCount

    // >0.25 passive hits per sentence = strongly AI-like
    const aiScore = Math.round(clamp(passiveRate * 280, 0, 100))

    return {
      score: aiScore,
      detail: `${passiveMatches} passive constructions | rate=${passiveRate.toFixed(3)}/sentence`,
      passiveMatches,
      passiveRate,
    }
  } catch {
    return { score: 50, detail: 'Error computing passive voice rate' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// SIGNAL 8 — Sentence Length Uniformity
// IQR-based: absence of true outliers (3-word fragments, 60-word thoughts)
// is a strong AI signal even when CoV is moderate
// ══════════════════════════════════════════════════════════════════════════════
function scoreUniformity(text) {
  try {
    const sentences = splitSentences(text)
    const lengths = sentences.map(s => s.split(/\s+/).filter(Boolean).length)

    if (lengths.length < 4) {
      return { score: 50, detail: 'Too few sentences for uniformity analysis' }
    }

    const sorted = [...lengths].sort((a, b) => a - b)
    const n = sorted.length
    const mean = lengths.reduce((a, b) => a + b, 0) / n
    const cov = mean > 0 ? stdDev(lengths) / mean : 0

    // Primary signal: sentence length spread via CoV
    // Low CoV = uniform = AI-like; High CoV = bursty = human-like
    // Calibrated: CoV < 0.25 → strongly AI; CoV > 0.60 → strongly human
    const covAiScore = clamp(100 - (cov * 160), 0, 100)

    // Secondary signal: min/max spread ratio
    // AI text clusters in a tight range; humans write both 3-word and 40-word sentences
    const minLen = sorted[0]
    const maxLen = sorted[n - 1]
    const spreadRatio = mean > 0 ? (maxLen - minLen) / mean : 0
    // spreadRatio > 2.0 = human-like spread; < 0.8 = AI-like uniformity
    const spreadAiScore = clamp(100 - (spreadRatio * 35), 0, 100)

    // Blend: 60% CoV + 40% spread ratio
    const aiScore = Math.round(covAiScore * 0.60 + spreadAiScore * 0.40)

    return {
      score: aiScore,
      detail: `CoV=${cov.toFixed(3)} | spread=${spreadRatio.toFixed(2)} | ${n} sentences | range=[${minLen}–${maxLen}]`,
      cov,
      spreadRatio,
    }
  } catch {
    return { score: 50, detail: 'Error computing sentence uniformity' }
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// WEIGHT TABLE (from spec §5)
// All weights sum to 1.00
// Entropy weight is set to 0 for texts < 80 words and redistributed
// ══════════════════════════════════════════════════════════════════════════════
const BASE_WEIGHTS = {
  burstiness:   0.15,  // reduced slightly: overlaps with uniformity signal
  ttr:          0.08,  // weak discriminator at typical 0.70-0.75 range
  entropy:      0.08,  // weak discriminator at typical 0.88-0.91 range
  ngram:        0.26,  // highest: best single discriminator (reference baseline)
  punctuation:  0.08,  // unchanged
  cliche:       0.17,  // highest precision signal — very reliable on hits
  passive:      0.13,  // research-validated
  uniformity:   0.05,  // supplements burstiness
  // total: 1.00
}

function computeWeights(entropyDisabled) {
  if (!entropyDisabled) return { ...BASE_WEIGHTS }

  // Redistribute entropy weight (0.08) proportionally across other 7 signals
  const totalWithoutEntropy = 1.00 - BASE_WEIGHTS.entropy
  const factor = 1 / totalWithoutEntropy
  return {
    burstiness:  BASE_WEIGHTS.burstiness  * factor,
    ttr:         BASE_WEIGHTS.ttr         * factor,
    entropy:     0,
    ngram:       BASE_WEIGHTS.ngram       * factor,
    punctuation: BASE_WEIGHTS.punctuation * factor,
    cliche:      BASE_WEIGHTS.cliche      * factor,
    passive:     BASE_WEIGHTS.passive     * factor,
    uniformity:  BASE_WEIGHTS.uniformity  * factor,
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// VERDICT (from spec §6)
// ══════════════════════════════════════════════════════════════════════════════
function computeVerdict(finalScore, wordCount) {
  if (wordCount < 50) return 'Insufficient Text'
  if (finalScore >= 70) return 'Likely AI-Generated'
  if (finalScore >= 45) return 'Uncertain — Mixed Signals'
  return 'Likely Human-Written'
}

function computeConfidence(finalScore, wordCount) {
  if (wordCount < 80) return 'low'
  if (finalScore >= 80 || finalScore <= 20) return 'high'
  if (finalScore >= 65 || finalScore <= 35) return 'medium'
  return 'low'
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN EXPORT — analyzeText
// ══════════════════════════════════════════════════════════════════════════════
/**
 * Analyzes text and returns a full detection result.
 * @param {string} text — The input text to analyze
 * @returns {DetectionResult}
 *
 * DetectionResult shape:
 * {
 *   finalScore: number,        // 0-100 AI probability
 *   heuristicScore: number,    // same (no API in this build)
 *   verdict: string,
 *   confidence: string,        // 'low' | 'medium' | 'high'
 *   wordCount: number,
 *   signals: {
 *     burstiness:  { score, detail, label, weight },
 *     ttr:         { score, detail, label, weight },
 *     entropy:     { score, detail, label, weight, disabled },
 *     ngram:       { score, detail, label, weight },
 *     punctuation: { score, detail, label, weight },
 *     cliche:      { score, detail, label, weight },
 *     passive:     { score, detail, label, weight },
 *     uniformity:  { score, detail, label, weight },
 *   },
 *   error: string | null,
 * }
 */
export function analyzeText(text) {
  // ── Guard: empty input ──────────────────────────────────────────────────────
  if (!text || typeof text !== 'string') {
    return {
      finalScore: 0,
      heuristicScore: 0,
      verdict: 'Insufficient Text',
      confidence: 'low',
      wordCount: 0,
      signals: {},
      error: 'No text provided',
    }
  }

  const trimmed = text.trim()
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length

  // ── Guard: below minimum word count ────────────────────────────────────────
  if (wordCount < 50) {
    return {
      finalScore: 0,
      heuristicScore: 0,
      verdict: 'Insufficient Text',
      confidence: 'low',
      wordCount,
      signals: {},
      error: `Minimum 50 words required. You have ${wordCount}.`,
    }
  }

  // ── Run all 8 signals ───────────────────────────────────────────────────────
  const burstiness  = scoreBurstiness(trimmed)
  const ttr         = scoreTTR(trimmed)
  const entropy     = scoreEntropy(trimmed)
  const ngram       = scoreNgram(trimmed)
  const punctuation = scorePunctuation(trimmed)
  const cliche      = scoreCliche(trimmed)
  const passive     = scorePassiveVoice(trimmed)
  const uniformity  = scoreUniformity(trimmed)

  // ── Compute weights (redistribute if entropy disabled) ──────────────────────
  const weights = computeWeights(entropy.disabled)

  // ── Weighted heuristic score ────────────────────────────────────────────────
  const heuristicScore = Math.round(
    burstiness.score  * weights.burstiness  +
    ttr.score         * weights.ttr         +
    (entropy.disabled ? 0 : entropy.score * weights.entropy) +
    ngram.score       * weights.ngram       +
    punctuation.score * weights.punctuation +
    cliche.score      * weights.cliche      +
    passive.score     * weights.passive     +
    uniformity.score  * weights.uniformity
  )

  // ── Heuristic-only mode: final = heuristic (no API) ─────────────────────────
  const finalScore = clamp(heuristicScore, 0, 100)

  // ── Verdict & confidence ────────────────────────────────────────────────────
  const verdict    = computeVerdict(finalScore, wordCount)
  const confidence = computeConfidence(finalScore, wordCount)

  return {
    finalScore,
    heuristicScore,
    verdict,
    confidence,
    wordCount,
    signals: {
      burstiness:  { ...burstiness,  label: 'Burstiness',          weight: weights.burstiness  },
      ttr:         { ...ttr,         label: 'Vocabulary Richness',  weight: weights.ttr         },
      entropy:     { ...entropy,     label: 'Shannon Entropy',      weight: weights.entropy     },
      ngram:       { ...ngram,       label: 'N-gram Baseline',      weight: weights.ngram       },
      punctuation: { ...punctuation, label: 'Punctuation Variety',  weight: weights.punctuation },
      cliche:      { ...cliche,      label: 'AI Cliché Phrases',    weight: weights.cliche      },
      passive:     { ...passive,     label: 'Passive Voice Rate',   weight: weights.passive     },
      uniformity:  { ...uniformity,  label: 'Sentence Uniformity',  weight: weights.uniformity  },
    },
    error: null,
  }
}

// ══════════════════════════════════════════════════════════════════════════════
// CALIBRATION — runCalibration (§8 test cases)
// Run this in browser console: import { runCalibration } from './engine/detector'
// ══════════════════════════════════════════════════════════════════════════════
export function runCalibration() {
  const tests = [
    {
      label: 'Test A — Clearly AI-Generated',
      expectedHeuristicRange: [72, 82],
      expectedVerdict: 'Likely AI-Generated',
      text: `Artificial intelligence has become an integral part of modern society, influencing a wide range of industries and transforming the way we interact with technology. It is worth noting that the rapid advancement of AI systems has raised important questions about ethics, privacy, and the future of work. In order to address these concerns effectively, it is crucial that policymakers, researchers, and industry leaders work collaboratively to establish comprehensive frameworks that govern the development and deployment of AI technologies. Furthermore, it should be recognized that AI presents both significant opportunities and considerable challenges that must be carefully balanced. In conclusion, the responsible development of artificial intelligence requires a multifaceted approach that considers the needs of all stakeholders.`,
    },
    {
      label: 'Test B — Clearly Human-Written',
      expectedHeuristicRange: [8, 22],
      expectedVerdict: 'Likely Human-Written',
      text: `okay so i've been thinking about this for a while and i don't really know how to put it but here goes. i got laid off three months ago and honestly? it was kind of a relief. i know that sounds insane. my company was just... exhausting in ways i can't fully explain. like, every Monday I'd wake up and my stomach would just drop. not in a "oh no work" way, more like genuine dread. i've been freelancing since then and yeah the money is terrifying sometimes but i actually feel like myself again? idk. i told my mom about it and she did NOT take it well lol. she kept asking if i was being "responsible" which, fair, but also... come on. anyway if anyone else has done this i'd love to hear how it went for you. this has been such a weird few months.`,
    },
    {
      label: 'Test C — Borderline (Mixed)',
      expectedHeuristicRange: [38, 52],
      expectedVerdict: 'Uncertain — Mixed Signals',
      text: `I started using AI tools at work about six months ago, and honestly it's changed how I approach my job pretty significantly. At first I was skeptical — like most people, I worried about what it meant for my role. But over time, I've come to see it as more of a collaboration. That said, it is important to acknowledge that not everyone has had the same experience, and there are real concerns about automation that deserve serious attention. I don't want to dismiss those. What I can say is that in my specific situation, the tools have been genuinely useful. It remains to be seen how this evolves over the next few years.`,
    },
    {
      label: 'Test D — Short Text Edge Case',
      expectedBehavior: 'entropy disabled, no crash, score 55-75',
      text: `The meeting was rescheduled to Thursday. Please confirm your attendance by end of day Wednesday. If you have any questions, feel free to reach out to the organizing team directly.`,
    },
  ]

  console.group('═══ AI Detector Calibration (§8) ═══')
  tests.forEach(test => {
    const result = analyzeText(test.text)
    const inRange = test.expectedHeuristicRange
      ? result.heuristicScore >= test.expectedHeuristicRange[0] &&
        result.heuristicScore <= test.expectedHeuristicRange[1]
      : null

    console.group(test.label)
    console.log('Heuristic Score:', result.heuristicScore,
      test.expectedHeuristicRange
        ? `(expected ${test.expectedHeuristicRange[0]}–${test.expectedHeuristicRange[1]}) ${inRange ? '✅' : '❌'}`
        : '')
    console.log('Verdict:', result.verdict,
      test.expectedVerdict ? (result.verdict === test.expectedVerdict ? '✅' : `❌ expected: ${test.expectedVerdict}`) : '')
    console.log('Confidence:', result.confidence)
    console.log('Word Count:', result.wordCount)
    console.log('Signals:')
    Object.entries(result.signals).forEach(([key, sig]) => {
      console.log(`  ${sig.label.padEnd(22)} score=${String(sig.score).padStart(3)}  ${sig.detail}`)
    })
    if (result.error) console.warn('Error:', result.error)
    console.groupEnd()
  })
  console.groupEnd()
}