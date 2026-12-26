// Short vibration on phones that support it. No sound.
const PATTERNS = { tick: 10, success: [14, 50, 22], error: [40, 60, 40] };

export function haptic(kind, vibrate = typeof navigator !== 'undefined' ? navigator.vibrate?.bind(navigator) : null) {
  if (!vibrate || !(kind in PATTERNS)) return;
  try {
    vibrate(PATTERNS[kind]);
  } catch {
    /* some browsers refuse vibration without a user gesture */
  }
}
