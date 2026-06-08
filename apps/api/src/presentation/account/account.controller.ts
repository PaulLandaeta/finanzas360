import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AccountUseCases, type CapitalSummary } from '../../application/use-cases/account/account.use-cases';
import type { Account } from '../../domain/account/account';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateAccountDto, UpdateAccountDto } from './dto/account.dto';

export const ACCOUNT_USE_CASES = 'ACCOUNT_USE_CASES';

@Controller('accounts')
@UseGuards(JwtAuthGuard)
export class AccountController {
  constructor(@Inject(ACCOUNT_USE_CASES) private readonly useCases: AccountUseCases) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<Account[]> {
    return this.useCases.list(user.id);
  }

  @Get('capital')
  capital(@CurrentUser() user: AuthenticatedUser): Promise<CapitalSummary> {
    return this.useCases.capital(user.id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateAccountDto,
  ): Promise<Account> {
    return this.useCases.create(user.id, {
      name: dto.name,
      type: dto.type ?? 'BANK',
      currency: dto.currency ?? 'BOB',
    });
  }

  @Put(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAccountDto,
  ): Promise<Account> {
    return this.useCases.update(user.id, id, {
      ...(dto.name !== undefined ? { name: dto.name } : {}),
      ...(dto.type !== undefined ? { type: dto.type } : {}),
      ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.useCases.remove(user.id, id);
  }
}
