import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { Button, IconButton } from './Button'

/** Native modal dialog: focus trap, Escape and inert background come from the browser. */
export function Dialog({ open, onClose, title, children, variant = 'note' }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; variant?: 'note' | 'sheet'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])
  return (
    <dialog ref={ref} className={`dialog dialog-${variant}`} aria-labelledby={titleId} onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      {open && <div className="dialog-body">
        <header className="dialog-head">
          <h2 id={titleId}>{title}</h2>
          <IconButton icon="close" label="Kapat" onClick={onClose} />
        </header>
        {children}
      </div>}
    </dialog>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, children, confirm, cancel = 'Vazgeç', danger, busy }: {
  open: boolean; onClose: () => void; onConfirm: () => void; title: string; children: ReactNode; confirm: string; cancel?: string; danger?: boolean; busy?: boolean
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      <div className="dialog-text">{children}</div>
      <div className="dialog-actions">
        <Button look="secondary" onClick={onClose}>{cancel}</Button>
        <Button look={danger ? 'danger' : 'primary'} busy={busy} onClick={onConfirm}>{confirm}</Button>
      </div>
    </Dialog>
  )
}
