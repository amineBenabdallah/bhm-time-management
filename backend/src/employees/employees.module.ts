import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { EmployeeFileParserService } from './employee-file-parser.service';
import { EmployeesController } from './employees.controller';
import { EmployeesService } from './employees.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [EmployeesController],
  providers: [EmployeesService, EmployeeFileParserService],
})
export class EmployeesModule {}
