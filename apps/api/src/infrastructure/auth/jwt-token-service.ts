import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { AuthTokenPayload, TokenService } from '../../domain/auth/ports';

@Injectable()
export class JwtTokenService implements TokenService {
  constructor(private readonly jwt: JwtService) {}

  sign(payload: AuthTokenPayload): string {
    return this.jwt.sign(payload);
  }
}
