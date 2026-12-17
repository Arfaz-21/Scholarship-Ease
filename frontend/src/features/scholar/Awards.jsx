import { AwardHelp, compareMatch } from './AwardHelp'
import { useState } from 'react'
import { Bookmark } from 'lucide-react'
import { useScholar, label, money, blank } from './session'

export function status(a) {
  if (a.work.report) return a.work.report + ' · student reported'
  if (a.ready) return 'Application Ready'
  if (
    a.eligibility === 'Applications Closed' ||
    a.eligibility === 'Not Eligible'
  )
    return a.eligibility
  if (!a.demo) return a.eligibility
  if (a.missing) return 'Documents Pending'
  if (
    a.eligibility === 'Eligibility Uncertain' ||
    a.fields.some((f) => f.conflict || f.unresolved || (f.source && !f.valid))
  )
    return 'Profile Verification Pending'
  if (a.work.draft) return 'Form Preparation In Progress'
  return a.opens > a.today ? 'Opening soon' : 'Saved'
}

export function Discover() {
  const { data, page, details, work } = useScholar()
  const [filters, set] = useState({})
  function control(k, options, type = 'text') {
    const props = {
      value: filters[k] || '',
      onChange: (e) => set({ ...filters, [k]: e.target.value }),
    }
    return (
      <label key={k}>
        {label(k)}
        {options ? (
          <select {...props}>
            <option value="">All</option>
            {[...new Set(options)].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : (
          <input {...props} type={type} />
        )}
      </label>
    )
  }
  const f = filters
  const list = data.awards
    .filter((a) => {
      if (
        (page === 'Saved' && !a.work.saved) ||
        (page === 'Tracker' && !Object.keys(a.work).length && !a.ready)
      )
        return false
      if (
        ![a.name, a.provider, a.description]
          .join(' ')
          .toLowerCase()
          .includes((f.search || '').toLowerCase())
      )
        return false
      if (
        ['provider', 'sector', 'eligibility'].some((k) => f[k] && a[k] !== f[k])
      )
        return false
      if (
        a.amount < Number(f.minimum_amount || 0) ||
        a.readiness < Number(f.minimum_readiness || 0) ||
        (f.closing_by && (!a.deadline || a.deadline > f.closing_by))
      )
        return false
      return ['state', 'course'].every(
        (k) =>
          !f[k] ||
          a.rules
            .filter((r) => r.field === k)
            .every((r) =>
              r.values.some((v) =>
                v.toLowerCase().includes(f[k].toLowerCase()),
              ),
            ),
      )
    })
    .sort((a, b) =>
      f.sort === 'Best match'
        ? compareMatch(a, b, data.today)
        : f.sort === 'Highest amount'
          ? b.amount - a.amount
          : f.sort === 'Readiness'
            ? b.readiness - a.readiness
            : Number(a.deadline < data.today) -
                Number(b.deadline < data.today) ||
              (a.deadline || '9999').localeCompare(b.deadline || '9999'),
    )
  return (
    <>
      <h2>
        {page} · {list.length}
      </h2>
      <details className="panel mt-3">
        <summary>Search, filter and sort</summary>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-4">
          {control('search')}
          {['provider', 'sector', 'eligibility'].map((k) =>
            control(
              k,
              data.awards.map((a) => a[k]),
            ),
          )}
          {control('state')}
          {control('course')}
          {control('minimum_amount', null, 'number')}
          {control('minimum_readiness', null, 'number')}
          {control('closing_by', null, 'date')}
          {control('sort', [
            'Deadline',
            'Best match',
            'Highest amount',
            'Readiness',
          ])}
          <button onClick={() => set({})}>Clear filters</button>
        </div>
      </details>
      {f.sort === 'Best match' && (
        <p className="my-3">
          Potential matches come first, then open applications, document
          readiness, earlier deadlines and higher amounts.
        </p>
      )}
      {!list.length && (
        <p>No scholarships here yet. Try Discover or clear your filters.</p>
      )}
      {page === 'Discover' && (
        <aside className="panel">
          <h3>Karnataka state schemes</h3>
          <p>
            Sanchi Honnamma, Sir C.V. Raman and fee reimbursements require
            confirmation from the department. Current state rules and dates have
            not been verified here.
          </p>
          <a
            href="https://dce.karnataka.gov.in/info-2/Student+Scholarships/en"
            target="_blank"
            rel="noreferrer"
          >
            Check Karnataka Collegiate Education
          </a>
        </aside>
      )}
      <div className="grid xl:grid-cols-2 gap-4">
        {list.map((a) => (
          <article className="panel" key={a.id}>
            <small>
              {a.demo ? 'DEMO · ' : ''}
              {a.provider} · {a.sector}
            </small>
            <h3>{a.name}</h3>
            <div className="row">
              <strong className="text-teal-800 text-xl">
                {a.amount ? money(a.amount) : 'Variable'}{' '}
                {!a.demo && <small>{a.amount_note}</small>}
              </strong>
              {a.guidance
                ? 'Check current notice'
                : a.deadline < data.today
                  ? 'Closed'
                  : 'Closes'}{' '}
              {a.deadline}
            </div>
            <p className="font-semibold my-2">{a.eligibility}</p>
            {!a.demo ? (
              <Summary a={a} />
            ) : (
              <>
                <progress
                  aria-label="Document readiness"
                  value={a.readiness}
                  max="100"
                />
                <p>
                  {a.readiness}% documents ready · {a.missing} outstanding
                </p>
              </>
            )}
            {page === 'Tracker' && (
              <p className="my-3 font-bold">
                {status({ ...a, today: data.today })}
              </p>
            )}
            <div className="row">
              <button className="primary" onClick={() => details(a)}>
                {a.demo ? 'View details' : 'Check eligibility'}
              </button>
              <button onClick={() => work(a, { saved: !a.work.saved })}>
                <Bookmark size={15} />
                {a.work.saved ? 'Unsave' : 'Save'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  )
}

function Checklist() {
  const { award: a, choose, go } = useScholar()
  return (
    <section className="panel">
      <h3>
        {!a.demo && 'Sample checklist only - '}Documents · {a.readiness}% ready
      </h3>
      {!a.documents.length && 'No documents required.'}
      {a.documents.map((d, i) => {
        const c = a.checklist[i]
        return (
          <div key={i} className="row">
            <span>
              {d.kind} {d.bank}
              {d.kind === 'Category' &&
                c.source_kind === 'Income' &&
                ' · Covered by income and caste certificate'}
              {d.when &&
                ' · if ' +
                  d.when.field +
                  ' ' +
                  d.when.op +
                  ' ' +
                  d.when.values.join(', ')}
            </span>
            {c.applies === null ? (
              <button onClick={() => go('Profile')}>
                Confirm {d.when.field}
              </button>
            ) : (
              c.status
            )}
            {c.applies &&
              !['Available', 'Not applicable'].includes(c.status) && (
                <button
                  onClick={() => {
                    choose(c.source_kind || d.kind)
                    go('Documents')
                  }}
                >
                  Upload or review
                </button>
              )}
          </div>
        )
      })}
    </section>
  )
}

function Portal({ a }) {
  return (
    <p className="my-4">
      {a.demo
        ? 'Fictional scholarship. This portal link is for reference only. '
        : ''}
      <a href={a.portal} target="_blank" rel="noopener noreferrer">
        Visit official portal ↗
      </a>
    </p>
  )
}

function Summary({ a }) {
  const unknown = a.checks.filter((c) => c === null).length
  const failed = a.checks.filter((c) => c === false).length
  return (
    <div className="my-3">
      <small>
        {a.cycle} / {a.checks.filter(Boolean).length} of {a.checks.length}{' '}
        conditions met
      </small>
      <p
        className={
          failed ? 'text-red-700' : unknown ? 'text-amber-800' : 'text-teal-800'
        }
      >
        {a.eligibility === 'Applications Closed'
          ? 'Student deadline passed.'
          : failed
            ? failed + ' conditions failed. Review the details below.'
            : unknown
              ? unknown + ' conditions need confirmation.'
              : 'All screened conditions met. The provider decides selection.'}
      </p>
    </div>
  )
}

export function Details() {
  const { award: a, go, work, data } = useScholar()
  return (
    <>
      <section className="panel">
        <small>
          {a.demo ? 'DEMO · Fictional rules · ' : ''}
          {a.provider}
        </small>
        <h2>
          {a.name} · {a.amount ? money(a.amount) : 'Variable'}{' '}
          {!a.demo && <small>{a.amount_note}</small>}
        </h2>
        <p>{a.description}</p>
        <p>
          {a.guidance
            ? 'Application dates unconfirmed'
            : a.opens + ' – ' + a.deadline}
        </p>
        <p className="my-3">{a.instructions}</p>
        <a href={a.source} target="_blank" rel="noreferrer">
          Information source
        </a>{' '}
        · {a.verified || 'Unverified example'}
        <Portal a={a} />
        {a.overlap && <p>{a.overlap}</p>}
        <AwardHelp key={a.id} award={a} />
        <div className="row">
          {a.fields.length > 0 && (
            <button className="primary" onClick={() => go('Form')}>
              {a.demo ? 'Prepare demo form' : 'Prepare private draft'}
            </button>
          )}
          <button onClick={() => work(a, { saved: !a.work.saved })}>
            {a.work.saved ? 'Unsave' : 'Save scholarship'}
          </button>
        </div>
      </section>
      <section className="panel">
        <h3>{a.eligibility}</h3>
        {!a.demo && (
          <>
            <Summary a={a} />
            <p>
              Source reviewed {a.verified}.{' '}
              {a.guidance
                ? 'Check the latest department conditions.'
                : a.institute_deadline
                  ? 'Institute verification by ' + a.institute_deadline + '.'
                  : ''}
              Confirm any changes on the provider portal.
            </p>
            {a.faq && (
              <a href={a.faq} target="_blank" rel="noreferrer">
                Official FAQ
              </a>
            )}
          </>
        )}
        {!a.rules.length &&
          !Object.keys(a.questions).length &&
          'No additional eligibility conditions.'}
        {a.rules.map((r, i) => (
          <div className="row" key={i}>
            {r.field === 'income'
              ? 'Annual family income'
              : r.field === 'year'
                ? 'Current study year'
                : label(r.field)}{' '}
            {{ in: 'must be', min: 'at least', max: 'at most' }[r.op]}{' '}
            {r.values
              .map((v) => (r.field === 'income' ? money(Number(v)) : v))
              .join(' or ')}
            <span>Profile: {data.profile[r.field] ?? 'Unknown'}</span>
            <strong>
              {a.checks[i] === null
                ? 'Information missing'
                : a.checks[i]
                  ? 'Satisfied'
                  : 'Not satisfied'}
            </strong>
          </div>
        ))}
        <button onClick={() => go('Profile')}>Review profile</button>
        {Object.keys(a.questions).length > 0 && (
          <div className="mt-5">
            <h3>Confirm the remaining conditions</h3>
            <p>
              Each answer is saved and rechecked immediately. Choose Unsure if
              you cannot confirm a condition.
            </p>
            {Object.entries(a.questions).map(([key, prompt]) => {
              const answer = a.responses[key]
              const locked = key === 'girl' && a.gender_from_profile
              return (
                <div className="border-t py-3 mt-2" key={key}>
                  <label>
                    {prompt}
                    <select
                      disabled={locked}
                      value={answer === null ? '' : String(answer)}
                      onChange={(e) =>
                        work(a, {
                          answer: key,
                          value:
                            e.target.value === ''
                              ? null
                              : e.target.value === 'true',
                        })
                      }
                    >
                      <option value="">Unsure</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </label>
                  <p
                    className={
                      answer === false ? 'text-red-700' : 'text-slate-600'
                    }
                  >
                    {answer === null
                      ? 'Information missing'
                      : answer
                        ? 'Satisfied'
                        : 'Not satisfied'}{' '}
                    {locked && ' - from Profile'}
                  </p>
                </div>
              )
            })}
            <div aria-live="polite">
              <h3>{a.eligibility}</h3>
              <Summary a={a} />
            </div>
          </div>
        )}
      </section>
      <Checklist />
      <section className="panel">
        <h3>{status({ ...a, today: data.today })}</h3>
        <label>
          External progress · self-reported only
          <select
            value={a.work.report || ''}
            onChange={(e) => work(a, { report: e.target.value })}
          >
            <option value="">No report</option>
            {['Applied externally', 'Approved', 'Rejected'].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </section>
    </>
  )
}

export function Application() {
  const { award: a, page, go, work, data } = useScholar()
  const [draft, set] = useState(a.work.draft || {})
  const preview = page === 'Preview'
  const valid = a.fields.every((f) => f.valid && !f.conflict)
  return (
    <>
      <section className="panel">
        <h2>
          {a.name} · {a.demo ? 'Demo' : 'Private'}{' '}
          {preview ? 'preview' : 'application'}
        </h2>
        <p>
          This practice form is unofficial. Nothing is submitted to a provider.
          Save your draft before leaving.
        </p>
        {a.fields.map((f) => {
          const manual = Object.hasOwn(draft, f.key)
          const value = (manual ? draft[f.key] : data.profile[f.source]) ?? ''
          function update(v) {
            set({ ...draft, [f.key]: v })
          }
          const props = {
            id: f.key,
            value,
            onChange: (e) => update(e.target.value),
          }
          return (
            <fieldset key={f.key} className="my-4 border-b pb-3">
              <legend className="font-semibold">
                {label(f.key)}
                {f.required ? ' *' : ''}
              </legend>
              {preview ? (
                <strong>{String(value)}</strong>
              ) : f.unresolved ? (
                <p>Confirm {f.when.field} in Profile first.</p>
              ) : f.type === 'radio' ? (
                f.options.map((o) => (
                  <label key={o} className="mr-4">
                    <input
                      type="radio"
                      name={f.key}
                      checked={value === o}
                      onChange={() => update(o)}
                    />{' '}
                    {o}
                  </label>
                ))
              ) : f.type === 'checkbox' ? (
                <label>
                  <input
                    type="checkbox"
                    checked={value === true}
                    onChange={(e) => update(e.target.checked)}
                  />{' '}
                  {label(f.key)}
                </label>
              ) : f.type === 'select' ? (
                <select {...props} aria-label={label(f.key)}>
                  <option value="">Choose</option>
                  {f.options.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  {...props}
                  aria-label={label(f.key)}
                  type={f.type}
                  step="any"
                  maxLength={200}
                />
              )}
              <div>
                <small>
                  {manual
                    ? 'Manual entry'
                    : blank(value)
                      ? 'Enter value'
                      : 'Autofilled from ' + label(f.source)}
                </small>
                {!preview && manual && f.source && (
                  <button
                    onClick={() => {
                      const next = { ...draft }
                      delete next[f.key]
                      set(next)
                    }}
                  >
                    Restore profile on save
                  </button>
                )}
              </div>
              {f.required && f.source && blank(data.profile[f.source]) && (
                <p className="text-amber-800">
                  Confirm {label(f.source)} in Profile to validate this field.
                </p>
              )}
              {(!f.valid || f.conflict) && (
                <p className="text-amber-800">
                  {f.conflict
                    ? 'Differs from verified profile. Update Profile or restore its value.'
                    : 'Missing or invalid saved value. Save to recheck.'}
                </p>
              )}
            </fieldset>
          )
        })}
        <p>
          {a.ready
            ? 'Application ready'
            : !a.demo
              ? 'Practice only. Verify documents and submit separately on the official portal.'
              : 'Preparation incomplete. Review eligibility, dates, fields and documents.'}
        </p>
        <div className="row">
          {preview ? (
            <button onClick={() => go('Form')}>Edit</button>
          ) : (
            <>
              <button className="primary" onClick={() => work(a, { draft })}>
                Save and validate
              </button>
              <button
                disabled={
                  !valid ||
                  JSON.stringify(draft) !== JSON.stringify(a.work.draft || {})
                }
                onClick={() => go('Preview')}
              >
                Preview saved form
              </button>
            </>
          )}
          <button onClick={() => go('Details')}>Return to details</button>
        </div>
        {preview && <Portal a={a} />}
      </section>
      <Checklist />
    </>
  )
}
