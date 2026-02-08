import { Shift } from './types';
import { differenceInDays, parseISO } from 'date-fns';

/**
 * 1er Turno: 06:00 - 15:00
 * 2do Turno: 15:00 - 23:30
 * 3er Turno: 23:30 - 06:00
 */
export function getCurrentShift(date: Date = new Date()): Shift {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const totalMinutes = hours * 60 + minutes;

  // 1er Turno: 06:00 (360 min) hasta antes de las 15:00 (900 min)
  if (totalMinutes >= 360 && totalMinutes < 900) {
    return 1;
  }
  
  // 2do Turno: 15:00 (900 min) hasta antes de las 23:30 (1410 min)
  if (totalMinutes >= 900 && totalMinutes < 1410) {
    return 2;
  }
  
  // 3er Turno: De 23:30 (1410 min) hasta antes de las 06:00 (360 min)
  return 3;
}

export function calculateDaysElapsed(createdAt: string): number {
  const start = parseISO(createdAt);
  const now = new Date();
  return differenceInDays(now, start);
}

export function formatShiftLabel(shift: Shift): string {
  switch (shift) {
    case 1: return 'Primer Turno (06:00 - 15:00)';
    case 2: return 'Segundo Turno (15:00 - 23:30)';
    case 3: return 'Tercer Turno (23:30 - 06:00)';
  }
}
