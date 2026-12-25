import { AVATARS, DEFAULT_QUIZ_TITLE } from '../../../../shared/domain'
import { TextArea, TextField } from '../../ui/Field'
import { Stamp, avatarNames } from '../../ui/Stamp'
import type { Draft } from './draft'

export function DetailsFields({ draft, onChange, nameError }: { draft: Draft; onChange: (change: Partial<Draft>) => void; nameError?: string }) {
  return (
    <>
      <TextField label="Adın veya takma adın" value={draft.creatorName} maxLength={50} autoComplete="given-name" required error={nameError}
        hint="Arkadaşların seni bu adla görecek." onChange={event => onChange({ creatorName: event.target.value })} />
      <fieldset className="stamp-picker">
        <legend>Pulunu seç</legend>
        <div>
          {AVATARS.map(avatar => (
            <label key={avatar}>
              <input type="radio" name="avatar" value={avatar} checked={draft.avatar === avatar} onChange={() => onChange({ avatar })} />
              <Stamp avatar={avatar} />
              <span>{avatarNames[avatar]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <TextField label="Testin başlığı" value={draft.title} maxLength={100} placeholder={DEFAULT_QUIZ_TITLE} onChange={event => onChange({ title: event.target.value })} />
      <TextArea label="Karşılama notu" optional value={draft.welcomeMessage} maxLength={500} rows={3} placeholder="Örneğin: Çayını al, acele etme."
        hint="Teste başlamadan önce okurlar." onChange={event => onChange({ welcomeMessage: event.target.value })} />
    </>
  )
}
