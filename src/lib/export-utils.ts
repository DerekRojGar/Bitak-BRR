import { Punto } from './types';
import { format, parseISO } from 'date-fns';

/**
 * Convierte un array de puntos a formato CSV y dispara la descarga.
 */
export function exportPuntosToCSV(puntos: Punto[]) {
  if (!puntos || puntos.length === 0) return;

  // Encabezados
  const headers = [
    'ID',
    'Descripcion',
    'Fecha Creacion',
    'Ultima Actualizacion',
    'Turno',
    'Meta de Cierre',
    'Estado',
    'Nave',
    'Responsable'
  ];

  // Mapeo de datos
  const rows = puntos.map(p => [
    p.id,
    `"${p.description.replace(/"/g, '""')}"`, // Escapar comillas en la descripción
    p.createdAt ? format(parseISO(p.createdAt), 'dd/MM/yyyy HH:mm') : '',
    p.updatedAt ? format(parseISO(p.updatedAt), 'dd/MM/yyyy HH:mm') : '',
    p.shift,
    p.targetClosureDate ? format(parseISO(p.targetClosureDate), 'dd/MM/yyyy') : '',
    p.status,
    p.nave,
    p.responsable
  ]);

  // Construir contenido CSV (usando punto y coma para compatibilidad directa con Excel en regiones latinas)
  const csvContent = [
    headers.join(';'),
    ...rows.map(row => row.join(';'))
  ].join('\n');

  // Crear Blob y descargar (incluyendo BOM para que Excel detecte UTF-8 correctamente)
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  link.setAttribute('href', url);
  link.setAttribute('download', `PuntoFijo_Reporte_${timestamp}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
