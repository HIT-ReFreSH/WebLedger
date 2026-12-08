import { describe, it, expect } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { http, HttpResponse } from 'msw'
import { server } from '../test/mocks/server'
import NewEntry from './NewEntry'

const API_BASE_URL = 'http://localhost:5143'

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
  )
}

async function fillRequiredFields(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByPlaceholderText('例如: 1000 或 -50.5'), '100')
  await user.type(screen.getByPlaceholderText('请输入条目类型'), '午餐')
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

  it('submits the form and sends the correct data to the API', async () => {
    let capturedBody: any = null
    server.use(
      http.post(`${API_BASE_URL}/Ledger/entry`, async ({ request }) => {
        capturedBody = await request.json()
        return HttpResponse.json('new-entry-id')
      })
    )

    const user = userEvent.setup()
    renderWithProviders(<NewEntry />)

    await fillRequiredFields(user)
    await user.click(screen.getByRole('button', { name: /提交/ }))

    await waitFor(
      () => {
        expect(capturedBody).not.toBeNull()
      },
      { timeout: 3000 }
    )

    expect(capturedBody).toMatchObject({ amount: 100, type: '午餐' })
  })

  it('keeps the entered data when the API rejects the submission', async () => {
    let wasCalled = false
    server.use(
      http.post(`${API_BASE_URL}/Ledger/entry`, () => {
        wasCalled = true
        return new HttpResponse(null, { status: 500 })
      })
    )

    const user = userEvent.setup()
    renderWithProviders(<NewEntry />)

    await fillRequiredFields(user)
    const typeInput = screen.getByPlaceholderText('请输入条目类型') as HTMLInputElement
    await user.click(screen.getByRole('button', { name: /提交/ }))

    await waitFor(
      () => {
        expect(wasCalled).toBe(true)
      },
      { timeout: 3000 }
    )

    expect(typeInput.value).toBe('午餐')
  })
})