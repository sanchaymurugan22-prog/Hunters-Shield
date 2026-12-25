import { describe, expect, it } from 'vitest'
import { loadConfig } from './config'

describe('loadConfig', () => {
  it('uses the hunters-shield Firebase project by default', () => {
    const cfg = loadConfig({} as ImportMetaEnv)
    expect(cfg.firebase?.projectId).toBe('hunters-shield')
    expect(cfg.firebase?.authDomain).toBe('hunters-shield.firebaseapp.com')
  })

  it('runs without Firebase when no config exists at all', () => {
    const cfg = loadConfig({} as ImportMetaEnv, null)
    expect(cfg.firebase).toBeNull()
    expect(cfg.apiBaseUrl).toBe('http://localhost:8000')
    expect(cfg.appEnv).toBe('local')
  })

  it('reads a complete Firebase config', () => {
    const cfg = loadConfig({
      VITE_APP_ENV: 'staging',
      VITE_API_BASE_URL: 'https://api.example.in',
      VITE_FIREBASE_API_KEY: 'key',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo.firebaseapp.com',
      VITE_FIREBASE_PROJECT_ID: 'demo',
      VITE_FIREBASE_STORAGE_BUCKET: 'demo.firebasestorage.app',
      VITE_FIREBASE_MESSAGING_SENDER_ID: '123',
      VITE_FIREBASE_APP_ID: '1:123:web:abc',
    } as ImportMetaEnv)
    expect(cfg.firebase?.projectId).toBe('demo')
    expect(cfg.appEnv).toBe('staging')
  })

  it('rejects an invalid backend address', () => {
    expect(() => loadConfig({ VITE_API_BASE_URL: 'not a url' } as ImportMetaEnv)).toThrow()
  })

  it('never publishes a localhost backend address, even if .env.local has one', () => {
    const live = loadConfig({ PROD: true, VITE_API_BASE_URL: 'http://localhost:8000' } as ImportMetaEnv)
    expect(live.apiBaseUrl).toBe('https://hunters-shield-api.onrender.com')
    const custom = loadConfig({ PROD: true, VITE_API_BASE_URL: 'https://api.example.in' } as ImportMetaEnv)
    expect(custom.apiBaseUrl).toBe('https://api.example.in')
  })
})
