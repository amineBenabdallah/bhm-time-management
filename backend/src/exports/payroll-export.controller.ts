import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CreatePayrollExportDto } from './dto/create-payroll-export.dto';
import { PayrollExportService } from './payroll-export.service';

@UseGuards(AuthGuard)
@Controller('payroll-exports')
export class PayrollExportController {
  constructor(private readonly payrollExportService: PayrollExportService) {}

  @Get()
  listExports(@Query('period') period?: string) {
    return this.payrollExportService.listExports(period);
  }

  @Post()
  createExport(
    @Body() dto: CreatePayrollExportDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.payrollExportService.createExport(dto, user);
  }
}
