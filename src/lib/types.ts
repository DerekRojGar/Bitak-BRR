export type PuntoStatus = 'Open' | 'In Progress' | 'Closed';

export type Shift = 1 | 2 | 3;

export type Nave = 'Nave 04' | 'Nave 84' | 'Nave 81' | 'Nave 102' | 'Todos';

export type Responsable = 
  | 'Renato Casco' 
  | 'Arturo Sánchez' 
  | 'Juan Rosas' 
  | 'Marco Bueno' 
  | 'Obed Gutiérrez' 
  | 'Paul Ahuatzi' 
  | 'Gabino Baez' 
  | 'Miguel Cuevas' 
  | 'Andrea Flores' 
  | 'Francisco Sánchez' 
  | 'Guadalupe Zuñiga' 
  | 'Keivin Rojas' 
  | 'Guillermo Reyes' 
  | 'Benigno Rojas'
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
}
