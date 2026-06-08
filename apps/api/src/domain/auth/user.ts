// Entidad de dominio User (datos puros, sin framework). El propietario de todos los registros.

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  currency: string;
  createdAt: Date;
}

export type PublicUser = Omit<User, 'passwordHash'>;

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...rest } = user;
  return rest;
}
