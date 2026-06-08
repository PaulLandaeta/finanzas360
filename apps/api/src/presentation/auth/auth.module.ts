import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { LoginUser } from '../../application/use-cases/auth/login-user';
import { RegisterUser } from '../../application/use-cases/auth/register-user';
import {
  PASSWORD_HASHER,
  TOKEN_SERVICE,
  USER_REPOSITORY,
  type PasswordHasher,
  type UserRepository,
} from '../../domain/auth/ports';
import { Argon2PasswordHasher } from '../../infrastructure/auth/argon2-password-hasher';
import { JwtTokenService } from '../../infrastructure/auth/jwt-token-service';
import { PrismaUserRepository } from '../../infrastructure/prisma/user.repository';
import { AuthController, LOGIN_USER, REGISTER_USER } from './auth.controller';
import { JwtStrategy } from './jwt.strategy';

@Module({
  imports: [
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('JWT_SECRET is not configured');
        }
        return {
          secret,
          signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '15m' },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    JwtStrategy,
    { provide: USER_REPOSITORY, useClass: PrismaUserRepository },
    { provide: PASSWORD_HASHER, useClass: Argon2PasswordHasher },
    { provide: TOKEN_SERVICE, useClass: JwtTokenService },
    {
      provide: REGISTER_USER,
      useFactory: (users: UserRepository, hasher: PasswordHasher) =>
        new RegisterUser(users, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: LOGIN_USER,
      useFactory: (users: UserRepository, hasher: PasswordHasher) => new LoginUser(users, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
  ],
  exports: [USER_REPOSITORY, PASSWORD_HASHER, TOKEN_SERVICE],
})
export class AuthModule {}
