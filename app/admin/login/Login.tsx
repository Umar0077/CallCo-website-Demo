'use client'

import { useState, type FormEvent } from 'react'
import { ArrowRight, ArrowUpRight, UserRound, LoaderCircle, ShieldCheck, Pause, Play } from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { request } from '../api'
import { Waves, Pulse } from '../Waves'
import { Password } from '../Password'
import './login.css'

export default function Login() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [paused, pause] = useState(false)
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await request('login', Object.fromEntries(new FormData(event.currentTarget)))
      location.replace('/admin')
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }
  return <main className="a-login" data-still={paused || undefined}>
    <a className="a-logo" href="/"><BrandMark compact/></a>
    <a className="a-back" href="/">View website <ArrowUpRight size={16}/></a>
    <div className="a-art">
      <div className="a-instrument">
        <span className="a-dial"/><span className="a-dial inner"/>
        <Waves/>
        <span className="a-orb"><Pulse/></span>
      </div>
      <div className="a-art-caption">
        <span>CallCo BPO <i/> Website studio</span>
        <button className="a-icon" type="button" onClick={() => pause(!paused)}
          aria-label={paused ? 'Play animation' : 'Pause animation'}>{paused ? <Play size={15}/> : <Pause size={15}/>}</button>
      </div>
    </div>
    <div className="a-login-right">
      <form onSubmit={signIn} method="post" className="a-login-form">
        <div>
          <span className="a-kicker"><ShieldCheck size={16}/> Administrator</span>
          <h1 className="a-heading">Welcome back<span>.</span></h1>
          <p className="a-muted">Sign in to manage the CallCo website.</p>
        </div>
        <div>
          <label htmlFor="username">Username</label>
          <div className="a-field">
            <UserRound size={18}/><input name="username" id="username" autoComplete="username"
              autoCapitalize="none" placeholder="Enter your username" maxLength={100} required/>
          </div>
        </div>
        <Password label="Password"/>
        {error && <p role="alert" className="a-error">{error}</p>}
        <button className="a-btn primary" disabled={busy}>
          {busy ? <>Signing in <LoaderCircle size={19} className="a-spin"/></> : <>Sign in <ArrowRight size={19}/></>}
        </button>
      </form>
    </div>
  </main>
}
