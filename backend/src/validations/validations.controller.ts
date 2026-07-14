import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreateFromOcrDto } from './dto/create-from-ocr.dto';
import { UpdateValidationEntryDto } from './dto/update-validation-entry.dto';
import { ValidatePeriodDto } from './dto/validate-period.dto';
import { ValidationsService } from './validations.service';

@UseGuards(AuthGuard)
@Controller('validations')
export class ValidationsController {
  constructor(private readonly validationsService: ValidationsService) {}

  @Get()
  listEntries(@Query('period') period?: string) {
    return this.validationsService.listEntries(period);
  }

  @Post('from-ocr')
  createFromOcr(
    @Body() dto: CreateFromOcrDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.validationsService.createFromOcr(dto, user);
  }

  @Patch(':id')
  updateEntry(
    @Param('id') id: string,
    @Body() dto: UpdateValidationEntryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.validationsService.updateEntry(id, dto, user);
  }

  @Post(':id/validate')
  validateEntry(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.validationsService.validateEntry(id, user);
  }

  @Post('validate-period')
  validatePeriod(
    @Body() dto: ValidatePeriodDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.validationsService.validatePeriod(dto, user);
  }
}
