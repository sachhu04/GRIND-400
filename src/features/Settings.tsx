import { Download, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Button, Modal, PageHeading } from '../components/ui'
import { problemCount } from '../data/sheet'
import { exportNotes } from '../state/notes'
import { exportProgress, newProgress, parseProgress, type Progress } from '../state/progress'

function downloadFile(contents: string, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Settings({ progress, setProgress, replaceProgress, notify, savedCopy, demo, onDemo }: {
  progress: Progress
  setProgress: Dispatch<SetStateAction<Progress>>
  replaceProgress: Dispatch<SetStateAction<Progress>>
  notify: (text: string) => void
  savedCopy?: string
  demo: boolean
  onDemo: () => void
}) {
  const [goal, setGoal] = useState<string>()
  const [error, setError] = useState('')
  const [reset, setReset] = useState(false)
  const [pending, setPending] = useState<Progress | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const importRequest = useRef(0)
  const update = (patch: Partial<Progress['settings']>) => setProgress((old) => ({ ...old, settings: { ...old.settings, ...patch } }))

  async function importFile(file?: File) {
    if (!file) return
    const request = ++importRequest.current
    setError('')
    setPending(null)
    try {
      const imported = parseProgress(await file.text())
      if (request === importRequest.current) setPending(imported)
    } catch (error) {
      if (request === importRequest.current) {
        setError(error instanceof SyntaxError ? 'This file is not valid JSON.' : error instanceof Error ? error.message : 'Could not read this file.')
      }
    }
  }

  function download() {
    downloadFile(exportProgress(progress), 'application/json', 'grind-400-progress.json')
    notify('Progress exported.')
  }

  return <>
    <PageHeading title="Settings" subtitle="Make the workspace yours and manage your local progress." />
    <div className="settings-stack">
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Practice preferences</h2><p>Set a daily target and choose how to schedule reviews.</p></div></div>
        <div className="setting-row"><div><label htmlFor="daily-goal">Daily solving goal</label><p>Number of unique problems to solve each day.</p></div>
          <form className="goal-form" onSubmit={(event) => {
            event.preventDefault()
            const number = Number(goal ?? progress.settings.goal)
            if (!Number.isInteger(number) || number < 1 || number > problemCount) return
            update({ goal: number })
            setGoal(undefined)
            notify('Daily goal saved.')
          }}><input id="daily-goal" type="number" min="1" max={problemCount} required value={goal ?? progress.settings.goal}
            onChange={(event) => setGoal(event.target.value)} />
            <Button type="submit">Save</Button></form>
        </div>
        <div className="setting-row"><div><label htmlFor="spaced-repetition">Spaced repetition</label><p id="spaced-help">Schedule reviews at 1, 3, 7, 14, and 30-day intervals.</p></div>
          <input id="spaced-repetition" type="checkbox" className="switch" aria-describedby="spaced-help"
            checked={progress.settings.spaced} onChange={(event) => update({ spaced: event.target.checked })} />
        </div>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Appearance</h2><p>Choose a theme for this browser.</p></div></div>
        <div className="setting-row"><strong>Color theme</strong><div className="theme-choices">
          <Button aria-pressed={progress.settings.theme === 'dark'} onClick={() => update({ theme: 'dark' })}><Moon size={16} /> Dark</Button>
          <Button aria-pressed={progress.settings.theme === 'light'} onClick={() => update({ theme: 'light' })}><Sun size={16} /> Light</Button>
        </div></div>
      </section>
      {!demo && <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Progress data</h2><p>Progress saves automatically in this browser. Keep a JSON backup in case you clear site data or change browsers, devices, or site addresses.</p></div></div>
        <div className="setting-row"><div><strong>Backup and restore</strong><p>Export regularly to keep a copy outside your browser. Import your file to restore progress or move it to another device. Importing replaces the progress saved here.</p></div>
          <div className="settings-buttons"><Button onClick={download}><Download size={16} /> Export</Button>
            <Button onClick={() => fileInput.current?.click()}><Upload size={16} /> Import</Button>
            <input ref={fileInput} type="file" accept="application/json,.json" aria-label="Import progress file" hidden
              onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = '' }} />
          </div>
        </div>
        {error && <p className="import-error" role="alert">{error}</p>}
        {savedCopy !== undefined && <div className="setting-row">
          <div><strong>Saved browser data</strong><p>Download the original copy before attempting a restore.</p></div>
          <Button onClick={() => downloadFile(savedCopy, 'text/plain', 'grind-400-original.txt')}><Download size={16} /> Download original</Button>
        </div>}
        <div className="setting-row"><div><strong>Personal notes</strong><p>Download all notes in Markdown, in sheet order.</p></div>
          <Button disabled={!Object.values(progress.entries).some(({ notes }) => notes.trim())} onClick={() => {
            downloadFile(exportNotes(progress), 'text/markdown', 'grind-400-notes.md')
            notify('Notes exported.')
          }}><Download size={16} /> Export notes</Button>
        </div>
        <div className="setting-row"><div><strong>Reset progress</strong><p>Remove saved problem statuses, notes, bookmarks, and activity.</p></div>
          <Button tone="danger" onClick={() => setReset(true)}><Trash2 size={16} /> Reset progress</Button>
        </div>
      </section>}
      <section className="panel settings-panel">
        <div className="setting-row"><div><h2>Demo mode</h2><p>Explore the workspace with temporary sample progress.</p></div>
          <Button onClick={onDemo}>{demo ? 'Exit demo mode' : 'Try demo mode'}</Button>
        </div>
      </section>
    </div>
    {!demo && reset && <Modal open title="Reset progress?" description="This clears your saved practice history in this browser. Export a backup first if you want to restore it later." onClose={() => setReset(false)}>
      <div className="confirmation-actions"><Button onClick={() => setReset(false)}>Cancel</Button><Button tone="danger" onClick={() => {
        replaceProgress((old) => ({ ...newProgress(), settings: old.settings }))
        setReset(false)
        notify('Progress reset.')
      }}>Reset progress</Button></div>
    </Modal>}
    {!demo && pending && <Modal open title="Replace your progress?" description="This backup will replace the progress and settings in this browser." onClose={() => setPending(null)}>
      <div className="confirmation-actions"><Button onClick={() => setPending(null)}>Cancel</Button><Button tone="primary" onClick={() => {
        replaceProgress(pending)
        setGoal(undefined)
        setPending(null)
        notify('Progress imported.')
      }}>Import progress</Button></div>
    </Modal>}
  </>
}
