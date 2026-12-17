import { documentName } from './session'
import { useState, useEffect } from 'react'
import { useScholar, api } from './session'

export function Documents() {
  const {
    data,
    go,
    kind,
    choose,
    change,
    headers,
    run,
    tell,
    progress,
    award,
  } = useScholar()
  const [file, setFile] = useState()
  const [url, setUrl] = useState('')
  const [assist, enableAI] = useState(false)
  const [consent, agree] = useState(false)
  const [preview, show] = useState(null)
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
  function pick(f) {
    if (!f) return
    if (!/\.(pdf|png|jpe?g)$/i.test(f.name) || f.size > 5242880 || !f.size) {
      tell('Choose a PDF, PNG or JPEG up to 5 MB.')
      setFile(null)
      return
    }
    setFile(f)
    enableAI(false)
    agree(false)
  }
  function upload() {
    if (
      data.docs[kind] &&
      !confirm('Replace this file and clear profile values sourced from it?')
    )
      return
    const b = new FormData()
    Object.entries({ kind, consent, assist, file, rev: data.rev }).forEach(
      ([k, v]) => b.append(k, v),
    )
    change(
      'post',
      '/documents',
      b,
      'Verify',
      'Extraction complete. Review all fields.',
    )
  }
  function view(k, page = 0) {
    run(async () => {
      const r = await api.get('/preview', {
        params: { kind: k, page },
        headers,
        responseType: 'blob',
      })
      setUrl(URL.createObjectURL(r.data))
      show({ k, page, total: Number(r.headers['x-pages']) })
    })
  }
  return (
    <>
      <section className="panel grid gap-4">
        <h2>
          {data.onboard
            ? 'Document centre'
            : 'Start with any available document'}
        </h2>
        <p>
          All uploads are optional. Files are shared across your applications.
          Use a fictional ID or masked sample. Files remain until deletion,
          replacement or account expiry after 180 days of inactivity.
        </p>
        <label>
          Document type
          <select
            value={kind}
            onChange={(e) => {
              choose(e.target.value)
              agree(false)
            }}
          >
            <option value="Auto">Detect document type</option>
            {Object.keys(data.kinds).map((k) => (
              <option key={k} value={k}>
                {documentName(k)}
              </option>
            ))}
          </select>
          {['Auto', 'Income', 'Category'].includes(kind) && (
            <small>
              Upload a combined income and caste certificate once under Income
              and caste. For income only, leave category blank.
            </small>
          )}
        </label>
        <label
          className="p-6 bg-slate-50 rounded-xl border-2 border-dashed"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            pick(e.dataTransfer.files[0])
          }}
        >
          Drop here or choose a file · PDF, PNG, JPG or JPEG · 5 MB
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.pdf"
            onChange={(e) => pick(e.target.files[0])}
          />
          {file?.name}
        </label>
        <label>
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => agree(e.target.checked)}
          />{' '}
          I consent to encrypted storage and local OCR of this file for
          scholarship preparation.
        </label>
        <label className="p-3 rounded-xl bg-teal-50">
          <input
            type="checkbox"
            checked={assist}
            onChange={(e) => enableAI(e.target.checked)}
          />{' '}
          Use local Ollama to identify this document and suggest missing fields.
          I consent to processing extracted text on this computer. This may take
          a minute.
        </label>
        {progress !== null && (
          <progress aria-label="Upload progress" max="100" value={progress} />
        )}
        <button
          disabled={!file || !consent}
          className="primary"
          onClick={upload}
        >
          {data.docs[kind] ? 'Replace' : 'Upload'} and review
        </button>
        {!data.onboard && (
          <button onClick={() => change('put', '/profile', {}, 'Overview')}>
            Skip remaining documents
          </button>
        )}
        {award && (
          <button onClick={() => go('Details')}>Return to {award.name}</button>
        )}
      </section>
      <section className="panel">
        <h2>My files</h2>
        {!Object.keys(data.docs).length && 'No uploads yet.'}
        {Object.entries(data.docs).map(([k, d]) => (
          <div className="row" key={k}>
            <strong>{documentName(k)}</strong>
            <span>{d.status}</span>
            {d.values.expires && (
              <span>
                {d.validity} / {d.values.expires}
              </span>
            )}
            {!d.values.expires && data.meta[k]?.includes('expires') && (
              <small>{d.validity}</small>
            )}
            <button onClick={() => view(k)}>Preview</button>
            <button
              onClick={() => {
                choose(k)
                go('Verify')
              }}
            >
              Review
            </button>
            <button
              onClick={() => {
                if (
                  confirm(
                    'Delete this document and profile values from it? Manual drafts remain.',
                  )
                ) {
                  setUrl('')
                  change('delete', '/documents?kind=' + encodeURIComponent(k))
                }
              }}
            >
              Delete
            </button>
          </div>
        ))}
        {url && (
          <>
            <div className="row">
              <button
                disabled={!preview.page}
                onClick={() => view(preview.k, preview.page - 1)}
              >
                Previous
              </button>
              {preview.page + 1} / {preview.total}
              <button
                disabled={preview.page + 1 >= preview.total}
                onClick={() => view(preview.k, preview.page + 1)}
              >
                Next
              </button>
              <button onClick={() => setUrl('')}>Close</button>
            </div>
            <img src={url} alt={preview.k + ' private preview'} />
          </>
        )}
      </section>
    </>
  )
}
