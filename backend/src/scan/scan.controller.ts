import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateScanSessionDto } from './dto/create-scan-session.dto';
import { ScanService } from './scan.service';

@Controller('scan-sessions')
export class ScanController {
  constructor(private readonly scanService: ScanService) {}

  @UseGuards(AuthGuard)
  @Post()
  createSession(
    @Body() dto: CreateScanSessionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.scanService.createSession(dto, user);
  }

  @Get(':token')
  getSession(@Param('token') token: string) {
    return this.scanService.getSessionByToken(token);
  }

  @Post(':token/photos')
  @UseInterceptors(FilesInterceptor('photos', 30, { limits: { fileSize: 15 * 1024 * 1024 } }))
  uploadPhotos(
    @Param('token') token: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.scanService.uploadPhotos(token, files);
  }
}
