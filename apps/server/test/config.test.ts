import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config'

describe('loadConfig', () => {
  it('parses the admin list', () => {
    const config = loadConfig({ ADMIN_REMOTE_USERS: ' alice, bob ,,' })

    expect(config.adminRemoteUsers).toEqual(['alice', 'bob'])
  })

  it('enables a fake user in development', () => {
    const config = loadConfig({
      NODE_ENV: 'development',
      DEV_FAKE_USER: 'dev',
      DEV_FAKE_NAME: 'Dev User',
    })

    expect(config.devFakeUser).toEqual({
      user: 'dev',
      name: 'Dev User',
      email: undefined,
    })
  })

  it('refuses to start with a fake user in production', () => {
    expect(() =>
      loadConfig({ NODE_ENV: 'production', DEV_FAKE_USER: 'dev' }),
    ).toThrow(/DEV_FAKE_USER/)
  })
})
