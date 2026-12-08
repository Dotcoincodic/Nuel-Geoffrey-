import {
  BadRequestException, Body, Controller, Delete, Get, Injectable, NotFoundException, Param, Patch, Post, Put, Query, Res, UploadedFile, UseGuards, UseInterceptors, ValidationPipe,
} from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { FileInterceptor } from '@nestjs/platform-express'
import { Throttle } from '@nestjs/throttler'
import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength, MinLength, ValidateIf } from 'class-validator'
import { isValidObjectId, Model } from 'mongoose'
import { memoryStorage } from 'multer'
import type { Response } from 'express'
import { basename, extname } from 'path'
import { AdminGuard } from './auth'
import { DEFAULT_SETTINGS } from './defaults'
import { MailService } from './mail'
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiProperty, ApiTags } from '@nestjs/swagger'
import { ContentBodyPipe, MarkMessageDto, PortfolioGalleryBodyDto, PortfolioProjectBodyDto, ReplyMessageDto, SettingsBodyPipe, VideoReactionDto } from './content-dto'

const clean = (b: any) => {
  const { id, _id, createdAt, updatedAt, __v, ...rest } = b || {}
  return rest
}
const checkId = (id: string) => {
  if (!isValidObjectId(id)) throw new BadRequestException('Invalid id')
}
const isPicsumUrl = (value: unknown): value is string =>
  typeof value === 'string' && /^https?:\/\/(?:www\.)?picsum\.photos(?:\/|$)/i.test(value.trim())
const withoutPicsumImages = (record: any) => {
  const result = typeof record?.toJSON === 'function' ? record.toJSON() : { ...record }
  for (const field of ['image', 'cover', 'coverImage', 'poster', 'heroImage', 'aboutImage']) {
    if (isPicsumUrl(result[field])) result[field] = ''
  }
  if (Array.isArray(result.heroImages)) {
    const slides = result.heroImages.map((url: string, index: number) => ({ url, link: result.heroLinks?.[index] || '' })).filter(({ url }: { url: string }) => !isPicsumUrl(url))
    result.heroImages = slides.map(({ url }: { url: string }) => url)
    if (Array.isArray(result.heroLinks)) result.heroLinks = slides.map(({ link }: { link: string }) => link)
  }
  if (Array.isArray(result.profileImages)) result.profileImages = result.profileImages.filter((url: unknown) => !isPicsumUrl(url))
  if (Array.isArray(result.images)) result.images = result.images.filter((image: any) => !isPicsumUrl(image?.url))
  return result
}

// Builds list / create / update / delete endpoints for a collection.
// Anyone can read. Only a signed-in admin can write.
export function crud(path: string, modelName: string) {
  @Controller(path)
  @ApiTags(`${modelName} content`)
  class CrudController {
    constructor(@InjectModel(modelName) private model: Model<any>) {}
    @Get() @ApiOperation({ summary: `List public ${modelName.toLowerCase()} records` })
    async list() {
      const filter = modelName === 'Track' ? { published: { $ne: false } } : {}
      return (await this.model.find(filter).sort({ createdAt: 1 })).map(withoutPicsumImages)
    }
    @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ schema: { type: 'object', additionalProperties: true } })
    @Post() @ApiOperation({ summary: `Create a ${modelName.toLowerCase()} record (admin)` })
    create(@Body(new ContentBodyPipe(modelName, true)) b: any) { return this.model.create(clean(b)) }
    @UseGuards(AdminGuard) @Put(':id')
    @ApiBearerAuth() @ApiBody({ schema: { type: 'object', additionalProperties: true } })
    @ApiOperation({ summary: `Replace fields on a ${modelName.toLowerCase()} record (admin)` })
    async update(@Param('id') id: string, @Body(new ContentBodyPipe(modelName, false)) b: any) {
      checkId(id)
      const doc = await this.model.findByIdAndUpdate(id, { $set: clean(b) }, { new: true })
      if (!doc) throw new NotFoundException()
      return doc
    }
    @UseGuards(AdminGuard) @ApiBearerAuth() @Delete(':id') @ApiOperation({ summary: `Delete a ${modelName.toLowerCase()} record (admin)` })
    async remove(@Param('id') id: string) {
      checkId(id)
      await this.model.findByIdAndDelete(id)
      return { ok: true }
    }
  }
  return CrudController
}

@Controller('tracks')
@ApiTags('Track content')
export class AdminTracksController {
  constructor(@InjectModel('Track') private tracks: Model<any>) {}

  @UseGuards(AdminGuard) @ApiBearerAuth()
  @Get('admin/all')
  @ApiOperation({ summary: 'List all music tracks, including unpublished tracks (admin)' })
  async listAll() {
    return (await this.tracks.find().sort({ createdAt: 1 })).map(withoutPicsumImages)
  }
}

@Injectable()
export class SettingsService {
  constructor(@InjectModel('Setting') private model: Model<any>) {}
  async get() {
    const doc = await this.model.findOne({ key: 'site' })
    const { id, key, createdAt, updatedAt, ...rest } = doc ? doc.toJSON() : ({} as any)
    const settings = { ...DEFAULT_SETTINGS, ...rest, email: 'hello@nuelgeoffrey.com' }
    const abiaNomination = DEFAULT_SETTINGS.recognitions.find((item) => item.id === 'people-of-abia-creative-icon-2026')
    if (doc && Array.isArray(rest.recognitions) && abiaNomination && !rest.recognitions.some((item: any) => item.id === abiaNomination.id)) {
      settings.recognitions = [...rest.recognitions, abiaNomination]
      await this.model.updateOne({ key: 'site' }, { $set: { recognitions: settings.recognitions } })
    }
    if (settings.name === 'Artist Name') settings.name = DEFAULT_SETTINGS.name
    if (typeof settings.bio === 'string' && settings.bio.includes('Replace this with your own story')) settings.bio = DEFAULT_SETTINGS.bio
    return withoutPicsumImages(settings)
  }
  async save(body: any) {
    const { email, ...editable } = clean(body)
    await this.model.findOneAndUpdate({ key: 'site' }, { $set: { ...editable, key: 'site' } }, { upsert: true, new: true })
    return this.get()
  }
}

@Controller('portfolio')
@ApiTags('portfolio')
export class PortfolioController {
  constructor(
    @InjectModel('PortfolioProject') private projects: Model<any>,
    @InjectModel('PortfolioGallery') private galleries: Model<any>,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Read published portfolio projects and galleries' })
  async publicContent() {
    const [projects, galleries] = await Promise.all([
      this.projects.find({ status: 'published' }).sort({ displayOrder: 1, createdAt: -1 }),
      this.galleries.find({ status: 'published' }).sort({ displayOrder: 1, createdAt: -1 }),
    ])
    return { projects: projects.map(withoutPicsumImages), galleries: galleries.map(withoutPicsumImages) }
  }

  @UseGuards(AdminGuard) @ApiBearerAuth()
  @Get('admin')
  @ApiOperation({ summary: 'List all portfolio content, including drafts (admin)' })
  async adminContent() {
    const [projects, galleries] = await Promise.all([
      this.projects.find().sort({ displayOrder: 1, updatedAt: -1 }),
      this.galleries.find().sort({ displayOrder: 1, updatedAt: -1 }),
    ])
    return { projects: projects.map(withoutPicsumImages), galleries: galleries.map(withoutPicsumImages) }
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ type: PortfolioProjectBodyDto })
  @Post('admin/projects')
  @ApiOperation({ summary: 'Create a portfolio project (admin)' })
  async createProject(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) body: PortfolioProjectBodyDto) {
    return withoutPicsumImages(await this.projects.create(body))
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ type: PortfolioProjectBodyDto })
  @Put('admin/projects/:id')
  @ApiOperation({ summary: 'Update a portfolio project (admin)' })
  async updateProject(@Param('id') id: string, @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) body: PortfolioProjectBodyDto) {
    checkId(id)
    const doc = await this.projects.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true })
    if (!doc) throw new NotFoundException()
    return withoutPicsumImages(doc)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth()
  @Delete('admin/projects/:id')
  @ApiOperation({ summary: 'Delete a portfolio project (admin)' })
  async deleteProject(@Param('id') id: string) {
    checkId(id)
    const doc = await this.projects.findByIdAndDelete(id)
    if (!doc) throw new NotFoundException()
    return { ok: true }
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ type: PortfolioGalleryBodyDto })
  @Post('admin/galleries')
  @ApiOperation({ summary: 'Create a portfolio gallery (admin)' })
  async createGallery(@Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) body: PortfolioGalleryBodyDto) {
    return withoutPicsumImages(await this.galleries.create(body))
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ type: PortfolioGalleryBodyDto })
  @Put('admin/galleries/:id')
  @ApiOperation({ summary: 'Update a portfolio gallery (admin)' })
  async updateGallery(@Param('id') id: string, @Body(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true })) body: PortfolioGalleryBodyDto) {
    checkId(id)
    const doc = await this.galleries.findByIdAndUpdate(id, { $set: body }, { new: true, runValidators: true })
    if (!doc) throw new NotFoundException()
    return withoutPicsumImages(doc)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth()
  @Delete('admin/galleries/:id')
  @ApiOperation({ summary: 'Delete a portfolio gallery (admin)' })
  async deleteGallery(@Param('id') id: string) {
    checkId(id)
    const doc = await this.galleries.findByIdAndDelete(id)
    if (!doc) throw new NotFoundException()
    return { ok: true }
  }
}

@Controller()
@ApiTags('public content and settings')
export class PublicController {
  constructor(
    @InjectModel('Work') private works: Model<any>, @InjectModel('Track') private tracks: Model<any>,
    @InjectModel('Video') private videos: Model<any>, @InjectModel('Post') private posts: Model<any>,
    private settings: SettingsService,
  ) {}

  // Everything the public site needs, in one request.
  @Get('public')
  @ApiOperation({ summary: 'Load all public content and site settings' })
  async all() {
    const [works, tracks, videos, posts, settings] = await Promise.all([
      this.works.find().sort({ createdAt: 1 }), this.tracks.find({ published: { $ne: false } }).sort({ createdAt: 1 }),
      this.videos.find().sort({ createdAt: 1 }), this.posts.find().sort({ createdAt: 1 }), this.settings.get(),
    ])
    return {
      works: works.map(withoutPicsumImages), tracks: tracks.map(withoutPicsumImages),
      videos: videos.map(withoutPicsumImages), posts: posts.map(withoutPicsumImages), settings,
    }
  }

  @Get('settings') @ApiOperation({ summary: 'Read public site settings' }) getSettings() { return this.settings.get() }
  @UseGuards(AdminGuard) @ApiBearerAuth() @ApiBody({ schema: { type: 'object', additionalProperties: true } })
  @Put('settings') @ApiOperation({ summary: 'Update site settings (admin)' }) saveSettings(@Body(new SettingsBodyPipe()) b: any) { return this.settings.save(b) }
}

@Controller('videos')
@ApiTags('video reactions')
export class VideoReactionsController {
  constructor(@InjectModel('Video') private videos: Model<any>) {}

  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @Post(':id/react')
  @ApiOperation({ summary: 'Increment or decrement a video like/love reaction' })
  async react(@Param('id') id: string, @Body() b: VideoReactionDto) {
    checkId(id)
    if (!['likes', 'loves'].includes(b?.kind) || ![1, -1].includes(b?.delta)) throw new BadRequestException()
    const v = await this.videos.findByIdAndUpdate(id, { $inc: { [b.kind]: b.delta } }, { new: true })
    if (!v) throw new NotFoundException()
    if (v.get(b.kind) < 0) await this.videos.updateOne({ _id: id }, { $set: { [b.kind]: 0 } })
    return { ok: true }
  }
}

export class CreateMessageDto {
  @ApiProperty({ required: false, enum: ['contact', 'comment'], default: 'contact' })
  @IsOptional() @IsIn(['contact', 'comment']) type?: 'contact' | 'comment'
  @ApiProperty({ required: false, maxLength: 100 })
  @ValidateIf((o) => o.type !== 'comment') @IsString() @MinLength(1) @MaxLength(100) @Matches(/^[^\r\n]+$/) fullName?: string
  @ApiProperty({ required: false, maxLength: 100 })
  @ValidateIf((o) => o.type === 'comment') @IsString() @MinLength(1) @MaxLength(100) @Matches(/^[^\r\n]+$/) name?: string
  @ApiProperty({ required: false })
  @ValidateIf((o) => o.type !== 'comment') @IsEmail() @MaxLength(254) email?: string
  @ApiProperty({ required: false, maxLength: 200 })
  @ValidateIf((o) => o.type !== 'comment') @IsString() @MinLength(1) @MaxLength(200) @Matches(/^[^\r\n]+$/) subject?: string
  @ApiProperty({ maxLength: 5000 })
  @IsString() @MinLength(1) @MaxLength(5000) @Matches(/\S/, { message: 'Message cannot be blank' }) message: string
  @ApiProperty({ required: false, maxLength: 60 })
  @IsOptional() @IsString() @MaxLength(60) videoId?: string
  @ApiProperty({ required: false, maxLength: 200 })
  @IsOptional() @IsString() @MaxLength(200) videoTitle?: string
  @ApiProperty({ required: false, maxLength: 120 })
  @IsOptional() @IsString() @MaxLength(120) website?: string
}

const ATTACHMENTS: Record<string, { ext: string; valid: (data: Buffer) => boolean }> = {
  'application/pdf': { ext: '.pdf', valid: (data) => data.subarray(0, 5).toString() === '%PDF-' },
  'image/jpeg': { ext: '.jpg', valid: (data) => data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff },
  'image/png': { ext: '.png', valid: (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  'image/webp': { ext: '.webp', valid: (data) => data.subarray(0, 4).toString() === 'RIFF' && data.subarray(8, 12).toString() === 'WEBP' },
}
const attachmentOptions = {
  storage: memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req: any, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) =>
    ATTACHMENTS[file.mimetype] ? cb(null, true) : cb(new BadRequestException('Attach a PDF, JPEG, PNG, or WebP file.'), false),
}
const normalizeText = (value: string) => value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim()
const safeMessage = (doc: any) => {
  const value = doc?.toObject ? doc.toObject() : doc?.toJSON ? doc.toJSON() : { ...doc }
  if (!value) return value
  const { __v, ...record } = value
  if (record._id && !record.id) record.id = String(record._id)
  delete record._id
  record.status ||= record.read ? 'read' : 'unread'
  record.attachments = (record.attachments || []).map(({ data, ...metadata }: any) => metadata)
  return record
}

@Controller('messages')
@ApiTags('messages')
export class MessagesController {
  constructor(@InjectModel('Message') private model: Model<any>, private mail: MailService) {}

  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post()
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiOperation({ summary: 'Submit a contact message or video comment' })
  @UseInterceptors(FileInterceptor('attachment', attachmentOptions))
  async create(@Body() dto: CreateMessageDto, @UploadedFile() file?: Express.Multer.File) {
    if (dto.website?.trim()) return { ok: true }
    const type = dto.type || 'contact'
    const fullName = normalizeText(dto.fullName || dto.name || '')
    const message = normalizeText(dto.message)
    if (type === 'contact' && (!fullName || !dto.subject?.trim() || !dto.email?.trim() || !message)) {
      throw new BadRequestException('Full name, email, subject, and message are required.')
    }
    if (file && type === 'comment') throw new BadRequestException('Attachments are available on contact messages only.')
    if (file && !ATTACHMENTS[file.mimetype]?.valid(file.buffer)) {
      throw new BadRequestException('The attachment content does not match its declared file type.')
    }
    const subject = type === 'contact'
      ? normalizeText(dto.subject || '')
      : `Comment on ${normalizeText(dto.videoTitle || 'a video')}`
    const attachment = file ? {
      filename: `${basename(file.originalname || 'attachment', extname(file.originalname || '')).replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 80) || 'attachment'}${ATTACHMENTS[file.mimetype].ext}`,
      mimetype: file.mimetype,
      size: file.size,
      data: file.buffer,
    } : undefined
    const m = await this.model.create({
      type,
      fullName: type === 'contact' ? fullName : undefined,
      name: type === 'contact' ? fullName : normalizeText(dto.name || ''),
      email: dto.email?.trim().toLowerCase(),
      subject,
      message,
      videoId: dto.videoId,
      videoTitle: dto.videoTitle,
      attachments: attachment ? [attachment] : [],
      status: 'unread',
      read: false,
      isDeleted: false,
      ...(type === 'contact' ? { deliveryStatus: 'pending' } : {}),
    })
    if (type === 'comment') {
      this.mail.newMessage(m.toJSON())
      return { ok: true }
    }

    try {
      await this.mail.sendContactMessage(m.toObject ? m.toObject() : m.toJSON())
      await this.model.findByIdAndUpdate(m._id || m.id, { $set: { deliveryStatus: 'sent' } }, { new: true })
      return { ok: true }
    } catch (error) {
      await this.model.findByIdAndUpdate(m._id || m.id, { $set: { deliveryStatus: 'failed' } }, { new: true })
      throw error
    }
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Get() @ApiOperation({ summary: 'Search and filter messages (admin)' })
  async list(
    @Query('search') search = '',
    @Query('status') status = '',
    @Query('from') from = '',
    @Query('to') to = '',
  ) {
    const filter: any = { isDeleted: { $ne: true } }
    const clauses: any[] = []
    const cleanSearch = String(search).trim().slice(0, 120)
    if (cleanSearch) {
      const escaped = cleanSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      clauses.push({ $or: [
        { fullName: { $regex: escaped, $options: 'i' } },
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
        { subject: { $regex: escaped, $options: 'i' } },
      ] })
    }
    if (status && status !== 'all') {
      if (!['unread', 'read', 'replied', 'archived'].includes(status)) throw new BadRequestException('Invalid message status filter.')
      if (status === 'unread') clauses.push({ $or: [{ status: 'unread' }, { status: { $exists: false }, read: { $ne: true } }] })
      else if (status === 'read') clauses.push({ $or: [{ status: 'read' }, { status: { $exists: false }, read: true }] })
      else clauses.push({ status })
    }
    const dateRange: any = {}
    if (from) {
      const date = new Date(from)
      if (!Number.isFinite(date.getTime())) throw new BadRequestException('Invalid start date.')
      dateRange.$gte = date
    }
    if (to) {
      const date = new Date(to)
      if (!Number.isFinite(date.getTime())) throw new BadRequestException('Invalid end date.')
      date.setUTCHours(23, 59, 59, 999)
      dateRange.$lte = date
    }
    if (Object.keys(dateRange).length) filter.createdAt = dateRange
    if (clauses.length === 1) Object.assign(filter, clauses[0])
    if (clauses.length > 1) filter.$and = clauses
    const query: any = this.model.find(filter)
    const records = await (typeof query.sort === 'function' ? query.sort({ createdAt: -1 }) : query)
    return records.map(safeMessage)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Get(':id') @ApiOperation({ summary: 'Get one message (admin)' })
  async getOne(@Param('id') id: string) {
    checkId(id)
    const message = await this.model.findOne({ _id: id, isDeleted: { $ne: true } })
    if (!message) throw new NotFoundException()
    return safeMessage(message)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Get(':id/attachment') @ApiOperation({ summary: 'Download a message attachment (admin)' })
  async downloadAttachment(@Param('id') id: string, @Res() res: Response) {
    checkId(id)
    const message = await this.model.findOne({ _id: id, isDeleted: { $ne: true } })
    if (!message) throw new NotFoundException()
    const record = message.toObject ? message.toObject() : message
    const file = record.attachments?.[0]
    if (!file?.data) throw new NotFoundException('Attachment not found.')
    const filename = String(file.filename || 'attachment').replace(/["\\\r\n]/g, '_')
    res.setHeader('Content-Type', ATTACHMENTS[file.mimetype] ? file.mimetype : 'application/octet-stream')
    res.setHeader('Content-Length', String(file.size || file.data.length || 0))
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`)
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'private, no-store')
    res.send(file.data)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Patch(':id') @ApiOperation({ summary: 'Update message status (admin)' })
  async mark(@Param('id') id: string, @Body() b: MarkMessageDto) {
    checkId(id)
    const status = b?.status || (typeof b?.read === 'boolean' ? (b.read ? 'read' : 'unread') : '')
    if (!status) throw new BadRequestException('A message status is required.')
    const updated = await this.model.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      { $set: { status, read: ['read', 'replied', 'archived'].includes(status), ...(status === 'archived' ? { archivedAt: new Date() } : {}) } },
      { new: true },
    )
    if (!updated) throw new NotFoundException()
    return safeMessage(updated)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Post(':id/archive') @ApiOperation({ summary: 'Archive a message (admin)' })
  async archive(@Param('id') id: string) {
    return this.mark(id, { status: 'archived' })
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Post(':id/reply') @ApiOperation({ summary: 'Reply to a message (admin)' })
  async reply(@Param('id') id: string, @Body() dto: ReplyMessageDto) {
    checkId(id)
    const message = await this.model.findOne({ _id: id, isDeleted: { $ne: true } })
    if (!message) throw new NotFoundException()
    const record = message.toObject ? message.toObject() : message
    if (!record.email) throw new BadRequestException('This sender did not provide an email address.')
    const reply = normalizeText(dto.message)
    if (!reply) throw new BadRequestException('Reply message cannot be blank.')
    await this.mail.sendReply(record, reply)
    const now = new Date()
    const updated = await this.model.findByIdAndUpdate(id, {
      $set: { status: 'replied', read: true, repliedAt: now },
      $push: { replies: { message: reply, createdAt: now } },
    }, { new: true })
    return safeMessage(updated)
  }

  @UseGuards(AdminGuard) @ApiBearerAuth() @Delete(':id') @ApiOperation({ summary: 'Soft-delete a message (admin)' })
  async remove(@Param('id') id: string) {
    checkId(id)
    const updated = await this.model.findByIdAndUpdate(id, { $set: { isDeleted: true, deletedAt: new Date() } }, { new: true })
    if (!updated) throw new NotFoundException()
    return { ok: true }
  }
}
