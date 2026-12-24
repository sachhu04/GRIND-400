import { Download, Moon, Sun, Trash2, Upload } from 'lucide-react'
import { useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Button, Modal, PageHeading } from '../components/ui'
import { exportProgress, newProgress, parseProgress, type Progress } from '../state/progress'

export function Settings({ progress, setProgress, notify }: {
  progress: Progress
  setProgress: Dispatch<SetStateAction<Progress>>
  notify: (text: string) => void
}) {
  const [goal, setGoal] = useState(String(progress.settings.goal))
  const [error, setError] = useState('')
  const [reset, setReset] = useState(false)
  const [pending, setPending] = useState<Progress | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const update = (patch: Partial<Progress['settings']>) => setProgress((old) => ({ ...old, settings: { ...old.settings, ...patch } }))

  async function importFile(file?: File) {
    if (!file) return
    setError('')
    try {
      setPending(parseProgress(await file.text()))
    } catch (error) {
      setError(error instanceof SyntaxError ? 'This file is not valid JSON.' : error instanceof Error ? error.message : 'Could not read this file.')
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportProgress(progress)], { type: 'application/json' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'grind-400-progress.json'
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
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
            const number = Number(goal)
            if (!Number.isInteger(number) || number < 1 || number > 400) return
            update({ goal: number }); setGoal(String(number)); notify('Daily goal saved.')
          }}><input id="daily-goal" type="number" min="1" max="400" required value={goal} onChange={(event) => setGoal(event.target.value)} />
            <Button type="submit">Save</Button></form>
        </div>
        <label className="setting-row"><div><strong>Spaced repetition</strong><p>Schedule reviews at 1, 3, 7, 14, and 30-day intervals.</p></div>
          <input type="checkbox" className="switch" checked={progress.settings.spaced} onChange={(event) => update({ spaced: event.target.checked })} />
        </label>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Appearance</h2><p>Choose a theme for this browser.</p></div></div>
        <div className="setting-row"><strong>Color theme</strong><div className="theme-choices">
          <Button aria-pressed={progress.settings.theme === 'dark'} onClick={() => update({ theme: 'dark' })}><Moon size={16} /> Dark</Button>
          <Button aria-pressed={progress.settings.theme === 'light'} onClick={() => update({ theme: 'light' })}><Sun size={16} /> Light</Button>
        </div></div>
      </section>
      <section className="panel settings-panel">
        <div className="panel-heading"><div><h2>Progress data</h2><p>Progress saves automatically in this browser. Keep a JSON backup in case you clear site data or change browsers, devices, or site addresses.</p></div></div>
        <div className="setting-row"><div><strong>Backup and restore</strong><p>Export regularly to keep a copy outside your browser. Import your file to restore progress or move it to another device. Importing replaces the progress saved here.</p></div>
          <div className="settings-buttons"><Button onClick={download}><Download size={16} /> Export</Button>
            <Button onClick={() => fileInput.current?.click()}><Upload size={16} /> Import</Button>
            <input ref={fileInput} type="file" accept="application/json,.json" aria-label="Import progress file" hidden
              onChange={(event) => { void importFile(event.target.files?.[0]); event.target.value = '' }} />
          </div>
        </div>
        {error && <p className="import-error" role="alert">{error}</p>}
        <div className="setting-row"><div><strong>Reset progress</strong><p>Remove saved problem statuses, notes, bookmarks, and activity.</p></div>
          <Button tone="danger" onClick={() => setReset(true)}><Trash2 size={16} /> Reset progress</Button>
        </div>
      </section>
    </div>
    {reset && <Modal open title="Reset progress?" description="This clears your saved practice history in this browser. Export a backup first if you want to restore it later." onClose={() => setReset(false)}>
      <div className="confirmation-actions"><Button onClick={() => setReset(false)}>Cancel</Button><Button tone="danger" onClick={() => {
        setProgress((old) => ({ ...newProgress(), settings: old.settings })); setReset(false); notify('Progress reset.')
      }}>Reset progress</Button></div>
    </Modal>}
    {pending && <Modal open title="Replace your progress?" description="This backup will replace the progress and settings in this browser." onClose={() => setPending(null)}>
      <div className="confirmation-actions"><Button onClick={() => setPending(null)}>Cancel</Button><Button tone="primary" onClick={() => {
        setProgress(pending); setGoal(String(pending.settings.goal)); setPending(null); notify('Progress imported.')
      }}>Import progress</Button></div>
    </Modal>}
  </>
}
