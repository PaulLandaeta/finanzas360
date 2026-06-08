import type { PasswordHasher, UserRepository } from '../../../domain/auth/ports';
import type { User } from '../../../domain/auth/user';
import { EmailAlreadyInUseError } from '../../../domain/shared/errors';

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
}

// Caso de uso puro (sin NestJS). Registro abierto multi-tenant (FR-047) con hashing (FR-003).
export class RegisterUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: RegisterUserInput): Promise<User> {
    const existing = await this.users.findByEmail(input.email);
    if (existing) {
      throw new EmailAlreadyInUseError();
    }
    const passwordHash = await this.hasher.hash(input.password);
    return this.users.create({
      name: input.name,
      email: input.email,
      passwordHash,
    });
  }
}
