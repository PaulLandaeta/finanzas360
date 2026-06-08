import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { DomainError, type DomainErrorCode } from '../../domain/shared/errors';

// Interfaz mínima de la respuesta HTTP para no acoplar el filtro a los tipos de Express.
interface HttpResponse {
  status(code: number): { json(body: unknown): void };
}

const STATUS_BY_CODE: Record<DomainErrorCode, number> = {
  VALIDATION_ERROR: HttpStatus.BAD_REQUEST,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  UNPROCESSABLE: HttpStatus.UNPROCESSABLE_ENTITY,
};

interface ErrorBody {
  error: { code: string; message: string; details?: Record<string, unknown> };
}

// Filtro global: forma de error uniforme { error: { code, message, details } } (contracts/README.md).
@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<HttpResponse>();

    if (exception instanceof DomainError) {
      const status = STATUS_BY_CODE[exception.code];
      response.status(status).json(this.body(exception.code, exception.message, exception.details));
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const res = exception.getResponse();
      const { code, message, details } = this.fromHttp(status, res);
      response.status(status).json(this.body(code, message, details));
      return;
    }

    this.logger.error('Unhandled exception', exception instanceof Error ? exception.stack : '');
    response
      .status(HttpStatus.INTERNAL_SERVER_ERROR)
      .json(this.body('INTERNAL', 'Error interno del servidor'));
  }

  private fromHttp(
    status: number,
    res: string | object,
  ): { code: string; message: string; details?: Record<string, unknown> } {
    const code =
      status === HttpStatus.BAD_REQUEST
        ? 'VALIDATION_ERROR'
        : status === HttpStatus.UNAUTHORIZED
          ? 'UNAUTHENTICATED'
          : status === HttpStatus.FORBIDDEN
            ? 'FORBIDDEN'
            : status === HttpStatus.NOT_FOUND
              ? 'NOT_FOUND'
              : status === HttpStatus.CONFLICT
                ? 'CONFLICT'
                : 'ERROR';
    if (typeof res === 'string') {
      return { code, message: res };
    }
    const obj = res as { message?: string | string[]; error?: string };
    const rawMessage = obj.message ?? obj.error ?? 'Error';
    if (Array.isArray(rawMessage)) {
      return { code, message: 'Entrada inválida', details: { fields: rawMessage } };
    }
    return { code, message: rawMessage };
  }

  private body(code: string, message: string, details?: Record<string, unknown>): ErrorBody {
    return { error: { code, message, ...(details ? { details } : {}) } };
  }
}
