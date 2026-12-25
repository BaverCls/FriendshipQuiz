import type { CategoryId } from '../../shared/domain'
import { QUESTION_COUNT } from '../../shared/domain'
import type { QuestionTemplate } from '../../shared/contracts'
import rows from './data/questions.json'

export const questionBank = rows as QuestionTemplate[]

export function templates(category?: CategoryId) {
  return category ? questionBank.filter(question => question.category === category) : questionBank
}

export function randomTemplates() {
  const sample = [...questionBank]
  const selected: QuestionTemplate[] = []
  const bytes = new Uint8Array(1)
  for (let index = 0; index < QUESTION_COUNT; index++) {
    const cutoff = 256 - 256 % sample.length
    do {
      crypto.getRandomValues(bytes)
    } while (bytes[0] >= cutoff)
    const [question] = sample.splice(bytes[0] % sample.length, 1)
    selected.push(question)
  }
  return selected
}
