import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Entries from './Entries'

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('Entries', () => {
  it('renders without crashing', async () => {
    renderWithProviders(<Entries />)
    const matches = await screen.findAllByText(/条目|Entries/i)
    expect(matches.length).toBeGreaterThan(0)
  })

  it('displays entries from the mocked API', async () => {
    renderWithProviders(<Entries />)
    const entries = await screen.findAllByText(/午餐/)
    expect(entries.length).toBeGreaterThan(0)
  })
})