import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { LoginUser } from '../../application/use-cases/auth/login-user';
import { RegisterUser } from '../../application/use-cases/auth/register-user';
import { TOKEN_SERVICE, USER_REPOSITORY, type TokenService, type UserRepository } from '../../domain/auth/ports';
import { toPublicUser, type PublicUser } from '../../domain/auth/user';
import { NotFoundError } from '../../domain/shared/errors';
import { CurrentUser, type AuthenticatedUser } from '../common/current-user.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';
import { LoginDto, RegisterDto } from './dto/auth.dto';

// Tokens de inyección para los casos de uso (clases puras instanciadas por factory en el módulo).
export const REGISTER_USER = 'REGISTER_USER';
export const LOGIN_USER = 'LOGIN_USER';

interface AuthResult {
  token: string;
  user: PublicUser;
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(REGISTER_USER) private readonly registerUser: RegisterUser,
    @Inject(LOGIN_USER) private readonly loginUser: LoginUser,
    @Inject(TOKEN_SERVICE) private readonly tokens: TokenService,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  // Límite estricto contra fuerza bruta / abuso de registro (Constitución §V).
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('register')
  async register(@Body() dto: RegisterDto): Promise<AuthResult> {
    const user = await this.registerUser.execute(dto);
    return this.issue(user);
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginDto): Promise<AuthResult> {
    const user = await this.loginUser.execute(dto);
    return this.issue(user);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() current: AuthenticatedUser): Promise<PublicUser> {
    const user = await this.users.findById(current.id);
    if (!user) {
      throw new NotFoundError('Usuario');
    }
    return toPublicUser(user);
  }

  private issue(user: { id: string; email: string } & Parameters<typeof toPublicUser>[0]): AuthResult {
    const token = this.tokens.sign({ sub: user.id, email: user.email });
    return { token, user: toPublicUser(user) };
  }
}
