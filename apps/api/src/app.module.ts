import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';
import { AuditModule } from './infrastructure/audit/audit.module';
import { PrismaModule } from './infrastructure/prisma/prisma.module';
import { AccountModule } from './presentation/account/account.module';
import { AuthModule } from './presentation/auth/auth.module';
import { BusinessModule } from './presentation/business/business.module';
import { CategoryModule } from './presentation/category/category.module';
import { DashboardModule } from './presentation/dashboard/dashboard.module';
import { ExpenseModule } from './presentation/expense/expense.module';
import { IncomeModule } from './presentation/income/income.module';
import { LoanModule } from './presentation/loan/loan.module';
import { DebtModule } from './presentation/debt/debt.module';
import { ReportModule } from './presentation/report/report.module';
import { ServiceModule } from './presentation/service/service.module';
import { SettingsModule } from './presentation/settings/settings.module';
import { StoreModule } from './presentation/store/store.module';
import { SubscriptionModule } from './presentation/subscription/subscription.module';
import { RecurringIncomeModule } from './presentation/recurring-income/recurring-income.module';
import { HealthController } from './presentation/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // Rate limiting (Constitución §V). Se omite en tests para no romper suites e2e.
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      skipIf: () => process.env.NODE_ENV === 'test',
    }),
    LoggerModule.forRoot({
      pinoHttp: {
        // No registrar cabeceras de autorización (Constitución §V).
        redact: ['req.headers.authorization'],
        autoLogging: true,
      },
    }),
    // Programador del cron de ingresos recurrentes (US11).
    ScheduleModule.forRoot(),
    PrismaModule,
    AuditModule,
    AuthModule,
    CategoryModule,
    IncomeModule,
    ExpenseModule,
    DashboardModule,
    LoanModule,
    DebtModule,
    BusinessModule,
    StoreModule,
    SubscriptionModule,
    RecurringIncomeModule,
    ServiceModule,
    ReportModule,
    SettingsModule,
    AccountModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
