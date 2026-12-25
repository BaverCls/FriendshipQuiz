import { useState } from 'react'
import type { QuestionTemplate } from '../../../../shared/contracts'
import { QUESTION_COUNT, categories } from '../../../../shared/domain'
import type { CategoryId } from '../../../../shared/domain'
import { Icon } from '../../ui/Icon'

export function QuestionBank({ templates, selected, onToggle, full }: {
  templates: QuestionTemplate[]; selected: Set<string>; onToggle: (template: QuestionTemplate) => void; full: boolean
}) {
  const [category, setCategory] = useState<CategoryId | null>(null)
  const visible = category ? templates.filter(template => template.category === category) : templates
  return (
    <div className="bank">
      <div className="chips" role="group" aria-label="Kategoriler">
        <button type="button" aria-pressed={category === null} onClick={() => setCategory(null)}>Hepsi</button>
        {categories.map(({ id, name }) => (
          <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>{name}</button>
        ))}
      </div>
      <p className="bank-note" role="status">{full ? `On soru tamam. Değiştirmek için birini çıkar.` : `${QUESTION_COUNT} sorudan ${selected.size} tanesi bankadan.`}</p>
      <ul>
        {visible.map(template => {
          const active = selected.has(template.id)
          return (
            <li key={template.id}>
              <button type="button" aria-pressed={active} disabled={full && !active} onClick={() => onToggle(template)}>
                <span className="bank-mark"><Icon name={active ? 'check' : 'plus'} /></span>
                <span className="bank-text"><strong>{template.text}</strong><span>{template.options.join(', ')}</span></span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
