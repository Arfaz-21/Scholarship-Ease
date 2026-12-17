import { ArrowRight } from 'lucide-react'
import { useScholar } from './session'

export function Overview() {
  const { data, go, details } = useScholar()
  const a = data.awards
  const docs = Object.values(data.docs)
  const upcoming = a
    .filter((x) => x.deadline >= data.today)
    .sort((x, y) => x.deadline.localeCompare(y.deadline))
  const stats = [
    [
      'Open now',
      upcoming.filter((x) => x.opens <= data.today).length,
      'Discover',
    ],
    [
      'Potentially eligible',
      a.filter((x) => x.eligibility === 'Potentially Eligible').length,
      'Discover',
    ],
    [
      'Documents pending',
      upcoming.filter((x) => x.missing).length,
      'Documents',
    ],
    [
      'Eligibility uncertain',
      a.filter((x) => x.eligibility === 'Eligibility Uncertain').length,
      'Discover',
    ],
    ['Saved', a.filter((x) => x.work.saved).length, 'Saved'],
    [
      'Profile complete',
      Math.round(
        (Object.keys(data.profile).length * 100) /
          Object.values(data.groups).join(' ').split(' ').length,
      ) + '%',
      'Profile',
    ],
    [
      'Valid uploads',
      docs.filter(
        (d) =>
          d.status === 'Available' &&
          (!d.values.expires || d.values.expires >= data.today),
      ).length +
        ' / ' +
        docs.length,
      'Documents',
    ],
    ['All listings', a.length, 'Discover'],
  ]
  return (
    <>
      <section className="bg-gradient-to-r from-slate-900 to-teal-800 rounded-2xl p-7 text-white mb-5">
        <span className="text-teal-200 text-sm">STUDENT WORKSPACE</span>
        <h2 className="my-3">
          Welcome{data.profile.name ? ', ' + data.profile.name : ''}
        </h2>
        <button onClick={() => go('Discover')}>
          Explore scholarships <ArrowRight size={16} />
        </button>
      </section>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {stats.map(([name, n, t]) => (
          <button className="stat" key={name} onClick={() => go(t)}>
            <strong className="text-2xl">{n}</strong>
            {name}
          </button>
        ))}
      </div>
      <p className="mb-3">
        Profile progress counts every field, including optional entries. Only
        provide information you need for your chosen scholarship.
      </p>
      <section className="panel">
        <h2>Upcoming deadlines</h2>
        {!upcoming.length && 'No upcoming deadlines.'}
        {upcoming.map((x) => (
          <div className="row" key={x.id}>
            <span>
              {x.demo ? 'Demo · ' : ''}
              {x.name}
            </span>
            <button onClick={() => details(x)}>{x.deadline} →</button>
          </div>
        ))}
      </section>
    </>
  )
}
