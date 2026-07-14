import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CalculationsService } from './calculations.service';
import { CreateRubriqueDto } from './dto/create-rubrique.dto';
import { RunCalculationDto } from './dto/run-calculation.dto';
import { UpsertHolidayDto } from './dto/upsert-holiday.dto';

@UseGuards(AuthGuard)
@Controller('calculations')
export class CalculationsController {
  constructor(private readonly calculationsService: CalculationsService) {}

  @Get('rubriques')
  listRubriques() {
    return this.calculationsService.listRubriques();
  }

  @Post('rubriques')
  createRubrique(
    @Body() dto: CreateRubriqueDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.calculationsService.createRubrique(dto, user);
  }

  @Get('holidays')
  listHolidays(@Query('year') year?: string) {
    return this.calculationsService.listHolidays(year);
  }

  @Post('holidays')
  upsertHoliday(
    @Body() dto: UpsertHolidayDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.calculationsService.upsertHoliday(dto, user);
  }

  @Get('runs')
  listRuns(@Query('period') period?: string) {
    return this.calculationsService.listRuns(period);
  }

  @Get('runs/:id')
  getRun(@Param('id') id: string) {
    return this.calculationsService.getRun(id);
  }

  @Post('run')
  runCalculation(
    @Body() dto: RunCalculationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.calculationsService.runCalculation(dto, user);
  }
}
