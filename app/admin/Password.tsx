'use client'

import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'

export function Password({ label, name = 'password' }: { label: string; name?: string }) {
  const [visible, toggle] = useState(false)
  const next = name !== 'password'
  return <div>
    <label htmlFor={name}>{label}</label>
    <div className="a-field">
      <LockKeyhole size={18}/>
      <input required id={name} name={name} type={visible ? 'text' : 'password'}
        minLength={next ? 15 : 1} maxLength={256} placeholder={next ? 'At least 15 characters' : 'Enter your password'}
        autoComplete={next ? 'new-password' : 'current-password'} />
      <button type="button" aria-label={(visible ? 'Hide ' : 'Show ') + label.toLowerCase()} onClick={() => toggle(!visible)}>
        {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
      </button>
    </div>
  </div>
}
