import { afterEach, expect, test, vi } from 'vitest'
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { api } from '../session'
import Finder from './Finder'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
function mount() {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  render(
    <MemoryRouter initialEntries={['/scholarship']}>
      <Finder />
    </MemoryRouter>,
  )
}
function click(name) {
  fireEvent.click(screen.getByRole('button', { name }))
}
test('skip does not turn missing income into zero', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: [] })
  mount()
  click(/PUC Classes/)
  click('Continue')
  click('Skip')
  click('SC')
  click('Find scholarships')
  await screen.findByText(/No matches/)
  expect(post.mock.calls[0][1].level).toBe('PUC')
  expect(post.mock.calls[0][1].band).toBeUndefined()
  expect(post.mock.calls[0][1].income).toBeUndefined()
  click('Start over')
  expect(screen.getByRole('button', { name: 'Continue' }).disabled).toBe(true)
})
test('changing education clears course and year', async () => {
  const post = vi.spyOn(api, 'post').mockResolvedValue({ data: [] })
  mount()
  click(/UG Undergraduate/)
  fireEvent.change(screen.getByRole('combobox', { name: 'Study year' }), {
    target: { value: '2' },
  })
  click('Continue')
  click('Back')
  click(/Diploma Technical/)
  click('Continue')
  click('Up to ₹1 lakh')
  click('Continue')
  click('Skip')
  await waitFor(() => expect(post).toHaveBeenCalled())
  expect(post.mock.calls[0][1].year).toBeUndefined()
  expect(post.mock.calls[0][1].band).toBe(0)
})
test('guest can retry a failed catalogue request', async () => {
  vi.spyOn(api, 'post')
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ data: [] })
  mount()
  click('Browse all schemes')
  await screen.findByRole('alert')
  click('Try again')
  await screen.findByText(/No matches/)
})
