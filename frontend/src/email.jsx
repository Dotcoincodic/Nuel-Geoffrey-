import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FiAlertCircle, FiCheckCircle, FiLoader, FiPaperclip, FiSend, FiX } from 'react-icons/fi'
import { sendContactMessage } from './api'
import { btnPrimary, fieldCls } from './ui'

export const CONTACT_EMAIL = 'hello@nuelgeoffrey.com'
export const EMAIL_COMPOSER_EVENT = 'open-email-composer'

export function EmailAddress({ children = CONTACT_EMAIL, className = '', ...props }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(EMAIL_COMPOSER_EVENT))}
      className={className}
      aria-label={`Write an email to ${CONTACT_EMAIL}`}
      {...props}
    >
      {children}
    </button>
  )
}

const initialForm = { fullName: '', email: '', subject: '', message: '' }
const acceptedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
const maxAttachmentSize = 5 * 1024 * 1024

export function EmailComposer({ open, onClose }) {
  const [form, setForm] = useState(initialForm)
  const [attachment, setAttachment] = useState(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const nameRef = useRef(null)
  const fileRef = useRef(null)
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    requestAnimationFrame(() => nameRef.current?.focus())
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }))
  const close = () => {
    onClose()
  }
  const chooseAttachment = (event) => {
    const file = event.target.files?.[0] || null
    setError('')
    if (file && !acceptedTypes.includes(file.type)) {
      setError('Choose a PDF, JPEG, PNG, or WebP attachment.')
      event.target.value = ''
      return
    }
    if (file && file.size > maxAttachmentSize) {
      setError('Attachments must be 5 MB or smaller.')
      event.target.value = ''
      return
    }
    setAttachment(file)
  }
  const submit = async (event) => {
    event.preventDefault()
    const formElement = event.currentTarget
    setBusy(true)
    setError('')
    try {
      const data = new FormData(formElement)
      data.set('type', 'contact')
      if (attachment) data.set('attachment', attachment)
      await sendContactMessage(data)
      setSent(true)
      setForm(initialForm)
      setAttachment(null)
      formElement.reset()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your message could not be sent. Please try again.')
    } finally {
      setBusy(false)
    }
  }
  const sendAnother = () => {
    setSent(false)
    setError('')
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-end justify-center overflow-y-auto bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
          onMouseDown={(event) => { if (event.target === event.currentTarget) close() }}
        >
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="email-compose-title" aria-describedby="email-compose-description"
            className="my-auto max-h-[96dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-black/10 bg-paper-raised p-5 text-neutral-900 shadow-2xl dark:border-white/10 dark:bg-night-raised dark:text-neutral-100 sm:rounded-3xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Contact the studio</p>
                <h2 id="email-compose-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Let&apos;s Start a Conversation</h2>
                <p id="email-compose-description" className="mt-3 max-w-xl text-sm leading-6 text-neutral-600 dark:text-neutral-300">
                  Have a question, business proposal, collaboration opportunity, or simply want to get in touch? Send a message directly and I&apos;ll get back to you as soon as possible.
                </p>
              </div>
              <button type="button" onClick={close} aria-label="Close email form" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-black/10 text-xl transition hover:border-primary hover:text-primary dark:border-white/15">
                <FiX aria-hidden="true" />
              </button>
            </div>

            {sent ? (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} role="status" className="mt-7 rounded-2xl border border-green-700/15 bg-green-700/5 p-5 dark:border-green-300/20 dark:bg-green-300/5">
                <div className="flex items-start gap-3">
                  <FiCheckCircle aria-hidden="true" className="mt-0.5 shrink-0 text-xl text-green-700 dark:text-green-300" />
                  <div><h3 className="font-semibold">Message sent</h3><p className="mt-1 text-sm text-neutral-600 dark:text-neutral-300">Thank you for reaching out. Your message has been delivered to the studio.</p></div>
                </div>
                <button type="button" onClick={sendAnother} className="mt-5 text-sm font-semibold text-primary hover:underline">Send another message</button>
              </motion.div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">Full Name <span className="text-red-600">*</span>
                    <input ref={nameRef} name="fullName" required maxLength={100} autoComplete="name" value={form.fullName} onChange={update('fullName')} placeholder="Your full name" className={`${fieldCls} mt-1.5`} />
                  </label>
                  <label className="block text-sm font-medium">Email Address <span className="text-red-600">*</span>
                    <input name="email" type="email" required maxLength={254} autoComplete="email" value={form.email} onChange={update('email')} placeholder="you@example.com" className={`${fieldCls} mt-1.5`} />
                  </label>
                </div>
                <label className="block text-sm font-medium">Subject <span className="text-red-600">*</span>
                  <input name="subject" required maxLength={200} value={form.subject} onChange={update('subject')} placeholder="What would you like to discuss?" className={`${fieldCls} mt-1.5`} />
                </label>
                <label className="block text-sm font-medium">Message Description <span className="text-red-600">*</span>
                  <textarea name="message" required minLength={1} maxLength={5000} rows={5} value={form.message} onChange={update('message')} placeholder="Write your message here..." className={`${fieldCls} mt-1.5 resize-y`} />
                </label>

                <div>
                  <label htmlFor="email-attachment" className="block text-sm font-medium">Attachment <span className="font-normal text-neutral-500">(optional, up to 5 MB)</span></label>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3">
                    <input ref={fileRef} id="email-attachment" name="attachment" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" onChange={chooseAttachment} className="sr-only" />
                    <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-full border border-black/15 px-4 py-2 text-sm transition hover:border-primary dark:border-white/20">
                      <FiPaperclip aria-hidden="true" /> Choose a file
                    </button>
                    <span className="min-w-0 truncate text-sm text-neutral-500">{attachment ? `${attachment.name} · ${(attachment.size / 1024).toFixed(0)} KB` : 'PDF, JPEG, PNG, or WebP'}</span>
                    {attachment && <button type="button" onClick={() => { setAttachment(null); if (fileRef.current) fileRef.current.value = '' }} className="text-sm text-red-600 hover:underline">Remove file</button>}
                  </div>
                </div>

                <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
                  <label>Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
                </div>
                {error && <p role="alert" className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"><FiAlertCircle aria-hidden="true" className="mt-0.5 shrink-0" />{error}</p>}
                <div className="flex flex-col-reverse gap-3 border-t border-black/10 pt-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-neutral-500">Your details are used only to respond to this message.</p>
                  <button type="submit" disabled={busy} className={`${btnPrimary} min-w-40 gap-2 disabled:cursor-wait disabled:opacity-65`}>
                    {busy ? <><FiLoader aria-hidden="true" className="animate-spin" /> Sending…</> : <><FiSend aria-hidden="true" /> Send Message</>}
                  </button>
                </div>
              </form>
            )}
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
