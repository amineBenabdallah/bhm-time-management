import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { ImportTimeClockDto } from './dto/import-time-clock.dto';
import { TimeClockService } from './time-clock.service';

@UseGuards(AuthGuard)
@Controller('time-clock-imports')
export class TimeClockController {
  constructor(private readonly timeClockService: TimeClockService) {}

  @Get()
  listImports(@Query('period') period?: string) {
    return this.timeClockService.listImports(period);
  }

  @Get(':id')
  getImport(@Param('id') id: string) {
    return this.timeClockService.getImport(id);
  }

  @Post('preview')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  previewReport(
    @Body() dto: ImportTimeClockDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.timeClockService.previewReport(dto, file, user);
  }

  @Post(':id/confirm')
  confirmImport(@Param('id') id: string) {
    return this.timeClockService.confirmImport(id);
  }

  @Post()
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  importReport(
    @Body() dto: ImportTimeClockDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.timeClockService.importReport(dto, file, user);
  }
}
