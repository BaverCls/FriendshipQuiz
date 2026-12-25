import type { ReactNode } from 'react'
import type { Avatar } from '../../../shared/domain'
import { genitive } from '../lib/turkish'
import { CancelWaves } from './Postmark'
import { Stamp } from './Stamp'

/** The postcard a friend receives. The creator sees the same card while preparing it. */
export function InvitationCard({ name, avatar, title, message, heading = 'h2', children }: {
  name: string; avatar: Avatar | null; title: string; message?: string | null; heading?: 'h1' | 'h2'; children?: ReactNode
}) {
  const Heading = heading
  return (
    <article className="postcard">
      <div className="postcard-stamp"><Stamp avatar={avatar} /><CancelWaves /></div>
      <p className="postcard-from">{name ? `${genitive(name)} sana bir testi var` : 'Bir arkadaşının sana bir testi var'}</p>
      <Heading className="postcard-title">{title}</Heading>
      {message && <p className="postcard-message">{message}</p>}
      {message && name && <p className="postcard-sign hand">{name}</p>}
      {children && <div className="postcard-foot">{children}</div>}
    </article>
  )
}
