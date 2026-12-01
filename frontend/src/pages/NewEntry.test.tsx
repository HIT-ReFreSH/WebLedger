import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import NewEntry from './NewEntry'

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('NewEntry', () => {
  it('renders the entry creation form', async () => {
    renderWithProviders(<NewEntry />)
    expect(await screen.findByText(/新建条目|New Entry/i)).toBeInTheDocument()
  })

  it('loads category options from the mocked API', async () => {
    renderWithProviders(<NewEntry />)
    const categoryOptions = await screen.findAllByText(/食品|交通/)
    expect(categoryOptions.length).toBeGreaterThan(0)
  })
})