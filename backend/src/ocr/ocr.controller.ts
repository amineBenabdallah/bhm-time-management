import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateOcrJobDto } from './dto/create-ocr-job.dto';
import { OcrService } from './ocr.service';

@UseGuards(AuthGuard)
@Controller('ocr-jobs')
export class OcrController {
  constructor(private readonly ocrService: OcrService) {}

  @Get()
  listJobs(
    @Query('documentFileId') documentFileId?: string,
    @Query('period') period?: string,
  ) {
    return this.ocrService.listJobs({ documentFileId, period });
  }

  @Get(':id')
  getJob(@Param('id') id: string) {
    return this.ocrService.getJob(id);
  }

  @Post()
  createJob(
    @Body() dto: CreateOcrJobDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ocrService.createJob(dto, user);
  }
}
