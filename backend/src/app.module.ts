import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuditModule } from './audit/audit.module';
import { AuthModule } from './auth/auth.module';
import { CalculationsModule } from './calculations/calculations.module';
import { DocumentsModule } from './documents/documents.module';
import { EmployeesModule } from './employees/employees.module';
import { OcrModule } from './ocr/ocr.module';
import { PayrollExportModule } from './exports/payroll-export.module';
import { ScanModule } from './scan/scan.module';
import { TimeClockModule } from './time-clock/time-clock.module';
import { ValidationsModule } from './validations/validations.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['backend/.env', '.env'],
    }),
    AuditModule,
    AuthModule,
    CalculationsModule,
    DocumentsModule,
    EmployeesModule,
    OcrModule,
    PayrollExportModule,
    ScanModule,
    TimeClockModule,
    ValidationsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
