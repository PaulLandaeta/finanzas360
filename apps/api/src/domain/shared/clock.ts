// Puerto de reloj (Constitución §I: dominio/casos de uso puros y testeables). La generación de
// ingresos recurrentes depende de "hoy" mediante este puerto, de modo que los tests inyectan una
// fecha fija y la infraestructura provee la fecha real (en APP_TIMEZONE) como medianoche UTC.

export const CLOCK = 'CLOCK';

export interface Clock {
  // Fecha de calendario de hoy, normalizada a medianoche UTC (coincide con columnas @db.Date).
  today(): Date;
}
