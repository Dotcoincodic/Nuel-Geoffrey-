import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform, ValidationPipe } from '@nestjs/common'
import {
  ArrayMaxSize, IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength, ValidateIf, ValidateNested,
} from 'class-validator'
import { Type } from 'class-transformer'

export class WorkBodyDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string
  @IsOptional() @IsString() @MaxLength(200) medium?: string
  @IsOptional() @IsString() @MaxLength(100) size?: string
  @IsOptional() @IsInt() @Min(0) @Max(2100) year?: number
  @IsOptional() @IsInt() @Min(0) price?: number
  @IsOptional() @IsInt() @Min(0) printPrice?: number
  @IsOptional() @IsIn(['available', 'reserved', 'sold']) status?: string
  @IsOptional() @IsIn(['sale', 'archive']) collection?: string
  @IsOptional() @IsString() @MaxLength(2048) image?: string
}

export class TrackBodyDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string
  @IsOptional() @IsString() @MaxLength(200) artist?: string
  @IsOptional() @IsString() @MaxLength(200) meta?: string
  @IsOptional() @IsString() @MaxLength(3000) description?: string
  @IsOptional() @IsString() @MaxLength(40) length?: string
  @IsOptional() @IsString() @MaxLength(2048) src?: string
  @IsOptional() @IsString() @MaxLength(2048) cover?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) spotify?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) appleMusic?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) youtubeMusic?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) youtube?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) audiomack?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) soundcloud?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) deezer?: string
  @IsOptional() @IsBoolean() published?: boolean
}

export class VideoBodyDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string
  @IsOptional() @IsString() @MaxLength(40) date?: string
  @IsOptional() @IsString() @MaxLength(2048) src?: string
  @IsOptional() @IsString() @MaxLength(2048) poster?: string
  @IsOptional() @IsString() @MaxLength(3000) description?: string
  @IsOptional() @IsString() @MaxLength(5000) story?: string
  @IsOptional() @IsIn(['murals', 'sculptures', 'installations', 'branding', 'collaborations', 'canvas-of-courage']) portfolioCategory?: string
  @IsOptional() @IsInt() @Min(0) likes?: number
  @IsOptional() @IsInt() @Min(0) loves?: number
}

export class PostBodyDto {
  @IsOptional() @IsString() @MaxLength(200) title?: string
  @IsOptional() @IsString() @MaxLength(500) caption?: string
  @IsOptional() @IsString() @MaxLength(40) date?: string
  @IsOptional() @IsString() @MaxLength(2048) cover?: string
  @IsOptional() @IsString() @MaxLength(20000) body?: string
  @IsOptional() @IsString() @MaxLength(40) updatedAt?: string
}

export class PortfolioImageDto {
  @IsString() @MaxLength(2048) @Matches(/^(https?:\/\/[^\s]+|\/uploads\/[A-Za-z0-9._-]+)$/i) url: string
  @IsOptional() @IsString() @MaxLength(200) title?: string
  @IsOptional() @IsString() @MaxLength(500) description?: string
  @IsOptional() @IsString() @MaxLength(300) alt?: string
  @IsOptional() @IsString() @MaxLength(500) caption?: string
  @IsOptional() @IsInt() @Min(0) order?: number
}

export class PortfolioProjectBodyDto {
  @IsString() @MinLength(1) @MaxLength(200) @Matches(/\S/) title: string
  @IsIn(['murals', 'sculptures', 'installations', 'branding', 'collaborations', 'canvas-of-courage']) category: string
  @IsOptional() @IsString() @MaxLength(4000) description?: string
  @IsOptional() @IsString() @MaxLength(200) client?: string
  @IsOptional() @IsString() @MaxLength(200) location?: string
  @IsOptional() @IsString() @MaxLength(40) completedAt?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsString() @MaxLength(2048) @Matches(/^(https?:\/\/[^\s]+|\/uploads\/[A-Za-z0-9._-]+)$/i) coverImage?: string
  @IsOptional() @IsArray() @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => PortfolioImageDto) images?: PortfolioImageDto[]
  @IsIn(['draft', 'published', 'unpublished']) status: string
  @IsOptional() @IsBoolean() featured?: boolean
  @IsOptional() @IsInt() @Min(0) @Max(9999) displayOrder?: number
}

export class PortfolioGalleryBodyDto {
  @IsString() @MinLength(1) @MaxLength(200) @Matches(/\S/) title: string
  @IsIn(['murals', 'sculptures', 'installations', 'branding', 'collaborations', 'canvas-of-courage', 'artist-profile', 'recognition']) category: string
  @IsOptional() @IsString() @MaxLength(3000) description?: string
  @IsOptional() @IsString() @MaxLength(32) projectId?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsString() @MaxLength(2048) @Matches(/^(https?:\/\/[^\s]+|\/uploads\/[A-Za-z0-9._-]+)$/i) coverImage?: string
  @IsOptional() @IsArray() @ArrayMaxSize(60) @ValidateNested({ each: true }) @Type(() => PortfolioImageDto) images?: PortfolioImageDto[]
  @IsIn(['draft', 'published', 'unpublished']) status: string
  @IsOptional() @IsInt() @Min(0) @Max(9999) displayOrder?: number
}

export class RecognitionBodyDto {
  @IsString() @MaxLength(100) id: string
  @IsIn(['recognition', 'record-attempt']) kind: string
  @IsString() @MinLength(1) @MaxLength(200) title: string
  @IsString() @MaxLength(200) organisation: string
  @IsOptional() @IsString() @MaxLength(40) year?: string
  @IsString() @MaxLength(1000) description: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsString() @MaxLength(2048) @Matches(/^https?:\/\/[^\s]+$/i) referenceUrl?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsString() @MaxLength(2048) @Matches(/^(https?:\/\/[^\s]+|\/uploads\/[A-Za-z0-9._-]+)$/i) image?: string
  @IsBoolean() published: boolean
}

export class SettingsBodyDto {
  @IsOptional() @IsString() @MaxLength(200) name?: string
  @IsOptional() @IsString() @MaxLength(300) headline?: string
  @IsOptional() @IsString() @MaxLength(200) professionalTitlesText?: string
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @MaxLength(100, { each: true }) professionalTitles?: string[]
  @IsOptional() @IsString() @MaxLength(200) location?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsEmail() email?: string
  @IsOptional() @IsString() @MaxLength(10000) bio?: string
  @IsOptional() @IsString() @MaxLength(3000) artisticPhilosophy?: string
  @IsOptional() @IsString() @MaxLength(3000) creativeVision?: string
  @IsOptional() @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => RecognitionBodyDto) recognitions?: RecognitionBodyDto[]
  @IsOptional() @IsString() @MaxLength(2048) heroImage?: string
  @IsOptional() @IsArray() @ArrayMaxSize(9) @IsString({ each: true }) heroImages?: string[]
  @IsOptional() @IsArray() @ArrayMaxSize(9) @IsString({ each: true }) @MaxLength(2048, { each: true }) @Matches(/^(?:|https?:\/\/[^\s]+|#(?:\/[A-Za-z0-9/_-]+|[A-Za-z0-9_-]+))$/i, { each: true }) heroLinks?: string[]
  @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @Matches(/^(https?:\/\/[^\s]+|\/uploads\/[A-Za-z0-9._-]+)$/i, { each: true }) profileImages?: string[]
  @IsOptional() @IsString() @MaxLength(4000) canvasOfCourageDescription?: string
  @IsOptional() @IsString() @MaxLength(200) contactHeadline?: string
  @IsOptional() @IsString() @MaxLength(500) contactSupport?: string
  @IsOptional() @IsString() @MaxLength(2048) aboutImage?: string
  @IsOptional() @IsInt() @Min(0) shippingFee?: number
  @IsOptional() @IsString() @MaxLength(2048) instagram?: string
  @IsOptional() @IsString() @MaxLength(2048) facebook?: string
  @IsOptional() @IsString() @MaxLength(2048) whatsapp?: string
  @IsOptional() @IsString() @MaxLength(2048) twitter?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) spotify?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) appleMusic?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) youtube?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) youtubeMusic?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) audiomack?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) soundcloud?: string
  @IsOptional() @ValidateIf((_object, value) => value !== '') @IsUrl({ require_protocol: true }) @MaxLength(2048) deezer?: string
}

export class VideoReactionDto {
  @IsIn(['likes', 'loves']) kind: string
  @IsInt() @IsIn([1, -1]) delta: number
}

export class MarkMessageDto {
  @IsOptional() @IsIn(['unread', 'read', 'replied', 'archived']) status?: 'unread' | 'read' | 'replied' | 'archived'
  @IsOptional() @IsBoolean() read?: boolean
}

export class ReplyMessageDto {
  @IsString() @MinLength(1) @MaxLength(5000) @Matches(/\S/, { message: 'Reply message cannot be blank' })
  message: string
}

const contentTypes: Record<string, new () => object> = {
  Work: WorkBodyDto,
  Track: TrackBodyDto,
  Video: VideoBodyDto,
  Post: PostBodyDto,
}

@Injectable()
export class ContentBodyPipe implements PipeTransform {
  private readonly validation = new ValidationPipe({ transform: true, whitelist: false, forbidUnknownValues: true })

  constructor(private readonly modelName: string, private readonly creating: boolean) {}

  async transform(value: unknown, metadata: ArgumentMetadata) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadRequestException('Expected a JSON object')
    const record = value as Record<string, unknown>
    if (!Object.keys(record).length) throw new BadRequestException('The request body cannot be empty')
    if (Object.keys(record).some((key) => key.startsWith('$') || key.includes('.'))) {
      throw new BadRequestException('Field names cannot contain MongoDB operators or dots')
    }
    if (this.creating) {
      const required = this.modelName === 'Video' || this.modelName === 'Post' ? ['title', 'date'] : ['title']
      if (required.some((key) => typeof record[key] !== 'string' || !(record[key] as string).trim())) {
        throw new BadRequestException(`Required fields: ${required.join(', ')}`)
      }
    }
    return this.validation.transform(value, { ...metadata, metatype: contentTypes[this.modelName], type: 'body' })
  }
}

@Injectable()
export class SettingsBodyPipe implements PipeTransform {
  private readonly validation = new ValidationPipe({ transform: true, whitelist: false, forbidUnknownValues: true })

  async transform(value: unknown, metadata: ArgumentMetadata) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new BadRequestException('Expected a JSON object')
    if (Object.keys(value as object).some((key) => key.startsWith('$') || key.includes('.'))) {
      throw new BadRequestException('Field names cannot contain MongoDB operators or dots')
    }
    return this.validation.transform(value, { ...metadata, metatype: SettingsBodyDto, type: 'body' })
  }
}
