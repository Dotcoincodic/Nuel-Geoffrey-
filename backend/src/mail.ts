import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import * as nodemailer from 'nodemailer'

type MailAttachment = { filename: string; mimetype: string; data: Buffer }

export const esc = (s: any) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
export const naira = (n: number) => '₦' + Number(n || 0).toLocaleString('en-NG')

const lines = (o: any) => o.items.map((i: any) => `<li>${esc(i.title)}, ${esc(i.option)} x${i.qty}, ${naira(i.price * i.qty)}</li>`).join('')
const summary = (o: any) =>
  `<ul>${lines(o)}</ul><p>Subtotal ${naira(o.subtotal)}<br>Shipping ${naira(o.shipping)}<br><b>Total ${naira(o.total)}</b></p>` +
  `<p>Deliver to: ${esc(o.customer.name)}, ${esc(o.customer.phone)}<br>${esc(o.customer.address)}</p>`

@Injectable()
export class MailService {
  private readonly log = new Logger('Mail')
  private readonly transport: nodemailer.Transporter | null

  constructor() {
    this.transport = process.env.SMTP_HOST
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: process.env.SMTP_SECURE === 'true',
          auth: process.env.SMTP_USER || process.env.SMTP_PASS
            ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
            : undefined,
        })
      : null
  }

  get adminEmail() {
    return process.env.ADMIN_NOTIFY_EMAIL || 'hello@nuelgeoffrey.com'
  }

  private get fromEmail() {
    return process.env.EMAIL_FROM || process.env.MAIL_FROM || ''
  }

  private async deliver(
    to: string,
    subject: string,
    html: string,
    options: { replyTo?: string; attachments?: MailAttachment[] } = {},
  ) {
    const from = this.fromEmail.trim()
    if (!from) throw new Error('EMAIL_FROM (or legacy MAIL_FROM) is not configured.')
    const safeSubject = subject.replace(/[\r\n]+/g, ' ').trim()
    const attachments = options.attachments || []

    if (process.env.EMAIL_PROVIDER_API_KEY?.trim()) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.EMAIL_PROVIDER_API_KEY.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: safeSubject,
          html,
          ...(options.replyTo ? { reply_to: options.replyTo } : {}),
          ...(attachments.length ? {
            attachments: attachments.map((file) => ({ filename: file.filename, content: file.data.toString('base64') })),
          } : {}),
        }),
        signal: AbortSignal.timeout(15000),
      })
      if (!response.ok) throw new Error(`Resend rejected the email (HTTP ${response.status}).`)
      return response.json().catch(() => ({}))
    }

    if (this.transport) {
      return this.transport.sendMail({
        from,
        to,
        subject: safeSubject,
        html,
        ...(options.replyTo ? { replyTo: options.replyTo } : {}),
        ...(attachments.length ? {
          attachments: attachments.map((file) => ({ filename: file.filename, contentType: file.mimetype, content: file.data })),
        } : {}),
      })
    }

    throw new Error('Email delivery is not configured.')
  }

  // Existing order notifications stay best effort so payment state is not tied to email availability.
  async send(to: string, subject: string, html: string) {
    try {
      await this.deliver(to, subject, html)
    } catch (e: any) {
      this.log.error(`Could not send "${subject}" to ${to}: ${e.message}`)
    }
  }

  async sendContactMessage(m: any) {
    const submitted = new Date(m.createdAt || Date.now()).toISOString()
    const body = esc(m.message).replace(/\r?\n/g, '<br>')
    const attachments = (m.attachments || []).map((file: any) => ({
      filename: file.filename,
      mimetype: file.mimetype,
      data: Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data?.buffer || file.data || []),
    })) as MailAttachment[]
    const attachmentList = attachments.length
      ? `<ul>${attachments.map((file) => `<li>${esc(file.filename)} (${esc(file.mimetype)})</li>`).join('')}</ul>`
      : '<p>No attachment.</p>'
    const html = `<div style="margin:0;background:#f5f4f0;padding:32px 16px;font-family:Arial,sans-serif;color:#24231f"><div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e2d9;border-radius:16px;overflow:hidden"><div style="background:#171612;padding:24px 28px;color:#fff"><p style="margin:0 0 8px;color:#e0a100;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">Website message</p><h1 style="margin:0;font-size:22px">${esc(m.subject)}</h1></div><div style="padding:26px 28px"><p><b>From:</b> ${esc(m.fullName || m.name)}</p><p><b>Email:</b> ${esc(m.email)}</p><p><b>Submitted:</b> ${esc(submitted)}</p><hr style="border:0;border-top:1px solid #e5e2d9;margin:22px 0"><h2 style="font-size:15px">Message</h2><p style="line-height:1.65">${body}</p><h2 style="font-size:15px;margin-top:24px">Attachments</h2>${attachmentList}</div></div></div>`
    try {
      await this.deliver(this.adminEmail, `Website message: ${m.subject}`, html, { replyTo: m.email, attachments })
    } catch (error: any) {
      this.log.error(`Could not deliver website message ${String(m.id || m._id || '')}: ${error.message}`)
      throw new ServiceUnavailableException('Your message was saved to the website inbox, but its email notification could not be delivered. Please do not resubmit; the studio inbox contains your message.')
    }
  }

  async sendReply(m: any, message: string) {
    const body = esc(message).replace(/\r?\n/g, '<br>')
    const html = `<div style="margin:0;background:#f5f4f0;padding:32px 16px;font-family:Arial,sans-serif;color:#24231f"><div style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e5e2d9;border-radius:16px;padding:28px"><p style="margin:0 0 8px;color:#9a6b00;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">Nuel Geoffrey</p><h1 style="margin:0 0 20px;font-size:22px">${esc(m.subject || 'Your message')}</h1><p style="line-height:1.65">${body}</p><hr style="border:0;border-top:1px solid #e5e2d9;margin:24px 0"><p style="color:#666;font-size:13px">In reply to your message sent ${esc(new Date(m.createdAt || Date.now()).toLocaleString('en'))}.</p></div></div>`
    try {
      await this.deliver(m.email, `Re: ${m.subject || 'Your message'}`, html)
    } catch (error: any) {
      this.log.error(`Could not deliver reply for message ${String(m.id || m._id || '')}: ${error.message}`)
      throw new ServiceUnavailableException('The reply could not be sent. Your draft is still available; check the email service configuration and try again.')
    }
  }

  orderPlacedUnpaid(o: any) {
    const bank = esc(process.env.BANK_DETAILS || 'We will email you payment details shortly.')
    void this.send(o.customer.email, `Order ${o.ref} received`, `<p>Thank you, ${esc(o.customer.name)}. We received your order <b>${esc(o.ref)}</b>.</p>${summary(o)}<p>To complete it, pay ${naira(o.total)} by bank transfer using ${esc(o.ref)} as the reference:</p><p>${bank}</p>`)
    void this.send(this.adminEmail, `New order ${o.ref} (awaiting payment)`, `<p>New order from ${esc(o.customer.name)}, ${esc(o.customer.email)}.</p>${summary(o)}`)
  }

  orderPaid(o: any) {
    void this.send(o.customer.email, `Payment received for order ${o.ref}`, `<p>Thank you, ${esc(o.customer.name)}. Your payment of ${naira(o.total)} was received.</p>${summary(o)}<p>We will be in touch about delivery.</p>`)
    void this.send(this.adminEmail, `Order ${o.ref} PAID`, `<p>${esc(o.customer.name)} paid ${naira(o.total)}.</p>${summary(o)}`)
  }

  newMessage(m: any) {
    const what = m.type === 'comment' ? `a comment on "${esc(m.videoTitle)}"` : 'a contact form message'
    void this.send(this.adminEmail, `New ${m.type === 'comment' ? 'comment' : 'message'} from ${m.name}`, `<p>${esc(m.name)}${m.email ? ` (${esc(m.email)})` : ''} sent ${what}:</p><p>${esc(m.message).replace(/\n/g, '<br>')}</p>`)
  }
}
