import { useId } from 'react'
import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'

type Common = { label: string; hint?: string; error?: string; optional?: boolean }

function Frame({ id, label, hint, error, optional, count, children }: Common & { id: string; count?: string; children: React.ReactNode }) {
  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}{optional && <span className="field-optional"> isteğe bağlı</span>}</label>
      {children}
      <div className="field-foot">
        <p id={`${id}-note`} className={error ? 'field-error' : 'field-hint'}>{error ?? hint}</p>
        {count && <span className="field-count" aria-hidden="true">{count}</span>}
      </div>
    </div>
  )
}

export function TextField({ label, hint, error, optional, ...props }: Common & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Frame {...{ id, label, hint, error, optional }}>
      <input id={id} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...props} />
    </Frame>
  )
}

export function TextArea({ label, hint, error, optional, ...props }: Common & TextareaHTMLAttributes<HTMLTextAreaElement> & { value: string }) {
  const id = useId()
  const count = props.maxLength && props.value.length > props.maxLength * 0.7 ? `${props.value.length} / ${props.maxLength}` : undefined
  return (
    <Frame {...{ id, label, hint, error, optional, count }}>
      <textarea id={id} aria-invalid={Boolean(error)} aria-describedby={`${id}-note`} {...props} />
    </Frame>
  )
}
