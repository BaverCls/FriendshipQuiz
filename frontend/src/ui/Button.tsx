import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from '../app/router'
import { Icon } from './Icon'
import type { IconName } from './Icon'

type Look = 'primary' | 'secondary' | 'quiet' | 'danger'
type Common = { look?: Look; icon?: IconName; wide?: boolean; children: ReactNode; className?: string }

const classes = ({ look = 'primary', wide, className = '' }: Omit<Common, 'children'>) =>
  `btn btn-${look} ${wide ? 'btn-wide' : ''} ${className}`

export function Button({ look, icon, wide, busy, children, className, ...props }: Common & { busy?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...props} className={classes({ look, wide, className })} disabled={props.disabled || busy} aria-busy={busy || undefined}>
      {icon && <Icon name={icon} />}<span>{children}</span>
    </button>
  )
}

export function ButtonLink({ look, icon, wide, children, className, href, external }: Common & { href: string; external?: boolean }) {
  const content = <>{icon && <Icon name={icon} />}<span>{children}</span></>
  const className_ = classes({ look, wide, className })
  return external
    ? <a className={className_} href={href} target="_blank" rel="noreferrer">{content}</a>
    : <Link className={className_} href={href}>{content}</Link>
}

export function IconButton({ icon, label, className = '', ...props }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`icon-btn ${className}`} aria-label={label} title={label} {...props}><Icon name={icon} /></button>
}
