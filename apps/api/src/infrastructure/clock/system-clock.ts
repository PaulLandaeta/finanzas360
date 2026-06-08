import { Injectable } from '@nestjs/common';
import type { Clock } from '../../domain/shared/clock';

// Reloj real. "Hoy" es la fecha de calendario en APP_TIMEZONE, normalizada a medianoche UTC para
// coincidir con las columnas @db.Date. Así la frontera de día no depende de la zona del host.
@Injectable()
export class SystemClock implements Clock {
  private readonly timeZone = process.env.APP_TIMEZONE ?? 'America/La_Paz';

  today(): Date {
    // en-CA formatea como YYYY-MM-DD.
    const ymd = new Intl.DateTimeFormat('en-CA', {
      timeZone: this.timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    return new Date(`${ymd}T00:00:00.000Z`);
  }
}
