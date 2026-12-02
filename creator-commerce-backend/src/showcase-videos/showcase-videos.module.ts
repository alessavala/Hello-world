import { Module } from '@nestjs/common';
import { ShowcaseVideosController } from './showcase-videos.controller';

@Module({ controllers: [ShowcaseVideosController] })
export class ShowcaseVideosModule {}
