import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { homePath, privacyPath } from '../app/paths'
import { PROJECT_NAME } from '../app/config'
import { Link } from '../app/router'
import { Icon } from './Icon'

export type Ground = 'kagit' | 'pudra' | 'gul'

export function Brand() {
  return (
    <Link href={homePath} className="brand">
      <svg viewBox="0 0 32 26" aria-hidden="true"><path d="M2 3h28v20H2z" fill="#7c2142" /><path d="M2 3l14 12L30 3" fill="none" stroke="#fffaf2" strokeWidth="2.4" strokeLinejoin="round" /><circle cx="16" cy="15" r="4" fill="#f0b48f" /></svg>
      <span>{PROJECT_NAME}</span>
    </Link>
  )
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="back-link"><Icon name="back" />{children}</Link>
}

/** A short notice beside a form that collects personal data. */
export function PrivacyNote({ children }: { children: ReactNode }) {
  return <p className="privacy-note">{children} <Link href={privacyPath}>Gizlilik ve KVKK metni</Link></p>
}

/** Sets the ground colour and document title, and moves focus to the new screen. */
export function Page({ title, ground = 'pudra', nav, bare, className = '', children }: {
  title: string; ground?: Ground; nav?: ReactNode; bare?: boolean; className?: string; children: ReactNode
}) {
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    document.title = title === PROJECT_NAME ? title : `${title} | ${PROJECT_NAME}`
  }, [title])
  useEffect(() => {
    document.documentElement.dataset.ground = ground
  }, [ground])
  useEffect(() => { main.current?.focus({ preventScroll: true }) }, [])
  return (
    <div className={`page ${className}`}>
      {!bare && <header className="topbar"><Brand />{nav && <nav aria-label="Sayfa">{nav}</nav>}</header>}
      <main ref={main} tabIndex={-1}>{children}</main>
      {!bare && <footer className="page-foot"><Link href={privacyPath}>Gizlilik ve KVKK</Link></footer>}
    </div>
  )
}
