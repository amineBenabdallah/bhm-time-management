import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthenticatedUser } from '../auth/auth.types';
import { ImportEmployeesDto } from './dto/import-employees.dto';
import { EmployeesService } from './employees.service';

@UseGuards(AuthGuard)
@Controller('employees')
export class EmployeesController {
  constructor(private readonly employeesService: EmployeesService) {}

  @Get()
  listEmployees() {
    return this.employeesService.listEmployees();
  }

  @Post('imports')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  previewImport(
    @Body() dto: ImportEmployeesDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.employeesService.previewImport(dto, file, user);
  }

  @Get('imports/:id')
  getImport(@Param('id') id: string) {
    return this.employeesService.getImport(id);
  }

  @Post('imports/:id/confirm')
  confirmImport(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.employeesService.confirmImport(id, user);
  }
}
