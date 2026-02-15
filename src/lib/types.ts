export type PuntoStatus = 'Open' | 'In Progress' | 'Closed';

export type Shift = 1 | 2 | 3;

export type Nave = 'Nave 04' | 'Nave 84' | 'Nave 81' | 'Nave 102' | 'Todos';

export type Responsable = 
  | 'Andrea Flores'
  | 'Arturo Sánchez'
  | 'Benigno Rojas'
  | 'Francisco Sánchez'
  | 'Gabino Baez'
  | 'Guadalupe Zuñiga'
  | 'Guillermo Reyes'
  | 'Juan Rosas'
  | 'Keivin Rojas'
  | 'Marco Bueno'
  | 'Miguel Cuevas'
  | 'Obed Gutiérrez'
  | 'Paul Ahuatzi'
  | 'Renato Casco'
  | 'Todos';

export interface Punto {
  id: string;
  description: string;
  createdAt: string; // ISO string - Fecha original
  updatedAt: string; // ISO string - Últimos cambios
  shift: Shift;
  targetClosureDate: string; // ISO string (YYYY-MM-DD)
  closedAt?: string; // ISO string
  status: PuntoStatus;
  nave: Nave;
  responsable: Responsable;
  closingComment?: string;
}
