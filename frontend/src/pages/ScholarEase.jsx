import { useState, useEffect } from 'react'
import { GraduationCap, Bell } from 'lucide-react'
import { Session, api, tabs } from '../features/scholar/session'
import { Overview } from '../features/scholar/Overview'
import { Documents } from '../features/scholar/Documents'
import { Profile } from '../features/scholar/Profile'
import { Discover, Details, Application } from '../features/scholar/Awards'
import { Admin } from '../features/scholar/Admin'
import Spinner from '../components/common/Spinner'
import { Conflicts } from '../features/scholar/Conflicts'
import './scholar.css'

export default function ScholarEase() {
  const [examples, showExamples] = useState(false)
  const [token, setToken] = useState('')
  const [data, setData] = useState()
  const [page, go] = useState('Overview')
  const [notice, tell] = useState('')
  const [busy, setBusy] = useState(false)
  const [kind, choose] = useState('Auto')
  const [id, select] = useState('')
  const [register, setRegister] = useState(false)
  const [progress, setProgress] = useState(null)
  const auth = (t) => ({ Authorization: 'Bearer ' + t })
  function clear() {
    showExamples(false)
    setRegister(false)
    setData(null)
    setToken('')
    select('')
    choose('Auto')
    go('Overview')
  }
  async function run(job) {
    setBusy(true)
    tell('')
    try {
      await job()
    } catch (e) {
      if (e.response?.status === 401) clear()
      tell(
        e.response?.data?.detail ||
          'Could not reach ScholarEase. Check the API connection and retry.',
      )
    } finally {
      setBusy(false)
      setProgress(null)
    }
  }
  async function refresh(t = token, demo = examples) {
    const { data: s } = await api.get('/snapshot', {
      headers: auth(t),
      params: { include_demo: demo },
    })
    setData(s)
    return s
  }
  function sign(e) {
    e.preventDefault()
    const credentials = Object.fromEntries(new FormData(e.target))
    run(async () => {
      const { data: r } = await api.post(
        register ? '/register' : '/login',
        credentials,
      )
      const s = await refresh(r.token)
      setToken(r.token)
      go(s.admin ? 'Catalogue' : s.onboard ? 'Overview' : 'Documents')
    })
  }
  function change(method, url, body, next, message = 'Changes saved') {
    return run(async () => {
      const response = await api.request({
        method,
        url,
        data: body,
        headers: auth(token),
        params: { rev: data.rev },
        onUploadProgress:
          url === '/documents'
            ? (e) =>
                setProgress(
                  Math.floor((e.loaded * 100) / (e.total || e.loaded)),
                )
            : undefined,
      })
      if (['/logout', '/account'].includes(url)) {
        clear()
        tell(message)
        return
      }
      await refresh()
      if (url === '/documents' && method === 'post') choose(response.data.kind)
      if (next) go(next)
      tell(message)
    })
  }
  useEffect(() => {
    if (!token) return
    const timer = setTimeout(() => {
      clear()
      tell('Session expired. Sign in again.')
    }, 3600000)
    return () => clearTimeout(timer)
  }, [token])
  const award = data?.awards.find((a) => a.id === id)
  function details(a) {
    select(a.id)
    go('Details')
  }
  function work(a, body, next) {
    change('put', '/work/' + a.id, body, next)
  }
  const value = {
    data,
    page,
    go,
    kind,
    choose,
    award,
    change,
    work,
    details,
    run,
    tell,
    headers: auth(token),
    progress,
  }
  return (
    <Session.Provider value={value}>
      <div className="ease mx-auto max-w-6xl p-3 md:p-7">
        <header className="flex items-center gap-3 flex-wrap mb-5">
          <GraduationCap size={36} className="text-primary-600" />
          <h1 className="text-2xl font-bold mr-auto">ScholarEase AI</h1>
          {data && (
            <>
              <button onClick={() => run(() => refresh())}>Refresh</button>
              <button
                onClick={() =>
                  change('post', '/logout', null, null, 'Signed out')
                }
              >
                Sign out
              </button>
            </>
          )}
        </header>
        {notice && (
          <div
            role="status"
            className="sticky top-0 z-10 p-3 bg-amber-50 text-amber-950 border rounded-lg mb-4"
          >
            {notice} <button onClick={() => tell('')}>Dismiss</button>
          </div>
        )}
        {busy && (
          <div role="status" className="flex gap-3 mb-3">
            <Spinner size="sm" />
            {progress === null
              ? 'Loading…'
              : progress < 100
                ? 'Uploading ' + progress + '%'
                : 'Processing locally…'}
          </div>
        )}
        <fieldset disabled={busy} className="min-w-0">
          {!data ? (
            <form
              onSubmit={sign}
              className="panel max-w-md mx-auto mt-10 grid gap-4"
            >
              <h2>{register ? 'Create a student account' : 'Welcome back'}</h2>
              <p>
                Use fictional information and synthetic documents only. Your
                session lasts one hour. Sign in again after refreshing the
                browser.
              </p>
              <label>
                Username
                <input
                  name="username"
                  minLength={3}
                  maxLength={48}
                  pattern="[a-zA-Z0-9_.\-]+"
                  required
                  autoComplete="username"
                />
              </label>
              <label>
                Password · 12 or more characters
                <input
                  type="password"
                  minLength={12}
                  maxLength={128}
                  required
                  name="password"
                  autoComplete={register ? 'new-password' : 'current-password'}
                />
              </label>
              <button className="primary">
                {register ? 'Register' : 'Sign in'}
              </button>
              <button type="button" onClick={() => setRegister(!register)}>
                {register ? 'Use existing account' : 'Create account'}
              </button>
            </form>
          ) : data.admin ? (
            <Admin />
          ) : (
            <>
              <nav
                aria-label="Scholarship workspace"
                className="flex flex-wrap gap-2 my-4"
              >
                {tabs.map((t) => (
                  <button
                    key={t}
                    aria-current={t === page ? 'page' : undefined}
                    onClick={() => {
                      tell('')
                      go(t)
                    }}
                  >
                    {t === 'Alerts' ? (
                      <>
                        <Bell size={16} /> {t} ({data.alerts.length})
                      </>
                    ) : (
                      t
                    )}
                  </button>
                ))}
              </nav>
              <p className="mb-4">
                Development workspace · Use synthetic files only. The provider
                makes the final eligibility decision.
              </p>
              {['Overview', 'Discover', 'Saved', 'Tracker'].includes(page) && (
                <div className="row mb-4">
                  <strong>
                    {examples
                      ? 'Includes fictional examples'
                      : 'Real scholarships'}
                  </strong>
                  <button
                    onClick={() =>
                      run(async () => {
                        await refresh(token, !examples)
                        showExamples(!examples)
                        select('')
                      })
                    }
                  >
                    {examples ? 'Hide demos' : 'Include demos'}
                  </button>
                </div>
              )}
              {['Overview', 'Documents', 'Verify'].includes(page) && (
                <Conflicts conflicts={data.conflicts} />
              )}
              {page === 'Overview' && <Overview />}
              {page === 'Documents' && <Documents />}
              {page === 'Verify' && <Profile key={kind + data.rev} document />}
              {page === 'Profile' && <Profile key={data.rev} />}
              {['Saved', 'Discover', 'Tracker'].includes(page) && (
                <Discover key={page} />
              )}
              {page === 'Details' && award && <Details />}
              {['Form', 'Preview'].includes(page) && award && (
                <Application key={page + data.rev} />
              )}
              {page === 'Alerts' && (
                <section className="panel">
                  <h2>Notifications</h2>
                  {data.alerts.length
                    ? data.alerts.map((s, i) => (
                        <p className="py-3 border-b" key={i}>
                          {s}
                        </p>
                      ))
                    : 'You’re all caught up.'}
                </section>
              )}
            </>
          )}
        </fieldset>
      </div>
    </Session.Provider>
  )
}
