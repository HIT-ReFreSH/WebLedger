import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import Dashboard from './Dashboard'

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

describe('Dashboard', () => {
  it('renders without crashing', async () => {
    renderWithProviders(<Dashboard />)
    expect(await screen.findByText(/仪表盘|Dashboard/i)).toBeInTheDocument()
  })

  it('displays data from the mocked API', async () => {
    renderWithProviders(<Dashboard />)
    // our mock handler returns a '食品' category entry — check it renders somewhere
    const foodMentions = await screen.findAllByText(/食品/)
    expect(foodMentions.length).toBeGreaterThan(0)
  })

  it('shows a loading state before data arrives', () => {
    renderWithProviders(<Dashboard />)
    // Ant Design's Spin component or similar loading indicator should appear initially
    expect(document.querySelector('.ant-spin') || screen.queryByText(/加载|loading/i)).toBeTruthy()
  })
})