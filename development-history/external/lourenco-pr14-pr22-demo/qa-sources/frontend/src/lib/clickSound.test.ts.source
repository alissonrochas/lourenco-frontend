import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const param = () => ({ setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
const started = vi.fn()
const resume = vi.fn()
let created = 0
let state = 'running'
class FakeAudio {
  currentTime = 0
  destination = {}
  resume = resume
  constructor() {
    created++
  }
  get state() {
    return state
  }
  createOscillator() {
    return { frequency: param(), connect: (node: unknown) => node, start: started, stop: vi.fn() }
  }
  createGain() {
    return { gain: param(), connect: vi.fn() }
  }
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  created = 0
  state = 'running'
})
afterEach(() => vi.unstubAllGlobals())

it('plays once per click with a single audio context', async () => {
  vi.stubGlobal('AudioContext', FakeAudio)
  const { playClick } = await import('./clickSound')
  expect(created).toBe(0)
  playClick()
  playClick()
  expect(created).toBe(1)
  expect(started).toHaveBeenCalledTimes(2)
})

it('waits for a suspended context, and stays silent when the browser refuses', async () => {
  vi.stubGlobal('AudioContext', FakeAudio)
  state = 'suspended'
  const { playClick } = await import('./clickSound')
  resume.mockResolvedValueOnce(undefined)
  playClick()
  expect(started).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(started).toHaveBeenCalledTimes(1))
  resume.mockRejectedValueOnce(new Error('blocked'))
  playClick()
  await Promise.resolve()
  expect(started).toHaveBeenCalledTimes(1)
})

it('does nothing without audio support, or when the context cannot be created', async () => {
  vi.stubGlobal('AudioContext', undefined)
  const { playClick } = await import('./clickSound')
  expect(playClick).not.toThrow()
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        throw new Error('limit')
      }
    },
  )
  expect(playClick).not.toThrow()
})
