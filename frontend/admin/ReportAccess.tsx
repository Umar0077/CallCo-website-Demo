'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { UserPlus, UserRound, ShieldCheck } from 'lucide-react'
import { Password } from './Password'
import { request } from './api'
import s from './marketing.module.css'

type List = { usernames: string[] }
export default function ReportAccess() {
  const [list, setList] = useState<List>()
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    request<List>('viewers').then(setList).catch(e => setError(e.message))
  }, [])

  async function update(username: string, form?: HTMLFormElement) {
    if (!form && !window.confirm('Remove ' + username + ' and end their report sessions?')) return
    setError('')
    setMessage('')
    setBusy(true)
    try {
      setList(await request<List>(form ? 'viewer-create' : 'viewer-remove', form
        ? { username: new FormData(form).get('username'), password: new FormData(form).get('newPassword') } : { username }))
      form?.reset()
      setMessage(form ? 'Report viewer added.' : 'Report access removed.')
    } catch (e) { setError((e as Error).message) }
    finally { setBusy(false) }
  }

  return <div className={s.editor}>
    <header><span className="a-kicker">Super Admin</span><h1 className="a-heading">Report access</h1>
      <p>Report viewers sign in at /admin with their own CallCo username and password. They can read Analytics and Search Console reports. Only the Super Admin can change integrations, edit the site or see form leads.</p></header>
    <form className={'a-card ' + s.box} method="post" onSubmit={(e: FormEvent<HTMLFormElement>) => {
      e.preventDefault()
      void update('', e.currentTarget)
    }}>
      <div className={s.name}><i><UserPlus/></i><h2>Add a report viewer</h2></div>
      <div className={s.row}>
        <div><label htmlFor="viewer">Username</label>
          <input id="viewer" name="username" required autoComplete="off" autoCapitalize="none" minLength={3} maxLength={40}
            pattern="[a-z][a-z0-9_.\-]{2,39}" placeholder="Lowercase letters, digits, dot, underscore or hyphen"/></div>
        <Password name="newPassword" label="New viewer password"/>
      </div>
      <p>Use a unique password of at least 15 characters. Share it privately. To replace a password, remove the account and create it again.</p>
      <div><button className="a-btn primary" disabled={busy || !list}><UserPlus size={16}/>Add viewer</button></div>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert" className="a-error">{error}</p>}
    </form>
    <section className={'a-card ' + s.box}>
      <div className={s.name}><i><ShieldCheck/></i><h2>Report viewers</h2></div>
      {list?.usernames.length === 0 && <p>No viewer accounts yet.</p>}
      {list?.usernames.map(username => <div className={s.name} key={username}>
        <UserRound size={18}/><strong>{username}</strong>
        <button type="button" className="a-btn danger" disabled={busy} onClick={() => update(username)}>Remove access</button>
      </div>)}
    </section>
  </div>
}
