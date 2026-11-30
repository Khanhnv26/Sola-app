interface SynthNodes {
  ctx: AudioContext
  master: GainNode
  layers: Record<string, GainNode>
}

export class AmbientSynthesizer {
  private nodes: SynthNodes | null = null

  private ensureInitialized(): SynthNodes | null {
    if (this.nodes) return this.nodes
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null

    const ctx = new AudioCtx()
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)

    const sampleLength = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, sampleLength, ctx.sampleRate)
    const channel = buffer.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < sampleLength; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.99765 * b0 + white * 0.099046
      b1 = 0.963 * b1 + white * 0.296516
      b2 = 0.57 * b2 + white * 1.052691
      channel[i] = (b0 + b1 + b2 + white * 0.1848) * 0.12
    }

    const createNoiseLayer = (type: BiquadFilterType, frequency: number, q: number): GainNode => {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = type
      filter.frequency.value = frequency
      filter.Q.value = q
      const gain = ctx.createGain()
      gain.gain.value = 0
      source.connect(filter)
      filter.connect(gain)
      gain.connect(master)
      source.start()
      return gain
    }

    const rain = createNoiseLayer('bandpass', 1050, 0.7)
    const cafe = createNoiseLayer('lowpass', 410, 0.8)

    const droneGain = ctx.createGain()
    droneGain.gain.value = 0
    const droneFilter = ctx.createBiquadFilter()
    droneFilter.type = 'lowpass'
    droneFilter.frequency.value = 500
    for (const hz of [174.61, 220.0, 261.63]) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = hz
      osc.connect(droneFilter)
      osc.start()
    }
    droneFilter.connect(droneGain)
    droneGain.connect(master)

    this.nodes = {
      ctx,
      master,
      layers: {
        RAIN: rain,
        CAFE: cafe,
        DRONE: droneGain,
      },
    }
    return this.nodes
  }

  async sync(isPlaying: boolean, fadeFactor: number, volumes: Record<string, number>): Promise<void> {
    if (!isPlaying && !this.nodes) return
    const nodes = this.ensureInitialized()
    if (!nodes) return

    if (isPlaying && nodes.ctx.state === 'suspended') {
      try {
        await nodes.ctx.resume()
      } catch {
        // Browser may block autoplay before user interaction
      }
    }

    const now = nodes.ctx.currentTime
    const active = isPlaying ? 1 : 0
    nodes.master.gain.setTargetAtTime(0.36 * active * fadeFactor, now, 0.08)

    for (const [code, gainNode] of Object.entries(nodes.layers)) {
      const pct = volumes[code] ?? 0
      const scale = code === 'DRONE' ? 0.14 : 0.6
      gainNode.gain.setTargetAtTime((pct / 100) * scale, now, 0.08)
    }
  }

  dispose(): void {
    if (this.nodes) {
      void this.nodes.ctx.close().catch(() => undefined)
      this.nodes = null
    }
  }
}
