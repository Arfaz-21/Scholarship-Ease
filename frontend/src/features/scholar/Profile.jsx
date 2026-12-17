import { certificateDates, permanentCaste, documentName } from './session'
import { useState, useEffect } from 'react'
import { useScholar, api, label, blank } from './session'

function EvidenceViewer({ kind, selection, analysis, retry }) {
  const { headers, run, tell, data } = useScholar()
  const [page, turn] = useState(0)
  const [count, pages] = useState(1)
  const [zoom, scale] = useState(1)
  const [image, show] = useState('')
  const [error, fail] = useState(false)
  const [ai, enable] = useState(false)
  const evidence = analysis?.evidence?.[selection]
  const token = headers.Authorization
  useEffect(() => {
    if (evidence) turn(evidence.page)
  }, [evidence])
  useEffect(() => {
    const controller = new AbortController()
    let url
    show('')
    fail(false)
    api
      .get('/preview', {
        params: { kind, page },
        headers: { Authorization: token },
        responseType: 'blob',
        signal: controller.signal,
      })
      .then((r) => {
        if (controller.signal.aborted) return
        pages(Number(r.headers['x-pages'] || 1))
        url = URL.createObjectURL(r.data)
        show(url)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [kind, page, token])
  function extractAgain() {
    if (
      !confirm(
        'Run local extraction again? Current edits stay until you choose individual suggestions.',
      )
    )
      return
    run(async () => {
      const result = await api.post(
        '/reextract',
        { kind, consent: true, assist: ai },
        { headers, params: { rev: data.rev } },
      )
      retry(result.data)
      tell(
        'Review the new suggestions beside each field. Your saved values are unchanged.',
      )
    })
  }
  const box = evidence?.page === page ? evidence.box : null
  return (
    <aside className="panel xl:sticky xl:top-3 self-start">
      <h3>Original document</h3>
      <div className="row">
        <button type="button" disabled={!page} onClick={() => turn(page - 1)}>
          Previous
        </button>
        {page + 1} / {count}
        <button
          type="button"
          disabled={page + 1 >= count}
          onClick={() => turn(page + 1)}
        >
          Next
        </button>
        <button
          type="button"
          aria-label="Zoom out"
          disabled={zoom <= 1}
          onClick={() => scale(zoom - 0.5)}
        >
          -
        </button>
        <button
          type="button"
          aria-label="Zoom in"
          disabled={zoom >= 3}
          onClick={() => scale(zoom + 0.5)}
        >
          +
        </button>
      </div>
      <div className="overflow-auto max-h-[52vh] mt-3 bg-slate-100">
        {image ? (
          <div className="relative" style={{ width: zoom * 100 + '%' }}>
            <img
              alt={kind + ' page ' + (page + 1)}
              src={image}
              className="w-full"
            />
            {box && (
              <span
                className="absolute ring-2 ring-amber-600 bg-yellow-300/30"
                style={{
                  left: box[0] * 100 + '%',
                  top: box[1] * 100 + '%',
                  width: box[2] * 100 + '%',
                  height: box[3] * 100 + '%',
                }}
              />
            )}
          </div>
        ) : error ? (
          'Preview unavailable. Reopen the document to retry.'
        ) : (
          'Loading private preview...'
        )}
      </div>
      <p className="my-3">
        {selection
          ? label(selection) +
            (box ? ' / source row highlighted' : ' / source row unavailable')
          : 'Select a field to locate its source.'}
      </p>
      <label>
        <input
          type="checkbox"
          checked={ai}
          onChange={(e) => enable(e.target.checked)}
        />{' '}
        Allow local Ollama to review extracted text for this retry
      </label>
      <button type="button" onClick={extractAgain}>
        Extract again
      </button>
    </aside>
  )
}

const fieldNames = {
  identity: 'Aadhaar / ID (last four)',
  pin: 'PIN code',
  issued: 'Issue date',
  expires: 'Expiry date (only if applicable)',
  certificate: 'Certificate / RD number',
  dob: 'Date of birth',
  registration: 'Registration number / USN',
  total: 'Maximum marks',
  obtained: 'Marks obtained',
  account: 'Account (last four)',
  ifsc: 'IFSC',
  sgpa: 'SGPA',
  cgpa: 'CGPA',
  branch_name: 'Academic branch',
  amount_paid: 'Amount paid',
}

export function Profile({ document }) {
  const { data, kind, change, go, award } = useScholar()
  const doc = document && data.docs[kind]
  const [selection, focus] = useState('')
  const [candidate, retry] = useState(null)
  const analysis = candidate?.analysis || doc?.analysis
  const groups = doc ? { [kind]: data.kinds[kind] } : data.groups
  if (doc && data.meta[kind]) {
    const keys = data.meta[kind].split(' ')
    const details = keys.filter((k) => !['issued', 'expires'].includes(k))
    if (details.length)
      groups[
        kind.includes('receipt') ? 'Receipt details' : 'Certificate details'
      ] = details.join(' ')
    if (keys.includes('expires')) groups['Validity'] = 'issued expires'
  }
  const [values, set] = useState(doc ? doc.values : data.profile)
  const [autoExpiry, enableExpiry] = useState(() =>
    Boolean(
      doc &&
      kind === 'Income' &&
      (!doc.values.expires ||
        doc.analysis?.sources?.expires?.startsWith('Calculated')),
    ),
  )
  const dates = certificateDates(values)
  function editField(k, value) {
    const next = { ...values, [k]: value }
    if (k === 'expires') enableExpiry(false)
    if (autoExpiry && ['issued', 'category'].includes(k))
      next.expires = certificateDates(next).expires || null
    set(next)
  }
  const [choices, resolve] = useState({})
  const submit = (e) => {
    e.preventDefault()
    change(
      'put',
      '/profile',
      {
        values,
        choices,
        kind: doc ? kind : null,
        confirmed: true,
        auto_expiry: autoExpiry,
      },
      doc ? (award ? 'Details' : 'Documents') : 'Overview',
    )
  }
  return (
    <form onSubmit={submit}>
      <h2>{doc ? 'Verify ' + documentName(kind) : 'Student profile'}</h2>
      <p className="my-3">
        {doc
          ? 'OCR suggestions are unverified. Correct them and leave unknown values blank.'
          : 'Only confirmed information is used. Leave optional fields empty.'}{' '}
        Enter only the last four digits for account and identity numbers.
      </p>
      {doc && analysis && (
        <aside className="panel">
          <h3>Document analysis</h3>
          <p>
            Suggested type: {documentName(analysis.detected) || 'Uncertain'} /
            Selected: {documentName(kind)}
          </p>
          {analysis.detected && analysis.detected !== kind && (
            <p role="alert" className="text-amber-800">
              Possible type mismatch. Check the original. If the selected type
              is wrong, delete the upload and select the correct type before
              uploading again.
            </p>
          )}
          {analysis.method && <p>Read using {analysis.method}</p>}
          <p>Local AI: {analysis.engine}</p>
          <p>
            {Object.keys(analysis.sources).length} fields extracted. Check each
            value before confirming.
          </p>
        </aside>
      )}
      <div className={doc ? 'grid xl:grid-cols-2 gap-4 items-start' : ''}>
        {doc && (
          <EvidenceViewer
            kind={kind}
            selection={selection}
            analysis={analysis}
            retry={retry}
          />
        )}
        <div className="min-w-0">
          {Object.entries(groups).map(([group, keys]) => (
            <section key={group} className="panel">
              <h3>{group}</h3>
              {group === 'Validity' && (
                <p className="mb-3">
                  {kind === 'Income' || kind === 'Category' ? (
                    <>
                      {permanentCaste(values.category)
                        ? 'SC/ST caste proof remains valid until cancelled. Confirm income validity separately.'
                        : kind === 'Income'
                          ? 'For Karnataka combined certificates, check the suggested five-year period. A printed date takes priority.'
                          : 'Check the dates printed on the caste certificate.'}
                      {autoExpiry && dates.renewal && (
                        <strong className="block">
                          Last valid day {dates.expires} · Renew by{' '}
                          {dates.renewal}
                        </strong>
                      )}
                      {kind === 'Income' && !autoExpiry && dates.renewal && (
                        <button
                          type="button"
                          onClick={() => {
                            enableExpiry(true)
                            set({ ...values, expires: dates.expires })
                          }}
                        >
                          Use five-year suggestion
                        </button>
                      )}
                    </>
                  ) : (
                    'Use printed dates only. Leave expiry blank if unspecified.'
                  )}
                </p>
              )}
              <div
                className={
                  doc
                    ? 'grid sm:grid-cols-2 gap-4'
                    : 'grid sm:grid-cols-2 xl:grid-cols-3 gap-4'
                }
              >
                {keys.split(' ').map((k) => {
                  const dest = doc ? data.mapping[kind]?.[k] || k : k
                  const suggestion = candidate?.values[k]
                  const source = doc?.analysis?.sources?.[k]
                  const manual =
                    doc &&
                    (values[k] !== doc.values[k] ||
                      source === 'Manual correction')
                  const strong =
                    doc?.analysis?.evidence?.[k]?.level === 'Strong evidence'
                  const type =
                    k in data.numbers
                      ? 'number'
                      : ['dob', 'issued', 'expires', 'payment_date'].includes(k)
                        ? 'date'
                        : k === 'email'
                          ? 'email'
                          : 'text'
                  const conflict =
                    doc &&
                    (!blank(values[k]) || data.sources[dest] === kind) &&
                    !blank(data.profile[dest]) &&
                    String(data.profile[dest]) !== String(values[k])
                  return (
                    <div key={k}>
                      <label>
                        {fieldNames[k] || label(k.replace(/^(sslc|puc)_/, ''))}{' '}
                        {k === 'income' ? '(annual ₹)' : ''}
                        <input
                          type={type}
                          onFocus={() => focus(k)}
                          min={type === 'number' ? 0 : undefined}
                          max={data.numbers[k]}
                          step="any"
                          placeholder="Unavailable"
                          maxLength={
                            ['identity', 'account'].includes(k) ? 8 : 200
                          }
                          value={values[k] ?? ''}
                          onChange={(e) => {
                            editField(k, e.target.value)
                            resolve({ ...choices, [k]: '' })
                          }}
                        />
                      </label>
                      {doc ? (
                        <div
                          className="text-xs mt-1"
                          style={{
                            color: blank(values[k])
                              ? '#64748b'
                              : manual
                                ? '#1d4ed8'
                                : strong
                                  ? '#047857'
                                  : '#92400e',
                          }}
                        >
                          {blank(values[k])
                            ? 'Unavailable'
                            : manual
                              ? 'Edited for review'
                              : strong
                                ? 'Strong evidence / verify'
                                : (source || 'Suggested') + ' / check original'}
                        </div>
                      ) : (
                        <small>{data.sources[dest]}</small>
                      )}
                      {!blank(suggestion) &&
                        String(suggestion) !== String(values[k] ?? '') && (
                          <button
                            className="mt-2"
                            type="button"
                            onClick={() => {
                              focus(k)
                              editField(k, suggestion)
                              resolve({ ...choices, [k]: '' })
                            }}
                          >
                            Use suggestion: {suggestion}
                          </button>
                        )}
                      {conflict && (
                        <label className="text-amber-800 block">
                          Conflict with {data.sources[dest]}
                          <select
                            required
                            value={choices[k] || ''}
                            onChange={(e) =>
                              resolve({ ...choices, [k]: e.target.value })
                            }
                          >
                            <option value="">Resolve conflict</option>
                            <option value="keep">
                              Keep {data.profile[dest]}
                            </option>
                            {!blank(values[k]) && (
                              <option value="replace">
                                Replace with reviewed value
                              </option>
                            )}
                          </select>
                        </label>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
      {doc && (
        <label className="block my-3">
          <input type="checkbox" required /> I checked the document type,
          validity and values.
        </label>
      )}
      <div className="row">
        <button className="primary">Confirm and save</button>
        <button type="button" onClick={() => go('Documents')}>
          My documents
        </button>
        {!doc && (
          <button
            type="button"
            onClick={() =>
              confirm(
                'Permanently delete your account, uploads and applications?',
              ) && change('delete', '/account', null, null, 'Account deleted')
            }
          >
            Delete account
          </button>
        )}
      </div>
    </form>
  )
}
