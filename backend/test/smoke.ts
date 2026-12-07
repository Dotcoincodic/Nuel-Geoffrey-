import 'reflect-metadata'
import { ValidationPipe } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { getConnectionToken, getModelToken } from '@nestjs/mongoose'
import { Test } from '@nestjs/testing'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import * as bcrypt from 'bcryptjs'
import { createHmac } from 'crypto'
import { Types } from 'mongoose'
import { AdminGuard, AuthController } from '../src/auth'
import { crud, MessagesController, PortfolioController, PublicController, SettingsService, VideoReactionsController } from '../src/content'
import { MailService } from '../src/mail'
import { OrdersController, OrdersService } from '../src/orders'
import { HealthController } from '../src/health'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'

class Doc {
  constructor(public d: any) {}
  get _id() { return this.d._id }
  get(k: string) { return this.d[k] }
  set(o: any) { Object.assign(this.d, o) }
  async save() { return this }
  toObject() { return { ...this.d } }
  toJSON() { const { _id, ...r } = this.d; return { ...r, id: String(_id) } }
}
const matchesValue = (actual: any, expected: any): boolean => {
  if (expected instanceof RegExp) return expected.test(String(actual || ''))
  if (!expected || typeof expected !== 'object' || expected instanceof Date || Buffer.isBuffer(expected)) return actual === expected
  if ('$in' in expected) return expected.$in.some((value: any) => String(actual) === String(value))
  if ('$ne' in expected && actual === expected.$ne) return false
  if ('$exists' in expected && Boolean(actual !== undefined) !== Boolean(expected.$exists)) return false
  if ('$regex' in expected && !(new RegExp(expected.$regex, expected.$options || '').test(String(actual || '')))) return false
  if ('$gte' in expected && !(new Date(actual).getTime() >= new Date(expected.$gte).getTime())) return false
  if ('$lte' in expected && !(new Date(actual).getTime() <= new Date(expected.$lte).getTime())) return false
  return true
}
const match = (d: any, q: any): boolean => Object.entries(q || {}).every(([k, v]: any) => {
  if (k === '$or') return v.some((clause: any) => match(d, clause))
  if (k === '$and') return v.every((clause: any) => match(d, clause))
  if (k === '_id') return v?.$in ? v.$in.map(String).includes(String(d._id)) : String(d._id) === String(v)
  return matchesValue(d[k], v)
})
const applyUpdate = (doc: Doc, update: any) => {
  doc.set(update.$set || {})
  for (const [key, value] of Object.entries(update.$push || {})) {
    const current = doc.get(key) || []
    doc.set({ [key]: [...current, value] })
  }
}
class Fake {
  docs: Doc[] = []
  async create(x: any) { const now = new Date(); const doc = new Doc({ _id: new Types.ObjectId(), createdAt: now, updatedAt: now, ...x }); this.docs.push(doc); return doc }
  find(q?: any) { const r = this.docs.filter((x) => match(x.d, q)); const p: any = Promise.resolve(r); p.sort = () => p; return p }
  async findOne(q: any) { return this.docs.find((x) => match(x.d, q)) || null }
  async findById(id: any) { return this.findOne({ _id: id }) }
  async findByIdAndUpdate(id: any, update: any) { const doc = await this.findById(id); if (doc) applyUpdate(doc, update); return doc }
  async findByIdAndDelete(id: any) { const doc = await this.findById(id); if (doc) this.docs = this.docs.filter((item) => item !== doc); return doc }
  async findOneAndUpdate(q: any, u: any, o?: any) { let doc = await this.findOne(q); if (!doc && o?.upsert) doc = await this.create(q); if (doc) applyUpdate(doc, u); return doc }
  async updateMany(q: any, u: any) { this.docs.filter((x) => match(x.d, q)).forEach((x) => x.set(u.$set)); return {} }
  async deleteOne(q: any) { this.docs = this.docs.filter((x) => !match(x.d, q)); return {} }
}

const ok = (name: string, cond: boolean, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`); if (!cond) process.exitCode = 1 }

async function main() {
  const originalFetch = globalThis.fetch
  const emailEnv = { apiKey: process.env.EMAIL_PROVIDER_API_KEY, from: process.env.EMAIL_FROM, recipient: process.env.ADMIN_NOTIFY_EMAIL }
  const resendPayloads: any[] = []
  process.env.EMAIL_PROVIDER_API_KEY = 'smoke-test-key'
  process.env.EMAIL_FROM = 'Nuel Geoffrey <messages@nuelgeoffrey.com>'
  process.env.ADMIN_NOTIFY_EMAIL = 'hello@nuelgeoffrey.com'
  globalThis.fetch = (async (_input: any, init: any) => {
    resendPayloads.push(JSON.parse(init.body))
    return new Response('{"id":"smoke-email"}', { status: 200, headers: { 'Content-Type': 'application/json' } })
  }) as typeof fetch
  try {
    const mail = new MailService()
    await mail.sendContactMessage({
      id: 'email-smoke', fullName: 'Ada Lovelace', email: 'ada@example.com', subject: 'Studio inquiry',
      message: 'Hello <studio>', createdAt: new Date(),
      attachments: [{ filename: 'brief.pdf', mimetype: 'application/pdf', data: Buffer.from('%PDF-smoke') }],
    })
    await mail.sendReply({ email: 'ada@example.com', subject: 'Studio inquiry', createdAt: new Date() }, 'Thank you.')
    ok('Resend contact mail uses the verified sender and visitor Reply-To', resendPayloads[0]?.from === 'Nuel Geoffrey <messages@nuelgeoffrey.com>' && resendPayloads[0]?.to?.[0] === 'hello@nuelgeoffrey.com' && resendPayloads[0]?.reply_to === 'ada@example.com')
    ok('contact email includes an encoded attachment and replies go to the sender', resendPayloads[0]?.attachments?.[0]?.content === Buffer.from('%PDF-smoke').toString('base64') && resendPayloads[1]?.to?.[0] === 'ada@example.com' && resendPayloads[1]?.from === 'Nuel Geoffrey <messages@nuelgeoffrey.com>')
  } finally {
    globalThis.fetch = originalFetch
    if (emailEnv.apiKey === undefined) delete process.env.EMAIL_PROVIDER_API_KEY; else process.env.EMAIL_PROVIDER_API_KEY = emailEnv.apiKey
    if (emailEnv.from === undefined) delete process.env.EMAIL_FROM; else process.env.EMAIL_FROM = emailEnv.from
    if (emailEnv.recipient === undefined) delete process.env.ADMIN_NOTIFY_EMAIL; else process.env.ADMIN_NOTIFY_EMAIL = emailEnv.recipient
  }

  const models: Record<string, Fake> = {}
  const connection = { readyState: 1 }
  const mailEvents: { contacts: any[]; replies: any[] } = { contacts: [], replies: [] }
  const mailStub = {
    sendContactMessage: async (message: any) => { mailEvents.contacts.push(message) },
    sendReply: async (message: any, reply: string) => { mailEvents.replies.push({ email: message.email, reply }) },
    newMessage: () => {}, orderPlacedUnpaid: () => {}, orderPaid: () => {},
  }
  const tokens = ['Work', 'Track', 'Video', 'Post', 'Setting', 'Message', 'Order', 'User', 'PortfolioProject', 'PortfolioGallery'].map((n) => (models[n] = new Fake(), { provide: getModelToken(n), useValue: models[n] }))
  await models.Setting.create({ key: 'site', email: 'old-contact@example.com' })
  tokens.push({ provide: getConnectionToken(), useValue: connection } as any)
  const mod = await Test.createTestingModule({
    imports: [JwtModule.register({ secret: 'x'.repeat(40) }), ThrottlerModule.forRoot([{ ttl: 60000, limit: 1000 }])],
    controllers: [AuthController, HealthController, PublicController, PortfolioController, VideoReactionsController, MessagesController, OrdersController, crud('works', 'Work')],
    providers: [AdminGuard, { provide: MailService, useValue: mailStub }, SettingsService, OrdersService, { provide: APP_GUARD, useClass: ThrottlerGuard }, ...tokens],
  }).compile()
  const app = mod.createNestApplication({ rawBody: true })
  app.setGlobalPrefix('api')
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }))
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, new DocumentBuilder().setTitle('Test API').setVersion('1').addBearerAuth().build()))
  await app.listen(0)
  const base = (await app.getUrl()).replace('[::1]', 'localhost')
  const call = async (method: string, path: string, body?: any, headers: any = {}, raw?: string) => {
    const res = await fetch(base + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: raw ?? (body ? JSON.stringify(body) : undefined) })
    return { status: res.status, json: (await res.json().catch(() => null)) as any }
  }

  const publicSite = await call('GET', '/public')
  ok('public endpoint works with defaults', publicSite.status === 200)
  ok('public contact address overrides previously saved settings', publicSite.json?.settings?.email === 'hello@nuelgeoffrey.com')
  const docs = await call('GET', '/docs-json')
  ok('OpenAPI docs include secured admin routes', docs.status === 200 && !!docs.json?.paths?.['/api/orders']?.get?.security?.length)
  ok('Swagger UI is served', (await call('GET', '/docs')).status === 200)
  ok('health endpoint reports connected database', (await call('GET', '/health')).status === 200)
  connection.readyState = 0
  ok('health endpoint reports disconnected database', (await call('GET', '/health')).status === 503)
  connection.readyState = 1
  ok('admin write without token is 401', (await call('POST', '/works', { title: 'x' })).status === 401)

  await models.User.create({ email: 'a@b.com', passwordHash: await bcrypt.hash('correct-password', 4) })
  ok('wrong password is 401', (await call('POST', '/auth/login', { email: 'a@b.com', password: 'nope' })).status === 401)
  const login = await call('POST', '/auth/login', { email: 'a@b.com', password: 'correct-password' })
  ok('right password returns a token', login.status === 201 && !!login.json.token)
  const auth = { Authorization: 'Bearer ' + login.json.token }

  ok('portfolio admin collection is protected', (await call('GET', '/portfolio/admin')).status === 401)
  const projectBody = { title: 'Community mural', category: 'murals', description: 'A published public artwork.', client: 'Community', location: 'Lagos', coverImage: '', images: [], status: 'published', featured: true, displayOrder: 1 }
  ok('invalid portfolio categories are rejected', (await call('POST', '/portfolio/admin/projects', { ...projectBody, category: 'unknown' }, auth)).status === 400)
  const project = await call('POST', '/portfolio/admin/projects', projectBody, auth)
  const draftProject = await call('POST', '/portfolio/admin/projects', { ...projectBody, title: 'Private draft', status: 'draft' }, auth)
  ok('admin can create portfolio projects', project.status === 201 && !!project.json?.id)
  ok('public portfolio only shows published projects', (await call('GET', '/portfolio')).json?.projects?.length === 1 && (await call('GET', '/portfolio')).json?.projects?.[0]?.title === 'Community mural')
  ok('admin portfolio includes drafts', (await call('GET', '/portfolio/admin', undefined, auth)).json?.projects?.length === 2 && !!draftProject.json?.id)
  const updatedProject = await call('PUT', '/portfolio/admin/projects/' + project.json.id, { ...projectBody, title: 'Community mural, updated' }, auth)
  ok('admin can update portfolio projects', updatedProject.status === 200 && updatedProject.json?.title === 'Community mural, updated')
  const gallery = await call('POST', '/portfolio/admin/galleries', { title: 'Mural details', category: 'murals', description: '', projectId: project.json.id, coverImage: '', images: [], status: 'published', displayOrder: 0 }, auth)
  ok('admin can create published galleries', gallery.status === 201 && (await call('GET', '/portfolio')).json?.galleries?.length === 1)
  ok('admin can remove a project', (await call('DELETE', '/portfolio/admin/projects/' + project.json.id, undefined, auth)).status === 200)

  ok('content DTO rejects invalid price values', (await call('POST', '/works', { title: 'Bad price', price: -1 }, auth)).status === 400)
  const w = await call('POST', '/works', { title: 'Piece', collection: 'sale', price: 100000, printPrice: 20000, status: 'available', customLabel: 'studio edition' }, auth)
  ok('admin can create a work', w.status === 201 && !!w.json.id)
  ok('flexible content schemas preserve custom fields', w.json.customLabel === 'studio edition')
  ok('admin can update a work', (await call('PUT', '/works/' + w.json.id, { title: 'Updated piece' }, auth)).status === 200)
  ok('public can list works', (await call('GET', '/works')).json[0]?.title === 'Updated piece')
  ok('settings DTO rejects negative shipping', (await call('PUT', '/settings', { shippingFee: -1 }, auth)).status === 400)
  await call('PUT', '/settings', { email: 'other-contact@example.com' }, auth)
  ok('administrator cannot change the fixed public contact address', (await call('GET', '/settings')).json?.email === 'hello@nuelgeoffrey.com')
  const customer = { name: 'Ada', email: 'ada@x.com', phone: '0801', address: 'Lagos' }

  ok('bad order body is 400', (await call('POST', '/orders', { items: [], customer })).status === 400)
  const o1 = await call('POST', '/orders', { customer, items: [{ workId: w.json.id, option: 'Original', price: 1 }] })
  ok('order created, price taken from DB not client', o1.status === 201 && o1.json.order.subtotal === 100000, JSON.stringify({ sub: o1.json?.order?.subtotal, ship: o1.json?.order?.shipping, total: o1.json?.order?.total }))
  ok('shipping fee added from settings', o1.json.order.total === 108000)
  ok('original is now reserved', models.Work.docs[0].get('status') === 'reserved')
  ok('second buyer is refused', (await call('POST', '/orders', { customer, items: [{ workId: w.json.id, option: 'Original' }] })).status === 400)
  ok('print order for same work still works', (await call('POST', '/orders', { customer, items: [{ workId: w.json.id, option: 'Print', qty: 2 }] })).json?.order?.subtotal === 40000)

  process.env.PAYSTACK_SECRET_KEY = 'sk_test_secret'
  const evt = JSON.stringify({ event: 'charge.success', data: { reference: o1.json.order.ref, amount: 10800000, currency: 'NGN' } })
  ok('webhook with bad signature is 401', (await call('POST', '/payments/webhook', undefined, { 'x-paystack-signature': 'bad' }, evt)).status === 401)
  const wrongAmt = JSON.stringify({ event: 'charge.success', data: { reference: o1.json.order.ref, amount: 100, currency: 'NGN' } })
  const sign = (b: string) => createHmac('sha512', 'sk_test_secret').update(b).digest('hex')
  await call('POST', '/payments/webhook', undefined, { 'x-paystack-signature': sign(wrongAmt) }, wrongAmt)
  ok('wrong amount does not mark paid', models.Order.docs[0].get('paid') === false)
  const good = await call('POST', '/payments/webhook', undefined, { 'x-paystack-signature': sign(evt) }, evt)
  ok('webhook with valid signature is 200', good.status === 200)
  ok('order marked paid and work sold', models.Order.docs[0].get('paid') === true && models.Work.docs[0].get('status') === 'sold')
  await call('POST', '/payments/webhook', undefined, { 'x-paystack-signature': sign(evt) }, evt)
  ok('repeat webhook is harmless', models.Order.docs[0].get('paid') === true)

  const paidCancel = await call('PATCH', '/orders/' + o1.json.order.id, { status: 'cancelled' }, auth)
  ok('cancelling a paid order keeps its original sold', paidCancel.status === 200 && models.Work.docs[0].get('status') === 'sold' && models.Order.docs[0].get('paid') === true)
  ok('cancelled orders cannot be reopened', (await call('PATCH', '/orders/' + o1.json.order.id, { status: 'delivered' }, auth)).status === 400)
  await models.Order.create({ ref: 'ART-CANCELLED', items: [], total: 100, paid: false, status: 'cancelled' })
  const latePayment = await mod.get(OrdersService).confirmPayment('ART-CANCELLED', 10000, 'NGN')
  ok('late payment does not reopen a cancelled order', latePayment.get('paid') === false && latePayment.get('status') === 'cancelled')

  delete process.env.PAYSTACK_SECRET_KEY
  const w2 = await call('POST', '/works', { title: 'Another piece', collection: 'sale', price: 5000, status: 'available' }, auth)
  const o2 = await call('POST', '/orders', { customer, items: [{ workId: w2.json.id, option: 'Original' }] })
  const cancelled = await call('PATCH', '/orders/' + o2.json.order.id, { status: 'cancelled' }, auth)
  ok('cancelling an unpaid order releases its reserved original', cancelled.status === 200 && models.Work.docs.find((x) => String(x._id) === w2.json.id).get('status') === 'available')

  ok('contact messages validate required fields', (await call('POST', '/messages', { type: 'contact', fullName: '', email: 'bad', subject: '', message: '' })).status === 400)
  ok('valid video comment accepted', (await call('POST', '/messages', { type: 'comment', name: 'Bo', message: 'Lovely', videoId: 'v', videoTitle: 'T' })).status === 201)
  const contact = await call('POST', '/messages', { type: 'contact', fullName: 'Ada Lovelace', email: 'ada@example.com', subject: 'Studio inquiry', message: 'I would like to discuss a commission.' })
  const contactMessage = models.Message.docs.find((doc) => doc.get('subject') === 'Studio inquiry')
  ok('contact message persists and sends an admin notification', contact.status === 201 && contactMessage?.get('status') === 'unread' && contactMessage?.get('deliveryStatus') === 'sent' && mailEvents.contacts.length === 1)
  ok('admin inbox requires authentication', (await call('GET', '/messages')).status === 401)
  const messageId = String(contactMessage?._id)
  const search = await call('GET', '/messages?search=Studio%20inquiry&status=unread', undefined, auth)
  ok('admin can search and filter messages', search.status === 200 && search.json.length === 1 && search.json[0].subject === 'Studio inquiry')
  ok('admin can retrieve a message without private attachment bytes', (await call('GET', '/messages/' + messageId, undefined, auth)).json?.email === 'ada@example.com')
  ok('admin can mark a message read', (await call('PATCH', '/messages/' + messageId, { status: 'read' }, auth)).json?.status === 'read')
  const reply = await call('POST', '/messages/' + messageId + '/reply', { message: 'Thank you for reaching out.' }, auth)
  ok('admin reply is delivered to the sender and stored', reply.status === 201 && reply.json?.status === 'replied' && mailEvents.replies[0]?.email === 'ada@example.com' && mailEvents.replies[0]?.reply === 'Thank you for reaching out.')
  ok('admin can archive a message', (await call('POST', '/messages/' + messageId + '/archive', undefined, auth)).json?.status === 'archived')

  const invalidAttachmentForm = new FormData()
  invalidAttachmentForm.set('type', 'contact')
  invalidAttachmentForm.set('fullName', 'Grace Hopper')
  invalidAttachmentForm.set('email', 'grace@example.com')
  invalidAttachmentForm.set('subject', 'Invalid attachment')
  invalidAttachmentForm.set('message', 'The file signature should be checked.')
  invalidAttachmentForm.set('attachment', new Blob(['not a pdf'], { type: 'application/pdf' }), 'fake.pdf')
  const invalidAttachment = await fetch(base + '/api/messages', { method: 'POST', body: invalidAttachmentForm })
  ok('contact upload rejects a forged PDF signature', invalidAttachment.status === 400)

  const form = new FormData()
  form.set('type', 'contact')
  form.set('fullName', 'Grace Hopper')
  form.set('email', 'grace@example.com')
  form.set('subject', 'Attached brief')
  form.set('message', 'Please see the attached document.')
  form.set('website', '')
  form.set('attachment', new Blob([Buffer.from('%PDF-1.7\nsecure test attachment')], { type: 'application/pdf' }), 'brief.pdf')
  const uploaded = await fetch(base + '/api/messages', { method: 'POST', body: form })
  const uploadedJson: any = await uploaded.json().catch(() => null)
  const attachmentMessage = models.Message.docs.find((doc) => doc.get('subject') === 'Attached brief')
  ok('contact attachment is accepted and stored', uploaded.status === 201 && !!uploadedJson?.ok && attachmentMessage?.get('attachments')?.[0]?.size > 0)
  const attachmentId = String(attachmentMessage?._id)
  const privateList = await call('GET', '/messages?search=Attached%20brief', undefined, auth)
  ok('inbox returns attachment metadata without file contents', privateList.json?.[0]?.attachments?.[0]?.filename === 'brief.pdf' && !privateList.json?.[0]?.attachments?.[0]?.data)
  ok('attachment download requires authentication', (await call('GET', '/messages/' + attachmentId + '/attachment')).status === 401)
  const downloaded = await fetch(base + '/api/messages/' + attachmentId + '/attachment', { headers: auth })
  const downloadedBytes = Buffer.from(await downloaded.arrayBuffer())
  ok('admin can download the private attachment', downloaded.status === 200 && downloadedBytes.subarray(0, 5).toString() === '%PDF-')
  ok('admin can soft-delete a message', (await call('DELETE', '/messages/' + messageId, undefined, auth)).status === 200 && (await call('GET', '/messages/' + messageId, undefined, auth)).status === 404)
  ok('orders list needs admin', (await call('GET', '/orders')).status === 401 && (await call('GET', '/orders', undefined, auth)).status === 200)

  const changed = await call('POST', '/auth/change-password', { currentPassword: 'correct-password', newPassword: 'new-secure-password' }, auth)
  ok('admin can change password', changed.status === 201 && changed.json?.ok === true)
  ok('password change revokes existing bearer token', (await call('GET', '/orders', undefined, auth)).status === 401)
  await app.close()
}
main().catch((e) => { console.error(e); process.exit(1) })
