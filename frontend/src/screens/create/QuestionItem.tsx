import { useEffect, useId, useRef } from 'react'
import type { PointerEvent } from 'react'
import { Button, IconButton } from '../../ui/Button'
import { Icon } from '../../ui/Icon'
import { questionStatus } from './draft'
import type { DraftQuestion, Options, QuestionStatus } from './draft'

const notes: Record<QuestionStatus, string> = {
  ready: '', 'needs-text': 'Soruyu yaz', 'needs-options': 'Dört seçeneği doldur',
  'duplicate-options': 'İki seçenek aynı, birini değiştir', 'needs-answer': 'Doğru cevabı seç',
}

type Props = {
  question: DraftQuestion; index: number; count: number; open: boolean; dragging: boolean
  onOpen: () => void; onChange: (question: DraftQuestion) => void; onMove: (to: number) => void; onRemove: () => void
  onNext?: () => void; onGrab: (event: PointerEvent<HTMLElement>) => void
}

/** One line when closed; the full editor when open. Only one is open at a time. */
export function QuestionItem({ question, index, count, open, dragging, onOpen, onChange, onMove, onRemove, onNext, onGrab }: Props) {
  const id = useId()
  const status = questionStatus(question)
  const text = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    if (open && !question.text) text.current?.focus()
    // Only when the editor opens, not on every keystroke.
  }, [open])

  const setOption = (position: number, value: string) =>
    onChange({ ...question, options: question.options.map((option, i) => i === position ? value : option) as Options })

  return (
    <li className={`q ${open ? 'is-open' : ''} ${dragging ? 'is-dragging' : ''} ${status === 'ready' ? 'q-ready' : ''}`} data-index={index}>
      <div className="q-head">
        <span className="q-grip" onPointerDown={onGrab} aria-hidden="true"><Icon name="grip" /></span>
        <button type="button" className="q-toggle" aria-expanded={open} aria-controls={id} onClick={onOpen}>
          <span className="q-number">{index + 1}</span>
          <span className="q-summary">
            <strong>{question.text.trim() || 'Yeni soru'}</strong>
            {status === 'ready'
              ? <span className="q-answer"><Icon name="check" />{question.options[(question.correctOption ?? 1) - 1]}</span>
              : <span className="q-todo">{notes[status]}</span>}
          </span>
          <Icon name={open ? 'up' : 'down'} />
        </button>
      </div>
      {open && (
        <div className="q-editor" id={id}>
          <label className="q-text">
            <span>Soru</span>
            <textarea ref={text} rows={2} maxLength={240} value={question.text} placeholder="Örneğin: En sevdiğim koku hangisi?" onChange={event => onChange({ ...question, text: event.target.value })} />
          </label>
          <fieldset>
            <legend>Seçenekler <span>Doğru olanın yanındaki daireye dokun</span></legend>
            {question.options.map((option, position) => {
              const correct = question.correctOption === position + 1
              return (
                <div key={position} className={`q-option ${correct ? 'is-correct' : ''}`}>
                  <label className="q-radio">
                    <input type="radio" name={`${id}-correct`} checked={correct} onChange={() => onChange({ ...question, correctOption: position + 1 })}
                      aria-label={`Doğru cevap: ${option || `${position + 1}. seçenek`}`} />
                    <span><Icon name="check" /></span>
                  </label>
                  <input type="text" value={option} maxLength={120} placeholder={`${position + 1}. seçenek`} aria-label={`${position + 1}. seçenek`}
                    enterKeyHint="next" onChange={event => setOption(position, event.target.value)} />
                </div>
              )
            })}
          </fieldset>
          <div className="q-tools">
            <IconButton icon="up" label="Yukarı taşı" disabled={index === 0} onClick={() => onMove(index - 1)} />
            <IconButton icon="down" label="Aşağı taşı" disabled={index === count - 1} onClick={() => onMove(index + 1)} />
            <IconButton icon="trash" label="Soruyu çıkar" onClick={onRemove} />
            {status === 'ready' && onNext && <Button look="secondary" onClick={onNext}>Sıradaki soru</Button>}
          </div>
        </div>
      )}
    </li>
  )
}
