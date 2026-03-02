
export type PuntoStatus = 'Open' | 'In Progress' | 'Closed' | 'Pending Approval';

export type Shift = 1 | 2 | 3;

export type Nave = 'Nave 04' | 'Nave 84' | 'Nave 81' | 'Nave 102' | 'Nave 103' | 'Nave 109' | 'Todos';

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

export interface FollowUp {
  comment: string;
  createdBy: string; // Solo nombre
  createdAt: string; // ISO string
}

export interface Punto {
  id: string;
  description: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  shift: Shift;
  targetClosureDate: string; // ISO string (YYYY-MM-DD)
  closedAt?: string; // ISO string
  status: PuntoStatus;
  nave: Nave;
  responsable: Responsable;
  createdBy: string; // Solo nombre
  closedBy?: string; // Solo nombre
  closingComment?: string;
  followUps?: FollowUp[];
  approvedBy?: string;
  photoBase64?: string; // Fotografía local
}

export interface AusentismoBreakdown {
  almacenista: number;
  seguidor: number;
  tractorista: number;
  montacarguista: number;
  supervisor: number;
  jefeArea: number;
}

export interface ExtraHoursBreakdown {
  almacenista: number;
  seguidor: number;
  tractorista: number;
  montacarguista: number;
  supervisor: number;
  jefeArea: number;
}

export interface RegistroOperativo {
  id: string;
  date: string; // YYYY-MM-DD
  nave: Nave;
  shift: Shift;
  ausentismoCount: number;
  ausentismoBreakdown?: AusentismoBreakdown;
  extraHoursBreakdown?: ExtraHoursBreakdown;
  tiempoExtraHours: number;
  notes?: string;
  createdBy: string;
  createdAt: string;
}

export interface KpiLogistica {
  id: string;
  nave: string;
  verde: string;
  amarillo: string;
  rojo: string;
  updatedAt: string;
}

export interface HeadcountEntry {
  debe: {
    t1: number | null;
    t2: number | null;
    t3: number | null;
  };
  es: {
    t1: number | null;
    t2: number | null;
    t3: number | null;
  };
}

export interface HeadcountRecord {
  id: string;
  month: string; // YYYY-MM
  nave: string;
  data: Record<string, HeadcountEntry>;
  notes?: string;
  updatedAt: string;
}

export interface EquipoMovilEntry {
  debe: number | null;
  es: number | null;
}

export interface EquipoMovilRecord {
  id: string;
  month: string; // YYYY-MM
  nave: string;
  data: Record<string, EquipoMovilEntry>;
  notes?: string;
  updatedAt: string;
}

export interface PlantillaEspecial {
  id: string;
  type: 'montajes' | 'hojalaterias';
  content: string;
  updatedAt: string;
}

export type TramoTipo = 'Ramal' | 'Mercado' | 'Estación';

export interface TramoArea {
  id: string;
  nombre: string;
  tipo: TramoTipo;
  comisionado: {
    estanterias: string;
    niveles: number | "";
    pou: number | "";
    np: number | "";
  };
  glt: {
    huellaPou: number | "";
    huellaEspera: number | "";
    pou: number | "";
    np: number | "";
  };
}

export interface TramoRecord {
  id: string;
  nave: string;
  areas: TramoArea[];
  updatedAt: string;
}
