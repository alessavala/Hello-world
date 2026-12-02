import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { randomUUID } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { unlink } from 'fs/promises';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Public, Roles } from '../common/auth';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateShowcaseVideoDto } from './showcase-videos.dto';

// Files land in a Docker volume (see docker-compose.yml) so they survive
// image rebuilds, and are served back out via NestExpressApplication's
// static assets handler (see main.ts) under the same /uploads/ prefix.
const UPLOAD_DIR = 'uploads/showcase';
const ALLOWED_MIME = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_SIZE_BYTES = 150 * 1024 * 1024;

if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });

@ApiTags('showcase-videos')
@Controller('showcase-videos')
export class ShowcaseVideosController {
  constructor(private prisma: PrismaService) {}

  @Public()
  @Get()
  list() {
    return this.prisma.showcaseVideo.findMany({ orderBy: { sortOrder: 'asc' } });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @ApiConsumes('multipart/form-data')
  @Post()
  @UseInterceptors(
    FileInterceptor('video', {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname)}`),
      }),
      fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME.includes(file.mimetype)) {
          cb(new BadRequestException('Formato no soportado - sube un video MP4, WebM o MOV'), false);
          return;
        }
        cb(null, true);
      },
      limits: { fileSize: MAX_SIZE_BYTES },
    }),
  )
  async upload(@UploadedFile() file: Express.Multer.File, @Body('title') title?: string) {
    if (!file) throw new BadRequestException('Falta el archivo de video');
    if (!title?.trim()) throw new BadRequestException('Falta el título');
    const last = await this.prisma.showcaseVideo.findFirst({ orderBy: { sortOrder: 'desc' } });
    return this.prisma.showcaseVideo.create({
      data: { title: title.trim(), fileUrl: `/uploads/showcase/${file.filename}`, sortOrder: (last?.sortOrder ?? -1) + 1 },
    });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateShowcaseVideoDto) {
    return this.prisma.showcaseVideo.update({ where: { id }, data: dto });
  }

  @ApiBearerAuth()
  @Roles(UserRole.ADMIN)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    const video = await this.prisma.showcaseVideo.delete({ where: { id } });
    // Best-effort file cleanup - a stray file left on disk is harmless; a
    // crash here, after the DB row is already gone, would not be.
    await unlink(`.${video.fileUrl}`).catch(() => {});
    return video;
  }
}
