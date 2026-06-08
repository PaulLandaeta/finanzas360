import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

// Deny-by-default: protege todo recurso que no sea público (Constitución §V).
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
