import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

// Identidad autenticada extraída del JWT. El userId NUNCA viene del cuerpo/query (aislamiento).
export interface AuthenticatedUser {
  id: string;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
