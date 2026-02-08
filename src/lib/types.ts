export type PuntoStatus = 'Open' | 'In Progress' | 'Closed';

export type Shift = 1 | 2 | 3;

export interface Punto {
  id: string;
  description: string;
  createdAt: string; // ISO string
  shift: Shift;
  targetClosureDate: string; // ISO string (YYYY-MM-DD)
  closedAt?: string; // ISO string
  status: PuntoStatus;
}