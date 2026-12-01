import { http, HttpResponse } from 'msw'

const API_BASE_URL = 'http://localhost:5143'

export const handlers = [
  http.get(`${API_BASE_URL}/Ledger/category`, () => {
    return HttpResponse.json([
      { name: '食品', superCategory: undefined },
      { name: '交通', superCategory: undefined },
    ])
  }),

  http.post(`${API_BASE_URL}/Ledger/select`, () => {
    return HttpResponse.json([
      {
        id: 'entry-1',
        amount: 50.0,
        givenTime: '2026-01-01T12:00:00Z',
        type: '午餐',
        category: '食品',
        description: '测试条目',
      },
    ])
  }),

  http.post(`${API_BASE_URL}/Ledger/entry`, () => {
    return HttpResponse.json('new-entry-id')
  }),

  http.delete(`${API_BASE_URL}/Ledger/entry`, () => {
    return new HttpResponse(null, { status: 200 })
  }),

  http.post(`${API_BASE_URL}/Ledger/query`, () => {
    return HttpResponse.json({ byCategory: {}, byTime: {} })
  }),
]