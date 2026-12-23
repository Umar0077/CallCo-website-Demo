'use client'

import { useState } from 'react'
import { ArrowRight, FileCheck2, RotateCcw } from 'lucide-react'
import { Label, TextLink } from '@/frontend/components/ui'
import styles from './callback.module.css'

const steps = [
  {
    title: 'Hear the request',
    speaker: 'Customer',
    line: '“I’m at work. Could someone call me tomorrow after four?”',
    note: 'Callback requested for tomorrow after four. Confirm the time zone.',
  },
  {
    title: 'Confirm the details',
    speaker: 'Agent',
    line: '“Would Tuesday between four and five in the afternoon, Eastern time, work for you?”',
    reply: '“Yes, that works.”',
    note: 'Tuesday, 4–5 p.m. ET. The customer confirmed the time.',
  },
  {
    title: 'Internal note',
    speaker: 'Handover',
    line: '“Follow-up team to call Tuesday, 4–5 p.m. ET. Customer confirmed the time and would like to continue their earlier enquiry.”',
    note: 'Follow-up team · Tuesday, 4–5 p.m. ET · Continue the earlier enquiry.',
  },
]

export function Callback() {
  const [step, setStep] = useState(0)
  const last = step === steps.length - 1
  return (
    <section className={styles.section + ' section'} aria-labelledby="callback">
      <div className="wrap">
        <Label>Example conversation</Label>
        <h2 id="callback">Inside a callback</h2>
        <div className={styles.console}>
          <div className={styles.steps} role="group" aria-label="Conversation steps">
            {steps.map(({ title }, i) => (
              <button key={title} type="button" aria-controls="conversation" aria-pressed={step === i}
                onClick={() => setStep(i)}>
                <span>0{i + 1}</span> {title}
              </button>
            ))}
          </div>
          <div className={styles.trace} aria-hidden="true">
            <svg viewBox="0 0 110 52" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M0 26h8l4-4 5 9 6-16 5 20 6-29 5 39 5-42 6 46 6-38 6 28 4-19 6 13 5-11 6 7 4-3h23" />
            </svg>
            <div><i style={{ transform: 'scaleX(' + ((step + 1) / 3) + ')' }} /></div>
            <FileCheck2 size={24} color={last ? 'currentColor' : 'var(--muted)'} />
          </div>
          <div id="conversation" aria-live="polite" aria-atomic="true">
            {steps.map((item, i) => (
              <div key={item.title} className={i !== step ? styles.inactive : undefined}>
                <div className={styles.panel}>
                  <div>
                    <h3 className={styles.stepTitle}>{item.title}</h3>
                    <p className="micro">{item.speaker}</p>
                    <p className={styles.line}>{item.line}</p>
                    {item.reply && <p className={styles.reply}>Customer replies, {item.reply}</p>}
                  </div>
                  <div className={styles.note}>
                    <p className="micro">Callback note</p>
                    <p>{item.note}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className={styles.next} type="button" onClick={() => setStep((step + 1) % steps.length)}>
            {last ? <>Start again <RotateCcw size={17} /></> : <>Next step <ArrowRight size={18} /></>}
          </button>
          <noscript>
            <style>{`#conversation > div, #conversation h3 { display: block }
              [aria-labelledby="callback"] :is(button, [role="group"]) { display: none }`}</style>
          </noscript>
        </div>
        <div className={styles.follow}>
          <p>A useful note gives the next person a task, a time and a reason to call.</p>
          <TextLink href="/services">See how we handle follow-ups</TextLink>
        </div>
      </div>
    </section>
  )
}
