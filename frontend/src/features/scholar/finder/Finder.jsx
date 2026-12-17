import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  GraduationCap,
  ArrowRight,
  ArrowLeft,
  BookOpen,
  School,
  University,
  Microscope,
  Layers,
  Library,
  ShieldCheck,
  Check,
  SlidersHorizontal,
  Scale,
  ExternalLink,
} from 'lucide-react'
import { api, money } from '../session'
import ScholarEase from '../../../pages/ScholarEase'
import './finder.css'

const levels = [
  ['School', 'Up to class 10', BookOpen],
  ['PUC', 'Classes 11 and 12', School],
  ['Diploma', 'Technical and vocational', Layers],
  ['UG', 'Undergraduate degree', GraduationCap],
  ['PG', 'Postgraduate degree', University],
  ['Research', 'PhD and research', Microscope],
  ['Other', 'Explore all levels', Library],
]
const bands = [
  'Up to ₹1 lakh',
  'Over ₹1 lakh to ₹2.5 lakh',
  'Over ₹2.5 lakh to ₹4.5 lakh',
  'Over ₹4.5 lakh to ₹8 lakh',
  'Over ₹8 lakh to ₹10 lakh',
  'Above ₹10 lakh',
]
const categories = [
  'SC',
  'ST',
  'I',
  'II-A',
  'II-B',
  'III-A',
  'III-B',
  'General',
  'Other',
]
const titles = [
  'What are you studying?',
  'What is your annual family income?',
  'Which category applies to you?',
]
const hints = [
  'Choose your current level of education.',
  'Use the total from all sources before deductions.',
  'Use the category on your certificate. EWS and minority status are separate.',
]
const date = (d) =>
  d
    ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Check the current notice'
const benefit = (a) =>
  a.amount ? money(a.amount) + ' ' + a.amount_note : a.amount_note
const loan = (a) => a.id === 'ka-arya-vysya'
const title = (a) =>
  loan(a) ? 'Education loan' : a.guidance ? 'State guidance' : a.window
function Options({ choices, value, onChoose }) {
  return (
    <div className="sf-options">
      {choices.map(([key, text, Icon]) => (
        <button
          key={key}
          aria-pressed={value === key}
          onClick={() => onChoose(key)}
        >
          {Icon && <Icon size={22} />}
          <span>
            {Icon ? (
              <>
                <b>{key}</b>
                <small>{text}</small>
              </>
            ) : (
              text
            )}
          </span>
          {value === key && <Check size={17} />}
        </button>
      ))}
    </div>
  )
}
function Select({ title, values, value, change }) {
  return (
    <label>
      {title}
      <select
        value={value ?? ''}
        onChange={(e) => change(e.target.value || undefined)}
      >
        <option value="">Not sure / skip</option>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  )
}
function Wizard({ step, setStep, answers, update }) {
  const key = ['level', 'band', 'category'][step]
  const choices = [
    levels,
    bands.map((b, i) => [i, b]),
    categories.map((c) => [c, c.startsWith('I') ? 'Category ' + c : c]),
  ][step]
  return (
    <section className="sf-panel">
      <div className="sf-between">
        <strong className="sf-kicker">Step {step + 1} of 3</strong>
        <button className="sf-link" onClick={() => setStep(3)}>
          Browse all schemes
        </button>
      </div>
      <div className="sf-progress">
        {titles.map((t, i) => (
          <span key={t} className={i <= step ? 'filled' : ''} />
        ))}
      </div>
      <h1>{titles[step]}</h1>
      <p>{hints[step]}</p>
      <Options
        choices={choices}
        value={answers[key]}
        onChoose={(v) => update(key, v)}
      />
      {step === 0 && ['UG', 'Diploma', 'PG'].includes(answers.level) && (
        <div className="sf-row">
          {answers.level === 'UG' && (
            <Select
              title="Course"
              values={[
                'B.Tech / BE',
                'BSc',
                'BA',
                'BCom',
                'BCA',
                'MBBS',
                'Other',
              ]}
              value={answers.course}
              change={(v) => update('course', v)}
            />
          )}
          <Select
            title="Study year"
            values={[1, 2, 3, 4, 5, 6]}
            value={answers.year}
            change={(v) => update('year', v ? Number(v) : undefined)}
          />
        </div>
      )}
      <div className="sf-between sf-actions">
        {step > 0 ? (
          <button onClick={() => setStep(step - 1)}>
            <ArrowLeft size={16} />
            Back
          </button>
        ) : (
          <span />
        )}
        <div className="sf-row">
          <button
            className="sf-link"
            onClick={() => {
              update(key, undefined)
              setStep(step + 1)
            }}
          >
            Skip
          </button>
          <button
            className="sf-main"
            disabled={answers[key] === undefined}
            onClick={() => setStep(step + 1)}
          >
            {step === 2 ? 'Find scholarships' : 'Continue'}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </section>
  )
}
function Compare({ items, open }) {
  return (
    <section className="sf-panel">
      <h2>Compare your shortlist</h2>
      {items.some((a) => a.overlap) && (
        <div className="sf-info">
          Potential overlap · At least one scheme restricts other funding. Check
          both providers before accepting support.
        </div>
      )}
      <p>
        Compare support for the same period. Check restrictions before accepting
        two awards.
      </p>
      <div className="sf-grid">
        {items.map((a) => (
          <article key={a.id}>
            <h3>{a.name}</h3>
            <p>
              {a.status} · {a.documents.join(' / ') || 'See notice'}
            </p>
            <strong>{benefit(a)}</strong>
            <p>{date(a.deadline)}</p>
            <p>{a.overlap || 'Check combination rules with the provider.'}</p>
            <button onClick={() => open(a.id)}>View details</button>
          </article>
        ))}
      </div>
    </section>
  )
}
function Details({ a, answers, update, back, apply, loading }) {
  const questions = a.reasons.filter(
    (r) =>
      r.question &&
      !(r.question === 'girl' && answers.gender) &&
      !(r.question === 'degree' && answers.level === 'UG'),
  )
  return (
    <section className="sf-panel">
      <button className="sf-link" onClick={back}>
        <ArrowLeft size={16} />
        All results
      </button>
      <h1>{a.name}</h1>
      <strong>{benefit(a)}</strong>
      <p>{a.description}</p>
      <p>{a.instructions}</p>
      <div className="sf-info">
        {a.guidance ? (
          'Application dates are unconfirmed. Use this listing for planning only.'
        ) : (
          <>
            Student window · {date(a.opens)} – {date(a.deadline)}
            <br />
            {a.institute_deadline && (
              <>
                Institute verification by {date(a.institute_deadline)} ·
                Corrections by {date(a.correction_deadline)}
              </>
            )}
          </>
        )}
      </div>
      <h2>{a.status}</h2>
      {a.reasons.map((r) => (
        <div className="sf-condition" key={r.key}>
          <span>{r.label}</span>
          <b>
            {r.met === true ? 'Met' : r.met === false ? 'Unmet' : 'Unknown'}
          </b>
        </div>
      ))}
      {questions.length > 0 && (
        <>
          <h2>Refine this match</h2>
          <p>
            Optional answers only affect this listing. Choose Yes if the
            statement applies to you.
          </p>
          {questions.map((r) => (
            <Select
              key={r.key}
              title={r.label}
              values={['Yes', 'No']}
              value={
                answers.responses?.[r.key] === undefined
                  ? ''
                  : answers.responses[r.key]
                    ? 'Yes'
                    : 'No'
              }
              change={(v) =>
                update('responses', {
                  ...answers.responses,
                  [r.key]: v === undefined ? undefined : v === 'Yes',
                })
              }
            />
          ))}
        </>
      )}
      <h2>Documents to prepare</h2>
      <p>
        {a.documents.join(' · ') || 'Check the notice'} · Confirm the full list
        with the provider.
      </p>
      {a.overlap && <div className="sf-info">{a.overlap}</div>}
      <div className="sf-row">
        <a href={a.source} target="_blank" rel="noreferrer">
          Source reviewed {date(a.verified)} <ExternalLink size={14} />
        </a>
        <a href={a.portal} target="_blank" rel="noreferrer">
          Provider portal <ExternalLink size={14} />
        </a>
      </div>
      <div className="sf-actions sf-between">
        <p>Sign in to prepare. Submit on the official portal.</p>
        {a.status !== 'Excluded' &&
          ['Open', 'Check notice'].includes(a.window) && (
            <button
              className="sf-main"
              disabled={loading}
              onClick={() => apply(a.id)}
            >
              {a.guidance ? 'Prepare documents' : 'Apply now'}
              <ArrowRight size={16} />
            </button>
          )}
      </div>
    </section>
  )
}
function Results({ answers, update, edit, apply, reset, selected, open }) {
  const [items, setItems] = useState([])
  const [filter, filterBy] = useState(
    Object.values(answers).some((v) => v != null) ? 'Recommended' : 'All',
  )
  const [sort, sortBy] = useState('Priority')
  const [list, choose] = useState([])
  const [compare, toggle] = useState(false)
  const [error, fail] = useState(false)
  const [loading, wait] = useState(true)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    wait(true)
    fail(false)
    api
      .post('/finder/matches', answers, {
        signal: controller.signal,
        timeout: 15000,
      })
      .then(({ data }) => {
        if (!controller.signal.aborted) setItems(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
      .finally(() => {
        if (!controller.signal.aborted) wait(false)
      })
    return () => controller.abort()
  }, [answers, attempt])
  const detail = items.find((a) => a.id === selected)
  const shown = items.filter(
    (a) =>
      filter === 'All' ||
      (filter === 'Recommended'
        ? a.status !== 'Excluded' &&
          !['Closed', 'Upcoming'].includes(a.window) &&
          !loan(a)
        : filter === a.jurisdiction),
  )
  if (sort === 'Deadline')
    shown.sort((a, b) =>
      (a.deadline || '9999').localeCompare(b.deadline || '9999'),
    )
  if (sort === 'Annual support') shown.sort((a, b) => b.amount - a.amount)
  if (error)
    return (
      <div role="alert" className="sf-panel">
        Could not load current listings.{' '}
        <button onClick={() => retry(attempt + 1)}>Try again</button>
        <button onClick={reset}>Start over</button>
      </div>
    )
  if (detail)
    return (
      <div aria-busy={loading}>
        <Details
          a={detail}
          loading={loading}
          answers={answers}
          update={update}
          back={() => open(null)}
          apply={(id) => {
            if (!loading) apply(id)
          }}
        />
      </div>
    )
  return (
    <>
      <section className="sf-panel sf-summary">
        <div className="sf-between">
          <h1>Your matches</h1>
          <button className="sf-link" onClick={reset}>
            Start over
          </button>
        </div>
        <div className="sf-row">
          {[
            answers.level || 'All levels',
            bands[answers.band] || 'Income skipped',
            answers.category || 'Category skipped',
          ].map((v, i) => (
            <button key={i} onClick={() => edit(i)}>
              {v} · Edit
            </button>
          ))}
        </div>
        <details>
          <summary>
            <SlidersHorizontal size={16} /> Refine matches
          </summary>
          <div className="sf-row">
            <Select
              title="Karnataka domicile"
              values={['Yes', 'No']}
              value={
                answers.domicile === undefined
                  ? ''
                  : answers.domicile
                    ? 'Yes'
                    : 'No'
              }
              change={(v) =>
                update('domicile', v === undefined ? undefined : v === 'Yes')
              }
            />
            <Select
              title="Gender for eligibility"
              values={['Female', 'Male']}
              value={answers.gender}
              change={(v) => update('gender', v)}
            />
          </div>
        </details>
        <p>
          Open matches and relevant SSP routes come first. Priority does not
          predict selection.
        </p>
      </section>
      <div className="sf-between sf-tools">
        <div className="sf-row">
          {['Recommended', 'Karnataka', 'National', 'All'].map((f) => (
            <button
              key={f}
              aria-pressed={filter === f}
              onClick={() => filterBy(f)}
            >
              {f}
            </button>
          ))}
        </div>
        <select
          aria-label="Sort results"
          value={sort}
          onChange={(e) => sortBy(e.target.value)}
        >
          {['Priority', 'Deadline', 'Annual support'].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      <div className="sf-between sf-count">
        <strong role="status">
          {loading ? 'Checking conditions…' : shown.length + ' listings'}
        </strong>
        <button disabled={list.length < 2} onClick={() => toggle(!compare)}>
          <Scale size={17} />
          {compare ? 'Hide comparison' : 'Compare'} ({list.length}/3)
        </button>
      </div>
      {compare && list.length >= 2 && (
        <Compare items={items.filter((a) => list.includes(a.id))} open={open} />
      )}
      {!shown.length && !loading && (
        <section className="sf-panel">
          <h2>No matches in this catalogue yet</h2>
          <p>
            Try other filters or review the conditions for excluded schemes.
          </p>
          <button onClick={() => filterBy('All')}>See all listings</button>
        </section>
      )}
      <div className="sf-grid">
        {shown.map((a) => {
          const reason =
            a.reasons.find((r) => r.met === false) ||
            a.reasons.find((r) => r.met === null)
          const picked = list.includes(a.id)
          return (
            <article key={a.id}>
              <div className="sf-between">
                <span className="sf-kicker">
                  {a.jurisdiction} · {title(a)}
                </span>
                <input
                  type="checkbox"
                  aria-label={'Compare ' + a.name}
                  checked={picked}
                  disabled={!picked && list.length === 3}
                  onChange={() =>
                    choose(
                      picked
                        ? list.filter((id) => id !== a.id)
                        : [...list, a.id],
                    )
                  }
                />
              </div>
              <h2>{a.name}</h2>
              {a.window === 'Open' && a.status === 'Potential match' && (
                <b className="sf-priority">
                  High priority · All listed criteria matched
                </b>
              )}
              {a.id.startsWith('ka-ssp') &&
                a.status !== 'Excluded' &&
                answers.category &&
                answers.category !== 'Other' && (
                  <b className="sf-priority">SSP route for your category</b>
                )}
              <div className="sf-benefit">{benefit(a)}</div>
              <p>
                {a.deadline
                  ? 'Student deadline · ' + date(a.deadline)
                  : 'Dates pending confirmation'}
              </p>
              <div className="sf-score">
                <b>{a.status}</b> ·{' '}
                {a.reasons.filter((r) => r.met === true).length} of{' '}
                {a.reasons.length} conditions met
              </div>
              <p>
                {reason
                  ? (reason.met === false ? 'Unmet · ' : 'Check · ') +
                    reason.label
                  : 'All listed conditions match your answers.'}
              </p>
              <div className="sf-row sf-bottom">
                <button onClick={() => open(a.id)}>View details</button>
                {a.window === 'Open' && a.status !== 'Excluded' && (
                  <button
                    disabled={loading}
                    className="sf-main"
                    onClick={() => apply(a.id)}
                  >
                    Apply now
                  </button>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}

export default function Finder() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [step, setStep] = useState(0)
  const [answers, set] = useState({})
  const [selected, open] = useState(null)
  const start = useRef(null)
  const workspace = pathname !== '/scholarship' && pathname !== '/scholarship/'
  const aid = pathname.match(
    /^\/scholarship\/apply\/([a-z][a-z0-9_-]{0,40})$/,
  )?.[1]
  function reset() {
    set({})
    open(null)
    setStep(0)
  }
  function update(key, value) {
    if (answers[key] === value) return
    set((old) => ({
      ...old,
      ...(key === 'level'
        ? { course: undefined, year: undefined, responses: {} }
        : {}),
      ...(['category', 'year', 'course'].includes(key)
        ? { responses: {} }
        : {}),
      [key]: value,
    }))
  }
  useEffect(() => {
    let timer
    const restart = () => {
      clearTimeout(timer)
      timer = setTimeout(reset, 15 * 60 * 1000)
    }
    restart()
    const events = ['pointerdown', 'keydown', 'input']
    events.forEach((e) => window.addEventListener(e, restart))
    return () => {
      clearTimeout(timer)
      events.forEach((e) => window.removeEventListener(e, restart))
    }
  }, [])
  useEffect(() => {
    if (!workspace) {
      start.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
  }, [step, selected, workspace])
  if (workspace)
    return (
      <ScholarEase
        key={pathname}
        intent={aid}
        guest={answers}
        forget={reset}
        back={() => navigate('/scholarship')}
      />
    )
  return (
    <div
      ref={start}
      tabIndex={-1}
      className={'sf ' + (step < 3 ? 'sf-wizard' : '')}
    >
      <div className="sf-between sf-brand">
        <span>
          <GraduationCap /> ScholarEase
        </span>
        <button onClick={() => navigate('/scholarship/workspace')}>
          Sign in
        </button>
      </div>
      {step < 3 ? (
        <Wizard {...{ step, setStep, answers, update }} />
      ) : (
        <Results
          {...{ answers, update, reset, selected, open }}
          edit={setStep}
          apply={(id) => navigate('/scholarship/apply/' + id)}
        />
      )}
      <p className="sf-foot">
        <ShieldCheck size={17} /> No account needed to explore. Guest answers
        clear on refresh or after 15 minutes of inactivity.
      </p>
    </div>
  )
}
