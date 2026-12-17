import { useState } from 'react'
import { useScholar, api } from './session'

export function Admin() {
  const { data, headers, run, tell } = useScholar()
  const [raw, edit] = useState('')
  const [review, set] = useState()
  const [selected, pick] = useState('')
  function load(id) {
    const record = data.awards.find((a) => a.id === id) || {
      ...data.awards[0],
      id: '',
      name: '',
      active: false,
    }
    pick(id)
    edit(JSON.stringify(record, null, 2))
    set(null)
  }
  function submit(action) {
    run(async () => {
      let record
      try {
        record = JSON.parse(raw)
      } catch {
        tell('Fix JSON syntax before review.')
        return
      }
      if (
        selected
          ? record.id !== selected
          : data.awards.some((a) => a.id === record.id)
      ) {
        tell(
          'Use a new unique ID for a new record. Keep existing IDs unchanged.',
        )
        return
      }
      const r = await api.post(
        '/admin/' + action,
        { record, proof: review?.proof },
        { headers },
      )
      if (action === 'review') set(r.data)
      else {
        set(null)
        tell('Catalogue published. Refresh to reload the list.')
      }
    })
  }
  return (
    <section className="panel grid gap-4">
      <h2>Manage scholarship catalogue</h2>
      <button onClick={() => load('')}>New scholarship from example</button>
      <label>
        Edit a record
        <select value={selected} onChange={(e) => load(e.target.value)}>
          <option value="">Choose scholarship</option>
          {data.awards.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      {raw && (
        <>
          <p>
            Configure rules, dates, links, document conditions and form
            mappings. Set active to false to hide a listing. Keep demo enabled
            for fictional data.
          </p>
          <label>
            Scholarship JSON
            <textarea
              rows="22"
              className="font-mono"
              value={raw}
              onChange={(e) => {
                edit(e.target.value)
                set(null)
              }}
            />
          </label>
          <button onClick={() => submit('review')}>Validate and review</button>
        </>
      )}
      {review && (
        <>
          <h3>Publication review</h3>
          <pre className="whitespace-pre-wrap break-all">
            {JSON.stringify(review.record, null, 2)}
          </pre>
          <button className="primary" onClick={() => submit('publish')}>
            Publish reviewed changes
          </button>
        </>
      )}
    </section>
  )
}
