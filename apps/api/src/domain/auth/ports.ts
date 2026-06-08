import type { User } from './user';

// Puertos (interfaces) del dominio de autenticación. La infraestructura los implementa.
// Los tokens de inyección permiten cablear adaptadores sin que el dominio conozca a NestJS.

export const USER_REPOSITORY = 'USER_REPOSITORY';
export const PASSWORD_HASHER = 'PASSWORD_HASHER';
export const TOKEN_SERVICE = 'TOKEN_SERVICE';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(input: CreateUserInput): Promise<User>;
}

export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  verify(hash: string, plain: string): Promise<boolean>;
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
}

export interface TokenService {
  sign(payload: AuthTokenPayload): string;
}
