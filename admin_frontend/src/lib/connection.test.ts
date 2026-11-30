import { describe, expect, it } from 'vitest'
import { DEFAULT_API_URL, getConnection, setApiUrl, setToken } from './connection'

describe('connection', () => {
  it('keeps one token per backend URL', () => {
    expect(getConnection()).toEqual({ apiUrl: DEFAULT_API_URL, token: '' })

    setToken(' local-token ')
    setApiUrl('https://dev.example.com/')
    expect(getConnection()).toEqual({ apiUrl: 'https://dev.example.com', token: '' })

    setToken('dev-token')
    setApiUrl('')
    expect(getConnection()).toEqual({ apiUrl: DEFAULT_API_URL, token: 'local-token' })
  })
})
