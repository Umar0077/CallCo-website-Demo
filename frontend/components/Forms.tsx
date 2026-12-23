'use client'

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Controller,
  useForm,
  type FieldValues,
  type Path,
  type UseFormRegisterReturn,
  type UseFormReturn,
} from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowUpRight, Check, ChevronDown, FileCheck2, RotateCcw, Upload } from 'lucide-react'
import {
  applicationSchema,
  arrangements,
  contactSchema,
  inquiryTypes,
  MAX_RESUME_BYTES,
  type ApplicationFields,
  type ContactFields,
} from '@/shared/forms'
import { useSite } from './SiteContext'
import { trackSubmission } from './Analytics'
import { getCampaignSource } from './campaignSource'
import styles from './forms.module.css'

const fieldNames: Record<string, string> = {
  name: 'Full name', email: 'Email address', phone: 'Phone', city: 'City',
  inquiryType: 'Inquiry type', company: 'Company name', message: 'Message',
  position: 'Position', experience: 'Experience', arrangement: 'Preferred work arrangement',
  resume: 'CV', consent: 'Consent',
}

type FieldProps = {
  input: UseFormRegisterReturn
  label: string
  type?: 'tel' | 'text' | 'email'
  autoComplete?: string
  error?: string
  hint?: string
  maxLength?: number
  options?: readonly string[]
  multiline?: boolean
  optional?: boolean
  wide?: boolean
}

function Field({
  input,
  label,
  type = 'text',
  autoComplete,
  error,
  hint,
  maxLength,
  options,
  multiline,
  optional,
  wide,
}: FieldProps) {
  const id = 'input-' + input.name
  const props = {
    ...input,
    id,
    autoComplete,
    required: !optional,
    'aria-invalid': !!error,
    'aria-describedby': error || hint ? id + '-note' : undefined,
  }
  return (
    <div className={wide || multiline ? styles.wide : undefined}>
      <div className={styles.control} data-invalid={!!error}>
        {options ? (
          <>
            <select {...props}>
              {options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </>
        ) : multiline ? (
          <textarea {...props} rows={4} maxLength={maxLength} placeholder=" " />
        ) : (
          <input {...props} type={type} maxLength={maxLength} placeholder=" " />
        )}
        <label htmlFor={id}>
          {label}
          {optional && ' (optional)'}
        </label>
      </div>
      {(error || hint) && (
        <p id={id + '-note'} className={error ? styles.error : styles.hint} aria-live="polite">
          {error || hint}
        </p>
      )}
    </div>
  )
}

type SubmissionProps<T extends FieldValues> = {
  endpoint: '/api/apply' | '/api/contact'
  form: UseFormReturn<T>
  consent: UseFormRegisterReturn
  trap: UseFormRegisterReturn
  selection?: string
  subject?: string
  children: ReactNode
}

// Web3Forms accepts direct browser submissions. Send only the contact fields needed for a reply.
async function notifyContact(accessKey: string, values: unknown) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const contact = contactSchema.parse(values)
    const body = new FormData()
    body.set('access_key', accessKey)
    body.set('subject', 'CallCo website · ' + contact.inquiryType)
    body.set('name', contact.name)
    body.set('email', contact.email)
    body.set('phone', contact.phone)
    if (contact.company) body.set('company', contact.company)
    body.set('inquiryType', contact.inquiryType)
    body.set('message', contact.message)
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body,
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'origin',
      redirect: 'error',
      signal: controller.signal,
    })
    if (!response.ok || (await response.json())?.success !== true) throw new Error('Notification not confirmed')
  } catch {
    // The browser may block third-party requests. Never expose form values or ask for a duplicate.
    console.warn('[CallCo] Inquiry saved. Email notification could not be confirmed.')
  } finally {
    clearTimeout(timeout)
  }
}

function Submission<T extends FieldValues>({
  endpoint,
  form,
  consent,
  trap,
  selection = '',
  subject,
  children,
}: SubmissionProps<T>) {
  const site = useSite()
  const applying = endpoint === '/api/apply'
  const [failure, setFailure] = useState('')
  const [receipt, setReceipt] = useState<string | null>(null)
  const received = receipt === selection
  const confirmation = useRef<HTMLDivElement>(null)
  const previous = useRef<{ id: string; values: T } | null>(null)
  const posting = useRef(false)
  const { isSubmitting, errors } = form.formState
  const invalidFields = Object.keys(errors).filter((name) => Object.hasOwn(fieldNames, name))
  const retry = !!failure && !invalidFields.length

  useEffect(() => {
    if (received) confirmation.current?.focus()
  }, [received])

  async function submit(values: T) {
    try {
      const body = new FormData()
      const entries = Object.entries(values)
      for (const [key, value] of entries) {
        if (value !== undefined) body.set(key, value instanceof File ? value : String(value))
      }
      // Reuse an id after a lost response only if this is the same submission.
      const last = previous.current
      if (
        !last ||
        entries.length !== Object.keys(last.values).length ||
        entries.some(([key, value]) => last.values[key] !== value)
      ) {
        previous.current = { id: crypto.randomUUID(), values: { ...values } }
      }
      body.set('requestId', previous.current!.id)
      if (!applying) {
        for (const [key, value] of Object.entries(getCampaignSource())) body.set(key, value)
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 45000)
      const response = await fetch(endpoint, { method: 'POST', body, signal: controller.signal }).finally(
        () => clearTimeout(timer),
      )
      const result = await response.json().catch(() => null)
      if (response.ok && result?.ok === true) {
        if (!applying && typeof result.web3formsAccessKey === 'string')
          void notifyContact(result.web3formsAccessKey, values)
        previous.current = null
        form.reset()
        setReceipt(selection)
        trackSubmission(applying ? 'job_application_submit' : 'generate_lead')
        return
      }

      if (response.status === 409) previous.current = null
      let first: Path<T> | undefined
      for (const [field, message] of Object.entries(result?.fields ?? {})) {
        if (field === 'website' || !Object.hasOwn(values, field) || typeof message !== 'string') continue
        first ??= field as Path<T>
        form.setError(field as Path<T>, { type: 'server', message })
      }
      if (first) {
        // Let React enable the fieldset again before moving keyboard focus.
        requestAnimationFrame(() => form.setFocus(first))
        return
      }
      setFailure(
        typeof result?.error === 'string'
          ? result.error
          : 'We couldn’t confirm receipt. Your details are still here. Please try again.',
      )
    } catch {
      setFailure(
        'We couldn’t confirm receipt. Check your connection and try again. Your details are still here.',
      )
    }
  }

  if (received)
    return (
      <div className={styles.received} ref={confirmation} tabIndex={-1} role="status" aria-live="polite">
        <div aria-hidden="true">
          <Check size={34} />
        </div>
        <p>
          {applying
            ? 'Your application has been received.'
            : "Your message has been received. We'll be in touch."}
        </p>
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setReceipt(null)
            requestAnimationFrame(() => form.setFocus('name' as Path<T>))
          }}
        >
          Return to form <RotateCcw size={17} />
        </button>
      </div>
    )

  return (
    <form
      noValidate
      method="post"
      action={endpoint}
      encType="multipart/form-data"
      aria-label={applying ? 'Job application' : 'Contact form'}
      aria-busy={isSubmitting}
      onSubmit={(event) => {
        event.preventDefault()
        if (posting.current) return
        posting.current = true
        setFailure('')
        void form
          .handleSubmit(submit)(event)
          .finally(() => {
            posting.current = false
          })
      }}
    >
      {subject && (
        <p className={styles.subject}>
          Enquiry about <strong>{subject}</strong>
        </p>
      )}
      {!!form.formState.submitCount && invalidFields.length > 0 && (
        <div className={styles.failure} role="alert">
          <p>Please check the highlighted fields.</p>
          <ul>
            {invalidFields.map(name => (
              <li key={name}>
                <button type="button" onClick={() => form.setFocus(name as Path<T>)}>
                  {fieldNames[name]}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <span className="sr-only" role="status">
        {isSubmitting && (applying ? 'Submitting your application…' : 'Sending your message…')}
      </span>
      <fieldset disabled={isSubmitting} className={styles.fields}>
        <input {...trap} type="text" aria-label="Leave this blank" autoComplete="off" hidden />
        {children}
        <div className={styles.wide}>
          <label className={styles.consent}>
            <input
              type="checkbox"
              {...consent}
              required
              aria-invalid={!!errors.consent}
              aria-describedby={errors.consent ? 'consent-error' : undefined}
            />
            <span>
              I agree to {site.name} using my information to{' '}
              {applying
                ? 'review my application and contact me about relevant roles'
                : 'respond to my inquiry'}{' '}
              as described in the{' '}
              <a href="/privacy" target="_blank" rel="noreferrer">
                Privacy Policy
              </a>
              .
            </span>
          </label>
          {errors.consent && (
            <p id="consent-error" className={styles.error}>
              {String(errors.consent.message)}
            </p>
          )}
        </div>
        {retry && (
          <p className={`${styles.wide} ${styles.failure}`} role="alert">
            {failure}
          </p>
        )}
        <button type="submit" className={`action ${styles.send}`} disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <span>{applying ? 'Submitting…' : 'Sending…'}</span>
              <i className={styles.progress} aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
                <i />
              </i>
            </>
          ) : (
            <>
              <span>{retry && 'Retry · '}{applying ? 'Submit Application' : 'Send Message'}</span>
              {retry ? <RotateCcw size={18} /> : <ArrowUpRight size={19} />}
            </>
          )}
        </button>
      </fieldset>
    </form>
  )
}

export function ContactForm() {
  const site = useSite()
  const query = useSearchParams()
  const campaign = site.campaigns.find(
    (item) => item.title === query.get('campaign') || item.short === query.get('campaign'),
  )
  const service = site.services.find((item) => item.title === query.get('service'))
  const inquiryType = campaign ? 'Campaigns' : service ? 'Business services' : 'General inquiry'
  const message = campaign
    ? `I’d like to discuss the ${campaign.title} campaign.`
    : service ? `I’d like to discuss ${service.title}.` : ''
  const form = useForm<ContactFields>({
    resolver: zodResolver(contactSchema, undefined, { raw: true }),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      website: '',
      consent: false,
      inquiryType,
      company: '',
      message,
    },
  })
  const {
    register,
    reset,
    formState: { errors },
  } = form
  useEffect(() => {
    reset((current) => ({ ...current, inquiryType, message }), { keepDirtyValues: true })
  }, [reset, inquiryType, message])

  return (
    <Submission
      endpoint="/api/contact"
      form={form}
      subject={campaign?.title ?? service?.title}
      consent={register('consent')}
      trap={register('website')}
    >
      <Field
        label="Full Name"
        input={register('name')}
        autoComplete="name"
        maxLength={100}
        error={errors.name?.message}
      />
      <Field
        label="Email Address"
        input={register('email')}
        type="email"
        autoComplete="email"
        maxLength={254}
        error={errors.email?.message}
      />
      <Field
        label="Phone Number"
        input={register('phone')}
        type="tel"
        autoComplete="tel"
        maxLength={32}
        error={errors.phone?.message}
      />
      <Field
        label="Inquiry Type"
        input={register('inquiryType')}
        options={inquiryTypes}
        error={errors.inquiryType?.message}
      />
      <Field
        label="Company Name"
        input={register('company')}
        optional
        wide
        autoComplete="organization"
        maxLength={120}
        error={errors.company?.message}
      />
      <Field
        label="Message"
        input={register('message')}
        multiline
        maxLength={3000}
        error={errors.message?.message}
      />
      <p className={`${styles.wide} ${styles.example}`}>
        <strong>Example brief</strong> “We need help returning around 80 requested calls a week during Eastern
        business hours. Our in-house team will handle product questions. Can we discuss a callback process?”
      </p>
    </Submission>
  )
}

export function ApplicationForm({
  position,
  positions,
  selectionId,
}: {
  position: string
  positions: string[]
  selectionId?: number
}) {
  const schema = useMemo(() => applicationSchema(positions), [positions])
  const form = useForm<ApplicationFields>({
    resolver: zodResolver(schema, undefined, { raw: true }),
    mode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      website: '',
      consent: false,
      city: '',
      experience: '',
      message: '',
      position: position || 'General interest',
      arrangement: 'Either',
    },
  })
  const {
    register,
    setValue,
    formState: { errors },
  } = form
  useEffect(() => {
    setValue('position', position || 'General interest', { shouldValidate: true })
  }, [position, selectionId, setValue])

  return (
    <Submission
      endpoint="/api/apply"
      form={form}
      selection={position + '/' + selectionId}
      consent={register('consent')}
      trap={register('website')}
    >
      <Field
        label="Full Name"
        input={register('name')}
        autoComplete="name"
        maxLength={100}
        error={errors.name?.message}
      />
      <Field
        label="Email Address"
        input={register('email')}
        type="email"
        autoComplete="email"
        maxLength={254}
        error={errors.email?.message}
      />
      <Field
        label="Phone or WhatsApp"
        input={register('phone')}
        type="tel"
        autoComplete="tel"
        maxLength={32}
        error={errors.phone?.message}
      />
      <Field
        label="City"
        input={register('city')}
        autoComplete="address-level2"
        maxLength={100}
        error={errors.city?.message}
      />
      <Field
        label="Position"
        input={register('position')}
        wide
        options={positions}
        error={errors.position?.message}
      />
      <Field
        label="Experience"
        input={register('experience')}
        maxLength={500}
        wide
        error={errors.experience?.message}
        hint="Describe your experience briefly, or write “No experience yet”."
      />
      <Field
        label="Preferred Work Arrangement"
        input={register('arrangement')}
        wide
        options={arrangements}
        error={errors.arrangement?.message}
      />
      <Controller
        name="resume"
        control={form.control}
        render={({ field, fieldState }) => (
          <div className={styles.wide}>
            <label className={styles.upload} data-invalid={!!fieldState.error}>
              {field.value ? <FileCheck2 /> : <Upload />}
              <span>
                <strong>Upload résumé</strong>
                <span id="file-hint">
                  {field.value?.name ||
                    `PDF up to ${MAX_RESUME_BYTES / 1048576} MB · No password protection`}
                </span>
              </span>
              <input
                ref={field.ref}
                name={field.name}
                type="file"
                accept=".pdf,application/pdf"
                required
                aria-label="Upload résumé"
                aria-invalid={!!fieldState.error}
                aria-describedby={fieldState.error ? 'file-error' : 'file-hint'}
                onBlur={field.onBlur}
                onChange={(event) => field.onChange(event.target.files?.[0])}
              />
            </label>
            {fieldState.error && (
              <p className={styles.error} id="file-error" aria-live="polite">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />
      <Field
        label="Message"
        input={register('message')}
        multiline
        optional
        maxLength={3000}
        error={errors.message?.message}
      />
    </Submission>
  )
}
