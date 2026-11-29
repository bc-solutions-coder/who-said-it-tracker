import { describe, expect, it } from 'vitest'
import { createTestServer } from '../src/testing'

const admin = { user: 'admin', name: 'Admin' }
const alice = { user: 'alice', name: 'Alice' }

async function setup() {
  const server = createTestServer({ adminRemoteUsers: ['admin'] })
  const steve = await server.createPerson('Steve')
  const json = async (
    path: string,
    init: Parameters<typeof server.request>[1],
  ) => {
    const res = await server.request(path, init)
    return {
      status: res.status,
      body: res.status === 204 ? null : await res.json(),
    }
  }
  return { server, steve, json }
}

describe('a person', () => {
  it('can be fetched with its quote count and linked user', async () => {
    const { server, steve } = await setup()
    await server.createQuote({ personId: steve.id, text: 'hi' })

    const res = await server.request(`/api/people/${steve.id}`)

    expect(await res.json()).toEqual({
      id: steve.id,
      name: 'Steve',
      quoteCount: 1,
      user: null,
    })
  })

  it('404s when missing', async () => {
    const { server } = await setup()
    expect((await server.request('/api/people/nope')).status).toBe(404)
  })
})

describe('renaming and linking (admin)', () => {
  it('renames a person', async () => {
    const { steve, json } = await setup()

    const { status, body } = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { name: '  Steven  ' },
    })

    expect(status).toBe(200)
    expect(body.name).toBe('Steven')
  })

  it('allows changing only the capitalisation of a name', async () => {
    const { steve, json } = await setup()

    const { status } = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { name: 'STEVE' },
    })

    expect(status).toBe(200)
  })

  it('409s when the new name collides with another person', async () => {
    const { server, steve, json } = await setup()
    await server.createPerson('Amy')

    const { status, body } = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { name: 'amy' },
    })

    expect(status).toBe(409)
    expect(body.error).toBe('person_exists')
  })

  it('links and unlinks a user account', async () => {
    const { server, steve, json } = await setup()
    const aliceMe = await (
      await server.request('/api/me', { as: alice })
    ).json()

    const linked = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { userId: aliceMe.id },
    })
    expect(linked.body.user).toEqual({ id: aliceMe.id, displayName: 'Alice' })

    const unlinked = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { userId: null },
    })
    expect(unlinked.body.user).toBeNull()
  })

  it('rejects linking an unknown user', async () => {
    const { steve, json } = await setup()

    const { status } = await json(`/api/people/${steve.id}`, {
      method: 'PATCH',
      as: admin,
      json: { userId: 'ghost' },
    })

    expect(status).toBe(400)
  })

  it('lists users for linking, admin only', async () => {
    const { server } = await setup()
    await server.request('/api/me', { as: alice })

    const users = await (
      await server.request('/api/users', { as: admin })
    ).json()
    expect(users.map((u: { displayName: string }) => u.displayName)).toEqual(
      expect.arrayContaining(['Admin', 'Alice']),
    )
    expect((await server.request('/api/users', { as: alice })).status).toBe(403)
  })
})

describe('merging people (admin)', () => {
  it('moves quotes to the target and deletes the source', async () => {
    const { server, steve, json } = await setup()
    const steven = await server.createPerson('Steven')
    await server.createQuote({ personId: steve.id, text: 'one' })
    await server.createQuote({ personId: steven.id, text: 'two' })

    const { status, body } = await json(`/api/people/${steve.id}/merge`, {
      method: 'POST',
      as: admin,
      json: { intoId: steven.id },
    })

    expect(status).toBe(200)
    expect(body).toMatchObject({ id: steven.id, quoteCount: 2 })
    expect((await server.request(`/api/people/${steve.id}`)).status).toBe(404)
    const feed = await (await server.request('/api/quotes')).json()
    expect(
      feed.items.map((q: { person: { name: string } }) => q.person.name),
    ).toEqual(['Steven', 'Steven'])
  })

  it('frees the merged name so it can be reused', async () => {
    const { server, steve, json } = await setup()
    const steven = await server.createPerson('Steven')
    await json(`/api/people/${steve.id}/merge`, {
      method: 'POST',
      as: admin,
      json: { intoId: steven.id },
    })

    const res = await server.request('/api/people', {
      method: 'POST',
      json: { name: 'Steve' },
    })

    expect(res.status).toBe(201)
  })

  it('rejects merging into itself or a missing person', async () => {
    const { steve, json } = await setup()

    expect(
      (
        await json(`/api/people/${steve.id}/merge`, {
          method: 'POST',
          as: admin,
          json: { intoId: steve.id },
        })
      ).status,
    ).toBe(400)
    expect(
      (
        await json(`/api/people/${steve.id}/merge`, {
          method: 'POST',
          as: admin,
          json: { intoId: 'nope' },
        })
      ).status,
    ).toBe(404)
  })
})

describe('non-admins', () => {
  it('get 403 on rename, link and merge', async () => {
    const { server, steve, json } = await setup()
    const other = await server.createPerson('Other')

    for (const [path, method, body] of [
      [`/api/people/${steve.id}`, 'PATCH', { name: 'X' }],
      [`/api/people/${steve.id}`, 'PATCH', { userId: null }],
      [`/api/people/${steve.id}/merge`, 'POST', { intoId: other.id }],
    ] as const) {
      expect((await json(path, { method, as: alice, json: body })).status).toBe(
        403,
      )
    }
  })
})
