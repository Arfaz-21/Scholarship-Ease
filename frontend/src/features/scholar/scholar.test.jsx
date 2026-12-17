import { AwardHelp, compareMatch } from './AwardHelp'
import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { Conflicts } from './Conflicts'
import { status } from './Awards'
import { blank, label, money } from './session'
import ScholarEase from '../../pages/ScholarEase'

afterEach(cleanup)

test('no warning for consistent documents', () => {
  expect(render(<Conflicts />).container.childElementCount).toBe(0)
})
test.each(['Student name', 'Date of birth', 'Gender'])(
  'compares %s without hiding provenance',
  (field) => {
    render(
      <Conflicts
        conflicts={[
          {
            field,
            label: field,
            entries: [
              { kind: 'Identity', value: 'A', verified: true },
              { kind: 'SSLC', value: 'B', verified: false },
            ],
          },
        ]}
      />,
    )
    expect(screen.getByText(field + ' differs')).toBeTruthy()
    expect(screen.getByText(/Identity.*verified/)).toBeTruthy()
    expect(screen.getByText(/SSLC.*needs review/)).toBeTruthy()
  },
)
test('toggle account forms', () => {
  render(<ScholarEase />)
  fireEvent.click(screen.getByText('Create account'))
  expect(screen.getByText('Register')).toBeTruthy()
  fireEvent.click(screen.getByText('Use existing account'))
  expect(screen.getByText('Sign in')).toBeTruthy()
})
test.each([
  [null, true],
  [undefined, true],
  ['', true],
  [0, false],
  [false, false],
  ['0', false],
  ['Student', false],
])('blank %s', (value, result) => expect(blank(value)).toBe(result))
test.each(['exam_year', 'amount_paid', 'student_name', 'total', 'issue_date'])(
  'label %s',
  (key) => expect(label(key).toLowerCase()).toBe(key.replaceAll('_', ' ')),
)
test.each([
  [0, '₹0'],
  [1000, '₹1,000'],
  [250000, '₹2,50,000'],
])('currency %s', (n, result) => expect(money(n)).toBe(result))
test.each([
  [{ ready: true }, 'Application Ready'],
  [{ eligibility: 'Applications Closed' }, 'Applications Closed'],
  [{ eligibility: 'Not Eligible' }, 'Not Eligible'],
  [
    { demo: false, eligibility: 'Potentially Eligible' },
    'Potentially Eligible',
  ],
  [{ missing: 1 }, 'Documents Pending'],
  [{ eligibility: 'Eligibility Uncertain' }, 'Profile Verification Pending'],
  [{ fields: [{ conflict: true }] }, 'Profile Verification Pending'],
  [{ fields: [{ unresolved: true }] }, 'Profile Verification Pending'],
  [
    { fields: [{ source: 'Identity', valid: false }] },
    'Profile Verification Pending',
  ],
  [{ work: { draft: {} } }, 'Form Preparation In Progress'],
  [{ opens: '2028' }, 'Opening soon'],
  [{}, 'Saved'],
])('award status %j', (award, result) =>
  expect(
    status({ work: {}, demo: true, fields: [], today: '2027', ...award }),
  ).toBe(result),
)

test('best match deprioritizes closed, ineligible and future listings', () => {
  const common = {
    eligibility: 'Potentially Eligible',
    opens: '2026',
    deadline: '2028',
    amount: 100,
    readiness: 50,
  }
  const awards = [
    { ...common, deadline: '2025' },
    { ...common, eligibility: 'Not Eligible' },
    { ...common, opens: '2028' },
    common,
  ]
  expect(awards.slice().sort((a, b) => compareMatch(a, b, '2027'))).toEqual(
    awards.reverse(),
  )
})
test.each([
  ['deadline', '2026 – 2027'],
  ['documents', 'Income (conditional)'],
  ['amount', '₹10,000'],
  ['who offers', 'Example provider'],
  ['how to apply', 'Visit provider'],
  ['unknown', 'No matching topic'],
])('search listing for %s', (query, answer) => {
  render(
    <AwardHelp
      award={{
        demo: true,
        opens: '2026',
        deadline: '2027',
        documents: [{ kind: 'Income', when: {} }],
        provider: 'Example provider',
        amount: 10000,
        instructions: 'Visit provider',
      }}
    />,
  )
  fireEvent.change(screen.getByLabelText('Search topics'), {
    target: { value: query },
  })
  expect(
    screen.getByText(
      (_, element) =>
        element.tagName === 'P' && element.textContent.includes(answer),
    ),
  ).toBeTruthy()
})
