import { Shift } from './types';
import { differenceInDays, parseISO } from 'date-fns';

/**
 * Shift 1: 06:00 - 14:00
 * Shift 2: 14:00 - 22:00
 * Shift 3: 22:00 - 06:00
 */
export function getCurrentShift(date: Date = new Date()): Shift {
  const hours = date.getHours();
  if (hours >= 6 && hours < 14) return 1;
  if (hours >= 14 && hours < 22) return 2;
  return 3;
}

export function calculateDaysElapsed(createdAt: string): number {
  const start = parseISO(createdAt);
  const now = new Date();
  return differenceInDays(now, start);
}

export function formatShiftLabel(shift: Shift): string {
  switch (shift) {
    case 1: return 'Primer Turno (06:00 - 14:00)';
    case 2: return 'Segundo Turno (14:00 - 22:00)';
    case 3: return 'Tercer Turno (22:00 - 06:00)';
  }
}