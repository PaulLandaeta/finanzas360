import { Body, Controller, Get, Inject, Put, UseGuards } from '@nestjs/common';
import { SettingsUseCases } from '../../application/use-cases/settings/settings.use-cases';
import type { Settings } from '../../domain/settings/ports';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { UpdateSettingsDto } from './dto/settings.dto';

export const SETTINGS_USE_CASES = 'SETTINGS_USE_CASES';

@Controller('settings')
@UseGuards(JwtAuthGuard)
export class SettingsController {
  constructor(@Inject(SETTINGS_USE_CASES) private readonly useCases: SettingsUseCases) {}

  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<Settings> {
    return this.useCases.get(user.id);
  }

  @Put()
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateSettingsDto,
  ): Promise<Settings> {
    return this.useCases.updateUsdRate(user.id, dto.usdRate);
  }
}
