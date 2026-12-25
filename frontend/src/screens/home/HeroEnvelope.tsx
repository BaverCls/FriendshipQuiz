import { useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from '../../lib/hooks'
import { Envelope } from '../../ui/Envelope'
import { Stamp } from '../../ui/Stamp'

const samples = [
  { text: 'Issız adaya tek bir şey götürsem ne olurdu?', options: ['Kitap', 'Çakı', 'Gitar', 'Yastığım'] },
  { text: 'Bir buluşmaya genelde nasıl gelirim?', options: ['Erken', 'Tam vaktinde', 'Biraz geç', 'Bin özürle'] },
  { text: 'Hangi içecek beni en çok mutlu eder?', options: ['Demli çay', 'Türk kahvesi', 'Soğuk kahve', 'Limonata'] },
]

/** A playable question. Answering it posts the card, which is the whole product in one gesture. */
export function HeroEnvelope() {
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [sealed, setSealed] = useState(false)
  const timer = useRef(0)
  const next = useRef<HTMLButtonElement>(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const choose = (option: number) => {
    if (picked !== null) return
    setPicked(option)
    timer.current = window.setTimeout(() => {
      setSealed(true)
      requestAnimationFrame(() => next.current?.focus({ preventScroll: true }))
    }, prefersReducedMotion() ? 0 : 520)
  }
  const again = () => {
    setSealed(false)
    setPicked(null)
    setIndex(value => (value + 1) % samples.length)
  }
  const sample = samples[index]

  return (
    <div className={`hero-scene ${sealed ? 'is-sealed' : ''}`}>
      <Stamp avatar="ay" className="hero-stamp-back" />
      <Envelope tone="gul" liner="yaprak" open={!sealed} seal={sealed ? 'Elif' : undefined} className="hero-env">
        <div className="hero-card" inert={sealed}>
          <div className="hero-card-top">
            <p>Elif soruyor</p>
            <Stamp avatar="cicek" />
          </div>
          <p className="hero-question">{sample.text}</p>
          <div className="hero-options">
            {sample.options.map((option, position) => (
              <button key={option} type="button" className={picked === position ? 'is-picked' : ''} onClick={() => choose(position)}>{option}</button>
            ))}
          </div>
        </div>
      </Envelope>
      <div className="hero-after" aria-live="polite">
        {sealed && <>
          <p>Cevabın Elif’e gitti. Gerçeğinde böyle on soru var.</p>
          <button ref={next} type="button" className="btn btn-quiet" onClick={again}><span>Bir soru daha</span></button>
        </>}
      </div>
    </div>
  )
}
