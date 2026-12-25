import { useRef, useState } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import type { QuestionTemplate } from '../../../../shared/contracts'
import { QUESTION_COUNT } from '../../../../shared/domain'
import { api, toApiError } from '../../data'
import { useAsync } from '../../lib/hooks'
import { Button } from '../../ui/Button'
import { ConfirmDialog, Dialog } from '../../ui/Dialog'
import { Loading } from '../../ui/States'
import { toast } from '../../ui/toast'
import { QuestionBank } from './QuestionBank'
import { QuestionItem } from './QuestionItem'
import { blankQuestion, fromTemplate, isReady, questionStatus, readyCount } from './draft'
import type { DraftQuestion } from './draft'

type Props = {
  questions: DraftQuestion[]; onChange: (questions: DraftQuestion[]) => void
  onSubmit: () => void; submitLabel: string; busy: boolean; intro: ReactNode
}

export function Builder({ questions, onChange, onSubmit, submitLabel, busy, intro }: Props) {
  const templates = useAsync(() => api.templates(), 'templates')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [bankOpen, setBankOpen] = useState(false)
  const [confirmShuffle, setConfirmShuffle] = useState(false)
  const [dragKey, setDragKey] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const latest = useRef(questions)
  latest.current = questions

  const ready = readyCount(questions)
  const full = questions.length >= QUESTION_COUNT
  const selected = new Set(questions.flatMap(question => question.templateId ?? []))

  const change = (next: DraftQuestion[]) => { latest.current = next; onChange(next) }
  const move = (from: number, to: number) => {
    const next = [...latest.current]
    next.splice(to, 0, ...next.splice(from, 1))
    change(next)
  }
  const open = (key: string | null) => {
    setOpenKey(key)
    if (key) requestAnimationFrame(() => list.current?.querySelector('.is-open')?.scrollIntoView({ block: 'nearest' }))
  }
  const toggleTemplate = (template: QuestionTemplate) => change(selected.has(template.id)
    ? questions.filter(question => question.templateId !== template.id)
    : [...questions, fromTemplate(template)])
  const addOwn = () => {
    const question = blankQuestion()
    change([...questions, question])
    open(question.key)
  }
  const remove = (question: DraftQuestion) => {
    const index = questions.indexOf(question)
    change(questions.filter(item => item !== question))
    if (openKey === question.key) open(null)
    toast(`${index + 1}. soru çıkarıldı`)
  }

  const fill = async (replace: boolean) => {
    setConfirmShuffle(false)
    try {
      const pool = [...await api.randomTemplates(), ...(templates.data ?? [])]
      const kept = replace ? [] : latest.current
      const used = new Set(kept.map(question => question.templateId))
      const added: DraftQuestion[] = []
      for (const template of pool) {
        if (kept.length + added.length === QUESTION_COUNT) break
        if (used.has(template.id)) continue
        used.add(template.id)
        added.push(fromTemplate(template))
      }
      change([...kept, ...added])
      open(added[0]?.key ?? null)
    } catch (error) { toast(toApiError(error).message, 'error') }
  }

  const nextUnfinished = (after: number) => {
    const order = [...questions.slice(after + 1), ...questions.slice(0, after)]
    return order.find(question => questionStatus(question) !== 'ready')
  }
  const submit = () => {
    if (isReady(questions)) return onSubmit()
    const missing = questions.find(question => questionStatus(question) !== 'ready')
    if (missing) {
      open(missing.key)
      toast('Eksik kalan soruyu açtık')
    } else {
      toast(`${QUESTION_COUNT - questions.length} soru daha ekle`)
    }
  }

  // The list reorders live under the pointer; arrows inside the editor do the same for keyboards.
  const grab = (key: string) => (event: PointerEvent<HTMLElement>) => {
    event.preventDefault()
    setOpenKey(null)
    setDragKey(key)
    const onMove = (moveEvent: globalThis.PointerEvent) => {
      const from = latest.current.findIndex(question => question.key === key)
      const rows = [...list.current?.children ?? []]
      const to = rows.findIndex(row => { const box = row.getBoundingClientRect(); return moveEvent.clientY < box.top + box.height / 2 })
      const target = to === -1 ? rows.length - 1 : to > from ? to - 1 : to
      if (target !== from) move(from, target)
    }
    const stop = () => {
      setDragKey(null)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerup', stop)
      removeEventListener('pointercancel', stop)
    }
    addEventListener('pointermove', onMove)
    addEventListener('pointerup', stop)
    addEventListener('pointercancel', stop)
  }

  const bank = templates.data
    ? <QuestionBank templates={templates.data} selected={selected} full={full} onToggle={toggleTemplate} />
    : templates.error
      ? <div className="bank-error"><p>{templates.error.message}</p><Button look="secondary" onClick={() => void templates.reload()}>Yeniden dene</Button></div>
      : <Loading label="Sorular geliyor" />

  return (
    <div className="builder">
      <section className="builder-main">
        {intro}
        {questions.length === 0 ? (
          <div className="builder-start">
            <p>On soruyu hızlıca doldurup sonra düzenleyebilirsin.</p>
            <Button icon="shuffle" onClick={() => void fill(true)}>Rastgele on soru getir</Button>
            <Button look="secondary" className="only-mobile" onClick={() => setBankOpen(true)}>Hazır sorulardan seç</Button>
            <Button look="secondary" onClick={addOwn}>Kendi sorunu yaz</Button>
          </div>
        ) : (
          <>
            <ol className="q-list" ref={list}>
              {questions.map((question, index) => {
                const next = nextUnfinished(index)
                return (
                  <QuestionItem key={question.key} question={question} index={index} count={questions.length} open={openKey === question.key} dragging={dragKey === question.key}
                    onOpen={() => open(openKey === question.key ? null : question.key)}
                    onChange={value => change(questions.map(item => item.key === value.key ? value : item))}
                    onMove={to => move(index, to)} onRemove={() => remove(question)}
                    onNext={next && (() => open(next.key))} onGrab={grab(question.key)} />
                )
              })}
            </ol>
            <div className="builder-add">
              {!full && <>
                <Button look="secondary" icon="plus" onClick={addOwn}>Kendi sorunu yaz</Button>
                <Button look="secondary" className="only-mobile" onClick={() => setBankOpen(true)}>Hazır sorulardan seç</Button>
                <Button look="quiet" icon="shuffle" onClick={() => void fill(false)}>Kalanı rastgele doldur</Button>
              </>}
              {full && <>
                <Button look="quiet" className="only-mobile" onClick={() => setBankOpen(true)}>Hazır sorulara bak</Button>
                <Button look="quiet" icon="shuffle" onClick={() => setConfirmShuffle(true)}>On yeni soru getir</Button>
              </>}
            </div>
          </>
        )}
      </section>

      <aside className="builder-bank only-desktop" aria-label="Hazır sorular">
        <h2>Hazır sorular</h2>
        {bank}
      </aside>

      <div className="builder-bar">
        <div className="progress" role="img" aria-label={`${QUESTION_COUNT} sorudan ${ready} tanesi hazır`}>
          {Array.from({ length: QUESTION_COUNT }, (_, index) => {
            const question = questions[index]
            return <i key={index} className={!question ? '' : questionStatus(question) === 'ready' ? 'is-full' : 'is-half'} />
          })}
        </div>
        <p aria-hidden="true">{ready} / {QUESTION_COUNT} hazır</p>
        <Button busy={busy} onClick={submit} className={isReady(questions) ? '' : 'is-waiting'}>{submitLabel}</Button>
      </div>

      <Dialog open={bankOpen} onClose={() => setBankOpen(false)} title="Hazır sorular" variant="sheet">
        {bank}
        <div className="sheet-foot"><Button wide onClick={() => setBankOpen(false)}>Bitti, {questions.length} soru var</Button></div>
      </Dialog>
      <ConfirmDialog open={confirmShuffle} onClose={() => setConfirmShuffle(false)} onConfirm={() => void fill(true)} title="Sorular değişsin mi?" confirm="On yeni soru getir">
        <p>Şu anki on soru ve işaretlediğin cevaplar silinir.</p>
      </ConfirmDialog>
    </div>
  )
}
