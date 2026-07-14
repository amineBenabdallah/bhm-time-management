import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { AuditService } from './audit.service';

@UseGuards(AuthGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  listLogs(
    @Query('period') period?: string,
    @Query('action') action?: string,
    @Query('entityType') entityType?: string,
    @Query('limit') limit?: string,
  ) {
    return this.auditService.listLogs({
      period,
      action,
      entityType,
      limit: limit ? Number(limit) : undefined,
    });
  }
}
