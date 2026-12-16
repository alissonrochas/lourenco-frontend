let context: AudioContext | undefined

function tick(audio: AudioContext) {
  const start = audio.currentTime
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  tone.frequency.setValueAtTime(880, start)
  tone.frequency.exponentialRampToValueAtTime(520, start + 0.07)
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(0.12, start + 0.006)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.09)
  tone.connect(volume).connect(audio.destination)
  tone.start(start)
  tone.stop(start + 0.1)
}

/** A short, quiet tick. Call it from a click: browsers only allow sound after one. */
export function playClick() {
  // The sound is optional, so no failure here may stop the click.
  try {
    if (typeof AudioContext === 'undefined') return
    context ??= new AudioContext()
    const audio = context
    if (audio.state === 'running') tick(audio)
    else
      audio
        .resume()
        .then(() => tick(audio))
        .catch(() => {})
  } catch {
    // Some browsers limit or block audio.
  }
}
