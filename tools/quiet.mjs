// The game speaks through the computer's own voices, which --mute-audio does not silence. Every test page goes through this before it loads the game:
// lines still start and end, so everything that waits for them works, but nothing is said out loud.
export async function quiet(page) {
  await page.addInitScript(() => { if (!globalThis.SpeechSynthesis) return; const P = SpeechSynthesis.prototype; P.speak = u => { setTimeout(() => u.dispatchEvent(new Event('start')), 0); setTimeout(() => u.dispatchEvent(new Event('end')), 300); }; });
  return page;
}
