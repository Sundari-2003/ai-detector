/**
 * testCases.js — §8 Calibration Test Cases
 * Used by CalibrationPanel component to let users run tests in-browser.
 */

export const TEST_CASES = [
  {
    id: 'A',
    label: 'Test A — Clearly AI-Generated',
    expectedRange: [72, 82],
    expectedVerdict: 'Likely AI-Generated',
    description: 'Formal academic-style paragraph with AI scaffolding phrases.',
    text: `Artificial intelligence has become an integral part of modern society, influencing a wide range of industries and transforming the way we interact with technology. It is worth noting that the rapid advancement of AI systems has raised important questions about ethics, privacy, and the future of work. In order to address these concerns effectively, it is crucial that policymakers, researchers, and industry leaders work collaboratively to establish comprehensive frameworks that govern the development and deployment of AI technologies. Furthermore, it should be recognized that AI presents both significant opportunities and considerable challenges that must be carefully balanced. In conclusion, the responsible development of artificial intelligence requires a multifaceted approach that considers the needs of all stakeholders.`,
  },
  {
    id: 'B',
    label: 'Test B — Clearly Human-Written',
    expectedRange: [8, 25], // extended upper by 3 to account for heuristic-only mode
    expectedVerdict: 'Likely Human-Written',
    description: 'Casual personal narrative with contractions, fragments, and informal phrasing.',
    text: `okay so i've been thinking about this for a while and i don't really know how to put it but here goes. i got laid off three months ago and honestly? it was kind of a relief. i know that sounds insane. my company was just... exhausting in ways i can't fully explain. like, every Monday I'd wake up and my stomach would just drop. not in a "oh no work" way, more like genuine dread. i've been freelancing since then and yeah the money is terrifying sometimes but i actually feel like myself again? idk. i told my mom about it and she did NOT take it well lol. she kept asking if i was being "responsible" which, fair, but also... come on. anyway if anyone else has done this i'd love to hear how it went for you. this has been such a weird few months.`,
  },
  {
    id: 'C',
    label: 'Test C — Borderline / Mixed',
    expectedRange: [38, 52],
    expectedVerdict: 'Uncertain — Mixed Signals',
    description: 'Human-edited AI text or AI-sounding human writing — mixed signals.',
    text: `I started using AI tools at work about six months ago, and honestly it's changed how I approach my job pretty significantly. At first I was skeptical — like most people, I worried about what it meant for my role. But over time, I've come to see it as more of a collaboration. That said, it is important to acknowledge that not everyone has had the same experience, and there are real concerns about automation that deserve serious attention. I don't want to dismiss those. What I can say is that in my specific situation, the tools have been genuinely useful. It remains to be seen how this evolves over the next few years.`,
  },
  {
    id: 'D',
    label: 'Test D — Short Text Edge Case',
    expectedRange: null,
    expectedVerdict: 'Insufficient Text',
    description: 'Under 50 words — should return Insufficient Text without crashing.',
    text: `The meeting was rescheduled to Thursday. Please confirm your attendance by end of day Wednesday. If you have any questions, feel free to reach out to the organizing team directly.`,
  },
]