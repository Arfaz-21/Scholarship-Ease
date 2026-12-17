import { useState } from 'react'
import { money } from './session'

function rank(a, today) {
  if (a.deadline < today || a.eligibility === 'Applications Closed') return 3
  if (a.eligibility === 'Not Eligible') return 2
  return a.eligibility === 'Potentially Eligible' ? 0 : 1
}
export function compareMatch(a, b, today) {
  return (
    rank(a, today) - rank(b, today) ||
    Number(a.opens > today) - Number(b.opens > today) ||
    b.readiness - a.readiness ||
    (a.deadline || '9999').localeCompare(b.deadline || '9999') ||
    b.amount - a.amount ||
    a.id.localeCompare(b.id)
  )
}

export function lookup(a, query) {
  const topics = [
    [
      /deadline|opens?|closes?|dates?|when|last day/i,
      'Application window',
      a.guidance ? 'Check the current notice' : a.opens + ' – ' + a.deadline,
    ],
    [
      /amount|money|benefit|how much|value/i,
      'Award amount',
      (a.amount ? money(a.amount) : 'Variable') + ' ' + (a.amount_note || ''),
    ],
    [
      /eligib|qualify|criteria|requirements?/i,
      'Eligibility',
      a.eligibility + '. Check the conditions and provider guidance below.',
    ],
    [
      /document|proof|certificate|checklist/i,
      a.demo ? 'Demo checklist' : 'Sample checklist',
      a.documents
        .map((d) => d.kind + (d.when ? ' (conditional)' : ''))
        .join(', ') || 'No documents listed.',
    ],
    [/apply|steps|procedure|instructions?/i, 'How to apply', a.instructions],
    [/provider|who offers/i, 'Provider', a.provider],
  ]
  return topics.filter(([pattern, , value]) => pattern.test(query) && value)
}
export function AwardHelp({ award }) {
  const [query, setQuery] = useState('')
  const matches = lookup(award, query)
  return (
    <details className="my-4">
      <summary>Find answers in this listing</summary>
      <label>
        Search topics
        <input
          type="search"
          placeholder="Deadline, documents, eligibility or amount"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {query.trim() && (
        <div aria-live="polite">
          {matches.map(([, topic, value]) => (
            <p key={topic}>
              <strong>{topic}</strong> · {value}
            </p>
          ))}
          {!matches.length && (
            <p>
              No matching topic. Try deadline, documents, eligibility, amount or
              how to apply.
            </p>
          )}
          {award.demo ? (
            'Fictional example'
          ) : (
            <a href={award.source} target="_blank" rel="noreferrer">
              Confirm with {award.provider}
            </a>
          )}
        </div>
      )}
    </details>
  )
}
