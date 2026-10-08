let audioContext

export const unlockOrderBuzzer = async () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return
  try {
    audioContext ||= new AudioContextClass()
    if (audioContext.state === 'suspended') await audioContext.resume()
  } catch {
    // Keep the app usable when a browser does not allow audio output.
  }
}

export const playOrderBuzzer = async () => {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext
  if (!AudioContextClass) return

  try {
    audioContext ||= new AudioContextClass()
    if (audioContext.state === 'suspended') await audioContext.resume()
    const start = audioContext.currentTime

    ;[880, 660, 880].forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator()
      const gain = audioContext.createGain()
      const noteStart = start + index * 0.24
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, noteStart)
      gain.gain.exponentialRampToValueAtTime(0.22, noteStart + 0.025)
      gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 0.19)
      oscillator.connect(gain)
      gain.connect(audioContext.destination)
      oscillator.start(noteStart)
      oscillator.stop(noteStart + 0.2)
    })
  } catch {
    // Browser audio permissions can be unavailable until the owner interacts with the page.
  }
}
