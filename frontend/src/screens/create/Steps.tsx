const steps = ['Sen', 'Sorular', 'Paylaş']

export function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="steps" aria-label="Hazırlık adımları">
      {steps.map((step, index) => (
        <li key={step} className={index + 1 < current ? 'is-done' : ''} aria-current={index + 1 === current ? 'step' : undefined}><span>{step}</span></li>
      ))}
    </ol>
  )
}
