import { execFileSync } from 'node:child_process'
import { afterEach, beforeAll, expect, test, vi } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { api, Session } from './session'
import { Admin } from './Admin'
import { Overview } from './Overview'
import { Documents } from './Documents'
import { Profile } from './Profile'
import { Discover, Details, Application } from './Awards'
import ScholarEase from '../../pages/ScholarEase'

let data
beforeAll(() => {
  data = JSON.parse(
    execFileSync(
      'python',
      [
        '-B',
        '-c',
        [
          'import json',
          'from fastapi.encoders import jsonable_encoder',
          'from scholar_snapshot import student_snapshot',
          'from scholar_rules import demos',
          'state=dict(profile={},sources={},work={},docs={},onboard=True)',
          'print(json.dumps(jsonable_encoder(student_snapshot(state,list(demos()),1,True))))',
        ].join(';'),
      ],
      { cwd: '../backend', encoding: 'utf8' },
    ),
  )
}, 30000)
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
function mount(component, more = {}) {
  const context = {
    data,
    award: data.awards[0],
    go: vi.fn(),
    work: vi.fn(),
    details: vi.fn(),
    kind: 'Auto',
    choose: vi.fn(),
    run: (fn) => fn(),
    tell: vi.fn(),
    ...more,
  }
  render(<Session.Provider value={context}>{component}</Session.Provider>)
  return context
}
test('catalogue rejects malformed edits before publication', () => {
  const { tell } = mount(<Admin />)
  fireEvent.click(screen.getByText('New scholarship from example'))
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '{bad' } })
  fireEvent.click(screen.getByText('Validate and review'))
  expect(tell).toHaveBeenCalledWith('Fix JSON syntax before review.')
})
test('dashboard shows navigation', () => {
  mount(<Overview />)
  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
})
test('invalid file is rejected and consent is mandatory', () => {
  const { tell } = mount(<Documents />)
  const input = document.querySelector('input[type=file]')
  fireEvent.change(input, {
    target: { files: [new File(['fake'], 'demo.exe')] },
  })
  expect(tell).toHaveBeenCalled()
  expect(screen.getByText('Upload and review').disabled).toBe(true)
})
test('profile renders editable fields', () => {
  mount(<Profile />)
  expect(screen.getByText('Confirm and save')).toBeTruthy()
  expect(screen.getAllByRole('textbox').length).toBeGreaterThan(1)
})
test('discovery passes selected award to save and details actions', () => {
  const { work, details } = mount(<Discover />, { page: 'Discover' })
  fireEvent.click(screen.getAllByText('Save')[0])
  fireEvent.click(screen.getAllByText('View details')[0])
  expect(work).toHaveBeenCalledWith(details.mock.calls[0][0], { saved: true })
})
test.each(['Saved', 'Tracker'])('%s hides unsaved examples', (page) => {
  mount(<Discover />, { page })
  expect(screen.queryByText('View details')).toBeNull()
})
test('award details support manual status reporting', () => {
  const { work, award } = mount(<Details />)
  fireEvent.change(screen.getByLabelText(/External progress/), {
    target: { value: 'Approved' },
  })
  expect(work).toHaveBeenCalledWith(award, { report: 'Approved' })
})
test('application displays editable controls', () => {
  mount(<Application />)
  expect(screen.getAllByRole('button').length).toBeGreaterThan(0)
})
test('login opens student workspace and navigates to discovery', async () => {
  vi.spyOn(api, 'post').mockResolvedValue({ data: { token: 'test' } })
  vi.spyOn(api, 'get').mockResolvedValue({ data })
  render(<ScholarEase />)
  fireEvent.submit(document.querySelector('form'))
  fireEvent.click(await screen.findByRole('button', { name: 'Discover' }))
  expect(screen.getAllByText('View details').length).toBe(data.awards.length)
})

test('valid upload carries explicit consent and defaults to no AI', () => {
  const change = vi.fn()
  mount(<Documents />, { change })
  fireEvent.change(document.querySelector('input[type=file]'), {
    target: { files: [new File(['fake'], 'demo.png')] },
  })
  fireEvent.click(screen.getByLabelText(/I consent to encrypted/))
  fireEvent.click(screen.getByText('Upload and review'))
  const form = change.mock.calls[0][2]
  expect(form.get('consent')).toBe('true')
  expect(form.get('assist')).toBe('false')
})
test('review opens private preview and lets student correct the name', async () => {
  const kind = 'Identity'
  const values = { name: 'Mira Sample' }
  const doc = {
    values,
    status: 'Verification required',
    analysis: { sources: { name: 'Document text' }, evidence: {} },
  }
  const spy = vi.spyOn(api, 'get').mockRejectedValue(new Error('offline'))
  const change = vi.fn()
  mount(<Profile document />, {
    headers: { Authorization: 'Bearer test' },
    kind,
    data: { ...data, docs: { Identity: doc } },
    change,
  })
  expect(spy).toHaveBeenCalledWith(
    '/preview',
    expect.objectContaining({ params: { kind, page: 0 } }),
  )
  const name = await screen.findByDisplayValue('Mira Sample')
  fireEvent.focus(name)
  fireEvent.change(name, { target: { value: 'Mira Example' } })
  fireEvent.click(screen.getByLabelText(/I checked the document/))
  fireEvent.click(screen.getByText('Confirm and save'))
  expect(change.mock.calls[0][2].values.name).toBe('Mira Example')
})
