// @vitest-environment node
import { requestHandler, setCookie } from '@tanstack/react-start/server'
import { expect, it, vi } from 'vitest'

import { Route } from '#/routes/api/realtime/pages/$pageId'

vi.mock('#/lib/workspace/access.server', () => ({
  resolveWorkspaceAccess: () => ({
    user: { id: 'user', name: 'Viewer' },
    organizationId: 'workspace',
  }),
}))

vi.mock('#/lib/db/connection', () => ({
  getRuntimeEnv: () => ({
    PAGE_DOC: {
      idFromName: () => 'page',
      get: () => ({
        // Node cannot construct a 101. A redirect has the same immutable
        // headers and takes the same non-2xx cookie path in TanStack Start.
        fetch: () => Response.redirect('https://example.test/'),
      }),
    },
  }),
}))

it('lets Start merge a refreshed session cookie into the page response', async () => {
  const { GET: get } = Route.options.server!.handlers as {
    GET: (ctx: {
      request: Request
      params: { pageId: string }
    }) => Promise<Response>
  }
  const handle = requestHandler(async (request) => {
    setCookie('session', 'refreshed')
    return get({ request, params: { pageId: 'page' } })
  })
  const request = new Request('https://example.test/api/realtime/pages/page', {
    headers: { upgrade: 'websocket' },
  })
  const response = await handle(request, {})

  expect(response.status).toBe(302)
  expect(response.headers.get('location')).toBe('https://example.test/')
  expect(response.headers.get('set-cookie')).toContain('session=refreshed')
})
