export function Conflicts({ conflicts = [] }) {
  if (!conflicts.length) return null
  return (
    <section
      className="panel mb-4 border-l-4 border-amber-500"
      aria-label="Document differences"
    >
      <h2>Check your documents</h2>
      <p>
        Compare these entries with the originals before applying. Your profile
        hasn’t changed.
      </p>
      {conflicts.map(({ field, label, entries }) => (
        <div key={field} className="mt-3">
          <strong>{label} differs</strong>
          <ul>
            {entries.map(({ kind, value, verified }) => (
              <li key={kind}>
                {kind} · {value} ({verified ? 'verified' : 'needs review'})
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
