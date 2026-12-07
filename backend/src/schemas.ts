import { Schema } from 'mongoose'

// Content collections are loosely typed on purpose, so you can add fields to works, videos, etc.
// from the admin without changing the backend. Tighten these schemas later if you want strict data.
const toJSON = {
  versionKey: false,
  transform: (_doc: any, ret: any) => {
    ret.id = String(ret._id)
    delete ret._id
    return ret
  },
}
const loose = () => new Schema({}, { strict: false, timestamps: true, toJSON })

const messageAttachment = new Schema({
  filename: { type: String, required: true },
  mimetype: { type: String, required: true },
  size: { type: Number, required: true },
  data: { type: Buffer, required: true },
}, { _id: false })

const messageSchema = new Schema({
  type: { type: String, enum: ['contact', 'comment'], default: 'contact', index: true },
  fullName: String,
  name: String,
  email: String,
  subject: String,
  message: String,
  videoId: String,
  videoTitle: String,
  status: { type: String, enum: ['unread', 'read', 'replied', 'archived'], default: 'unread', index: true },
  read: { type: Boolean, default: false, index: true },
  isDeleted: { type: Boolean, default: false, index: true },
  deliveryStatus: { type: String, enum: ['pending', 'sent', 'failed'] },
  repliedAt: Date,
  archivedAt: Date,
  attachments: { type: [messageAttachment], default: [] },
  replies: [{ message: String, createdAt: Date }],
}, { strict: false, timestamps: true, toJSON })
messageSchema.index({ isDeleted: 1, createdAt: -1 })
messageSchema.index({ status: 1, createdAt: -1 })

const portfolioImageSchema = new Schema({
  url: { type: String, required: true },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  alt: { type: String, default: '' },
  caption: { type: String, default: '' },
  order: { type: Number, default: 0 },
}, { _id: false })

const portfolioProjectSchema = new Schema({
  title: { type: String, required: true, maxlength: 200 },
  category: { type: String, required: true, index: true },
  description: { type: String, default: '', maxlength: 4000 },
  client: { type: String, default: '', maxlength: 200 },
  location: { type: String, default: '', maxlength: 200 },
  completedAt: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  images: { type: [portfolioImageSchema], default: [] },
  status: { type: String, enum: ['draft', 'published', 'unpublished'], default: 'draft', index: true },
  featured: { type: Boolean, default: false, index: true },
  displayOrder: { type: Number, default: 0 },
}, { timestamps: true, toJSON })
portfolioProjectSchema.index({ status: 1, category: 1, displayOrder: 1 })

const portfolioGallerySchema = new Schema({
  title: { type: String, required: true, maxlength: 200 },
  category: { type: String, required: true, index: true },
  description: { type: String, default: '', maxlength: 3000 },
  projectId: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  images: { type: [portfolioImageSchema], default: [] },
  status: { type: String, enum: ['draft', 'published', 'unpublished'], default: 'draft', index: true },
  displayOrder: { type: Number, default: 0 },
}, { timestamps: true, toJSON })
portfolioGallerySchema.index({ status: 1, category: 1, displayOrder: 1 })

export const SCHEMAS = [
  { name: 'Work', schema: loose() },
  { name: 'Track', schema: loose() },
  { name: 'Video', schema: loose() },
  { name: 'Post', schema: loose() },
  { name: 'Setting', schema: loose() },
  { name: 'Message', schema: messageSchema },
  { name: 'PortfolioProject', schema: portfolioProjectSchema },
  { name: 'PortfolioGallery', schema: portfolioGallerySchema },
  { name: 'Order', schema: new Schema({ ref: { type: String, unique: true, index: true } }, { strict: false, timestamps: true, toJSON }) },
  { name: 'User', schema: new Schema({ email: { type: String, unique: true, lowercase: true }, passwordHash: String, tokenVersion: { type: Number, default: 0 }, role: { type: String, default: 'admin' } }, { timestamps: true, toJSON }) },
]
