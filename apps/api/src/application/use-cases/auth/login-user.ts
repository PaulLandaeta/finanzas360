import type { PasswordHasher, UserRepository } from '../../../domain/auth/ports';
import type { User } from '../../../domain/auth/user';
import { InvalidCredentialsError } from '../../../domain/shared/errors';

export interface LoginUserInput {
  email: string;
  password: string;
}

// Caso de uso puro: verifica credenciales (FR-001). No revela si el email existe.
export class LoginUser {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute(input: LoginUserInput): Promise<User> {
    const user = await this.users.findByEmail(input.email);
    if (!user) {
      throw new InvalidCredentialsError();
    }
    const valid = await this.hasher.verify(user.passwordHash, input.password);
    if (!valid) {
      throw new InvalidCredentialsError();
    }
    return user;
  }
}
