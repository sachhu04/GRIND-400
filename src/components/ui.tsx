import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'

type ButtonProps = ComponentProps<'button'> & { tone?: 'primary' | 'default' | 'quiet' | 'danger' }

export function Button({ tone = 'default', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`button button-${tone} ${className}`} {...props} />
}

export function IconButton({ label, className = '', ...props }: ButtonProps & { label: string }) {
  return <Button tone="quiet" className={`icon-button ${className}`} aria-label={label} title={label} {...props} />
}

export function Modal({ open, onClose, title, description, className = '', initialFocus, children }: {
  open: boolean
  onClose: () => void
  title: string
  description: string
  className?: string
  initialFocus?: RefObject<HTMLElement | null>
  children: ReactNode
}) {
  const opener = useRef<HTMLElement | null>(null)
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className={`modal ${className}`} onOpenAutoFocus={(event) => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          if (initialFocus?.current) {
            event.preventDefault()
            initialFocus.current.focus()
          }
        }} onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (document.querySelector('[role="dialog"]')) return
          if (opener.current && opener.current !== document.body && opener.current.isConnected) opener.current.focus()
          else document.getElementById('main')?.focus()
        }}>
          <div className="modal-heading">
            <div>
              <Dialog.Title key={title} className="dialog-title">{title}</Dialog.Title>
              <Dialog.Description key={description} className="dialog-description">{description}</Dialog.Description>
            </div>
            <Dialog.Close asChild><IconButton label="Close dialog"><X size={18} /></IconButton></Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  return <div className="progress-bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value)}
    aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></div>
}

export function PageHeading({ title, subtitle, actions }: { title: string; subtitle: string; actions?: ReactNode }) {
  return <header className="page-heading">
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    {actions && <div className="page-actions">{actions}</div>}
  </header>
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <div className="empty"><span className="empty-icon">{icon}</span><h3>{title}</h3><p>{children}</p></div>
}
