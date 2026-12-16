import { describe, expect, it } from 'vitest'
import type { SpeechModelManifest } from '../../shared/speech/speech-types'
import {
  getSupportedSpeechModelSelection,
  getSupportedSpeechModels
} from './speech-platform-support'

const models: SpeechModelManifest[] = [
  {
    id: 'local',
    label: 'Local',
    provider: 'local',
    type: 'whisper',
    language: 'en',
    languages: ['en'],
    sampleRate: 16000,
    streaming: false
  }
]

describe('Windows ARM64 speech support', () => {
  it('offers no model without a native engine, and keeps local models on supported hosts', () => {
    expect(getSupportedSpeechModels(models, 'win32', 'arm64')).toEqual([])
    expect(getSupportedSpeechModels(models, 'win32', 'x64').map((model) => model.id)).toEqual([
      'local'
    ])
  })

  it('clears unsupported persisted selections', () => {
    expect(getSupportedSpeechModelSelection('local', models, 'win32', 'arm64')).toBe('')
    expect(getSupportedSpeechModelSelection('local', models, 'win32', 'x64')).toBe('local')
  })
})
