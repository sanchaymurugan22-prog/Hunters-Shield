import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SystemCheckPage } from './SystemCheckPage'

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SystemCheckPage />
    </QueryClientProvider>,
  )
}

describe('SystemCheckPage', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the backend as connected when /health answers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            status: 'ok',
            service: 'hunters-shield-api',
            version: '0.1.0',
            environment: 'local',
            providers: { payments: 'sandbox' },
          }),
          { status: 200 },
        ),
      ),
    )
    renderPage()
    expect(await screen.findByText('Connected')).toBeInTheDocument()
    expect(screen.getByText('payments')).toBeInTheDocument()
  })

  it('shows the backend as not reachable when it is down', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    renderPage()
    expect(await screen.findByText('Not reachable')).toBeInTheDocument()
  })
})
