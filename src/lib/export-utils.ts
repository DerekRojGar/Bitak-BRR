'use client';

import { Punto, RegistroOperativo, TramoRecord, HeadcountRecord, EquipoMovilRecord, PlantillaEspecial, KpiLogistica } from './types';
import { format, parseISO, differenceInDays, isBefore, startOfDay, isValid } from 'date-fns';
import JSZip from 'jszip';

// Extend jsPDF type
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
  }
}

const escapeCsvValue = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '';
  const stringValue = String(value);
  if (/[",\n\r]/.test(stringValue)) {
    return `"${stringValue.replace(/"/g, '""')}"`;
  }
  return stringValue;
};

const triggerDownload = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();

  // Use a timeout to clean up after the download has started.
  // This prevents a race condition where the link is removed before the browser
  // has processed the click event.
  setTimeout(() => {
    if (document.body.contains(link)) {
        document.body.removeChild(link);
    }
    URL.revokeObjectURL(url);
  }, 100);
};

const getPuntosCSVContent = (puntos: Punto[]): string | null => {
  if (!puntos || puntos.length === 0) return null;

  const headers = [
    'ID Registro', 'Nave', 'Responsable Asignado', 'Registrado Por', 'Cerrado Por', 'Turno',
    'Estatus Actual', 'Alerta (Semaforo)', 'Descripcion del Punto', 'Fecha de Creacion',
    'Fecha Meta Cierre', 'Fecha de Cierre Real', 'Comentario de Cierre', 'Dias Totales Abierto',
    'Indicador Cumplimiento'
  ];

  const rows = puntos.map(p => {
    const today = new Date();
    const createdAt = p.createdAt ? parseISO(p.createdAt) : null;
    const targetDate = p.targetClosureDate ? parseISO(p.targetClosureDate) : null;
    const closedAt = p.closedAt ? parseISO(p.closedAt) : null;
    let daysElapsed = 0;
    if (createdAt && isValid(createdAt)) {
      const endDate = (p.status === 'Closed' && closedAt && isValid(closedAt)) ? closedAt : today;
      daysElapsed = differenceInDays(startOfDay(endDate), startOfDay(createdAt));
    }
    let semaforo = 'En Tiempo';
    if (p.status === 'Closed') semaforo = 'Cerrado';
    else if (targetDate && isValid(targetDate) && isBefore(startOfDay(targetDate), startOfDay(today))) semaforo = 'Vencido';
    let cumplimiento = 'Pendiente';
    if (p.status === 'Closed' && closedAt && isValid(closedAt) && targetDate && isValid(targetDate)) {
      cumplimiento = (isBefore(startOfDay(closedAt), startOfDay(targetDate)) || format(closedAt, 'yyyy-MM-dd') === format(targetDate, 'yyyy-MM-dd'))
                     ? 'Cumplido' : 'Fuera de Tiempo';
    } else if (p.status !== 'Closed' && targetDate && isValid(targetDate)) {
      cumplimiento = (isBefore(startOfDay(today), startOfDay(targetDate)) || format(today, 'yyyy-MM-dd') === format(targetDate, 'yyyy-MM-dd'))
                     ? 'En Tiempo' : 'Atrasado';
    }
    return [p.id, p.nave, p.responsable, p.createdBy, p.closedBy || '', p.shift, p.status, semaforo, p.description,
            p.createdAt ? format(parseISO(p.createdAt), 'yyyy-MM-dd HH:mm') : '',
            p.targetClosureDate ? format(parseISO(p.targetClosureDate), 'yyyy-MM-dd') : '',
            p.closedAt ? format(parseISO(p.closedAt), 'yyyy-MM-dd HH:mm') : '',
            p.closingComment || '', daysElapsed, cumplimiento
           ].map(escapeCsvValue).join(',');
  });

  return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getSemaforoStatusForPDF = (punto: Punto, today: Date): string => {
    if (punto.status === 'Closed') {
      return 'Cerrado';
    }
    if (punto.targetClosureDate) {
      const targetDate = startOfDay(parseISO(punto.targetClosureDate));
      if (isValid(targetDate) && isBefore(targetDate, today)) {
        return 'Vencido';
      }
    }
    return 'En Tiempo';
};

const getPuntosPDFContent = async (puntos: Punto[]) => {
    if (!puntos || puntos.length === 0) return;

    const { default: jsPDF } = await import('jspdf');
    await import('jspdf-autotable');

    const doc = new jsPDF({ orientation: 'landscape' });
    const today = new Date();
    const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
    
    const tableHeaders = ['#', 'Descripción', 'Nave', 'Responsable', 'Fecha Meta', 'Estado', 'Semáforo'];
    
    const tableData = puntos.map((punto, index) => [
        index + 1,
        punto.description,
        punto.nave,
        punto.responsable,
        punto.targetClosureDate ? format(parseISO(punto.targetClosureDate), 'dd/MM/yyyy') : '-',
        punto.status,
        getSemaforoStatusForPDF(punto, today)
    ]);

    doc.setFontSize(18);
    doc.text('Listado de Puntos de Seguimiento', 14, 22);
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generado: ${format(today, 'dd/MM/yyyy HH:mm')}`, 14, 28);
  
    doc.autoTable({
      startY: 35,
      head: [tableHeaders],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [40, 58, 106] }, // Dark blue
      styles: { fontSize: 8 },
      columnStyles: { 0: { cellWidth: 10 } },
      didDrawPage: (data: any) => {
          // Footer
          const pageCount = doc.getNumberOfPages();
          doc.setFontSize(10);
          doc.text(`Página ${data.pageNumber} de ${pageCount}`, data.settings.margin.left, doc.internal.pageSize.height - 10);
      },
      willDrawCell: (data: any) => {
        if (data.section === 'body' && data.column.index === 6) { // Semaforo column
            const semaforo = data.cell.raw as string;
            if (semaforo === 'Vencido') {
                doc.setTextColor(220, 38, 38); // red-600
            } else if (semaforo === 'Cerrado') {
                doc.setTextColor(22, 163, 74); // green-600
            } else if (semaforo === 'En Tiempo') {
                doc.setTextColor(202, 138, 4); // yellow-600
            }
        }
      },
      didDrawCell: () => {
         doc.setTextColor(40, 40, 40); // Reset text color
      }
    });
  
    doc.save(`Listado_Puntos_${timestamp}.pdf`);
}

const getOperativoCSVContent = (registros: RegistroOperativo[]): string | null => {
  if (!registros || registros.length === 0) return null;
  const headers = ['ID Registro', 'Fecha', 'Nave', 'Turno', 'Jefe en Turno', 'Ausentismo Total', 'A. Almacenista', 'A. Seguidor', 'A. Tractorista', 'A. Montacarguista', 'A. Supervisor', 'A. Jefe Area', 'Total Tiempo Extra', 'E. Almacenista', 'E. Seguidor', 'E. Tractorista', 'E. Montacarguista', 'E. Supervisor', 'E. Jefe Area', 'Balance Final', 'Notas u Observaciones', 'Fecha de Registro Sistema'];
  const rows = registros.map(r => {
    const ab = r.ausentismoBreakdown || {};
    const eb = r.extraHoursBreakdown || {};
    return [r.id, r.date, r.nave, `Turno ${r.shift}`, r.createdBy, r.ausentismoCount, ab.almacenista||0, ab.seguidor||0, ab.tractorista||0, ab.montacarguista||0, ab.supervisor||0, ab.jefeArea||0, r.tiempoExtraHours, eb.almacenista||0, eb.seguidor||0, eb.tractorista||0, eb.montacarguista||0, eb.supervisor||0, eb.jefeArea||0, r.tiempoExtraHours - r.ausentismoCount, r.notes || '', r.createdAt ? format(parseISO(r.createdAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(',');
  });
  return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getTramosCSVContent = (records: TramoRecord[]): string | null => {
    if (!records || records.length === 0) return null;
    const headers = ['Nave', 'Nombre del Área', 'Tipo de Área', 'Comisionado Estanterías', 'Comisionado Niveles', 'Comisionado Pou', 'Comisionado NP', 'GLT Huella Pou', 'GLT Huella Espera', 'GLT Pou', 'GLT NP', 'Ultima Actualización'];
    const rows: string[] = [];
    records.forEach(record => record.areas.forEach(area => {
        rows.push([record.nave, area.nombre, area.tipo, area.comisionado.estanterias || '', area.comisionado.niveles || '', area.comisionado.pou || 0, area.comisionado.np || 0, area.glt.huellaPou || 0, area.glt.huellaEspera || 0, area.glt.pou || 0, area.glt.np || 0, record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(','));
    }));
    return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getHeadcountCSVContent = (records: HeadcountRecord[]): string | null => {
    if (!records || records.length === 0) return null;
    const headers = ['Mes', 'Nave', 'Posición', 'Debe T1', 'Debe T2', 'Debe T3', 'Es T1', 'Es T2', 'Es T3', 'Dif T1', 'Dif T2', 'Dif T3', 'Notas', 'Ultima Actualización'];
    const rows: string[] = [];
    records.forEach(record => Object.entries(record.data).forEach(([pos, entry]) => {
        const [d1, d2, d3] = [Number(entry.debe.t1) || 0, Number(entry.debe.t2) || 0, Number(entry.debe.t3) || 0];
        const [e1, e2, e3] = [Number(entry.es.t1) || 0, Number(entry.es.t2) || 0, Number(entry.es.t3) || 0];
        rows.push([record.month, record.nave, pos, d1, d2, d3, e1, e2, e3, e1 - d1, e2 - d2, e3 - d3, record.notes || '', record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(','));
    }));
    return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getEquiposCSVContent = (records: EquipoMovilRecord[]): string | null => {
    if (!records || records.length === 0) return null;
    const headers = ['Mes', 'Nave', 'Equipo', 'Debe', 'Es', 'Diferencia', 'Notas', 'Ultima Actualización'];
    const rows: string[] = [];
    records.forEach(record => Object.entries(record.data).forEach(([equipo, entry]) => {
        const [debe, es] = [Number(entry.debe) || 0, Number(entry.es) || 0];
        rows.push([record.month, record.nave, equipo, debe, es, es - debe, record.notes || '', record.updatedAt ? format(parseISO(record.updatedAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(','));
    }));
    return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getPlantillasCSVContent = (records: PlantillaEspecial[]): string | null => {
    if (!records || records.length === 0) return null;
    const headers = ['Tipo de Área', 'Contenido de Plantilla', 'Ultima Actualización'];
    const rows = records.map(r => [r.type === 'montajes' ? 'Montajes' : 'Hojalaterías', r.content, r.updatedAt ? format(parseISO(r.updatedAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(','));
    return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const getKpisCSVContent = (records: KpiLogistica[]): string | null => {
    if (!records || records.length === 0) return null;
    const headers = ['Nave', 'Rango Verde', 'Rango Amarillo', 'Rango Rojo', 'Ultima Actualización'];
    const rows = records.map(r => [r.nave, r.verde, r.amarillo, r.rojo, r.updatedAt ? format(parseISO(r.updatedAt), 'yyyy-MM-dd HH:mm') : ''].map(escapeCsvValue).join(','));
    return ['sep=,', headers.map(escapeCsvValue).join(','), ...rows].join('\r\n');
};

const createAndDownloadCSV = (content: string | null, baseFileName: string) => {
  if (!content) return;
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8' });
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');
  triggerDownload(blob, `${baseFileName}_${timestamp}.csv`);
};

export function exportPuntosToCSV(puntos: Punto[], baseFileName: string = 'Listado_Puntos') { createAndDownloadCSV(getPuntosCSVContent(puntos), baseFileName); }
export async function exportPuntosToPDF(puntos: Punto[]) { await getPuntosPDFContent(puntos); }
export function exportOperativoToCSV(registros: RegistroOperativo[]) { createAndDownloadCSV(getOperativoCSVContent(registros), 'Reporte_Ausentismo'); }
export function exportTramosToCSV(records: TramoRecord[]) { createAndDownloadCSV(getTramosCSVContent(records), 'Inventario_Tramos'); }
export function exportHeadcountToCSV(records: HeadcountRecord[]) { createAndDownloadCSV(getHeadcountCSVContent(records), 'Bitacora_HC'); }
export function exportEquiposToCSV(records: EquipoMovilRecord[]) { createAndDownloadCSV(getEquiposCSVContent(records), 'Inventario_Equipos'); }
export function exportPlantillasToCSV(records: PlantillaEspecial[]) { createAndDownloadCSV(getPlantillasCSVContent(records), 'Plantillas_Especiales'); }
export function exportKpisToCSV(records: KpiLogistica[]) { createAndDownloadCSV(getKpisCSVContent(records), 'Configuracion_KPIs'); }

export async function exportAllToZip(
  puntos: Punto[],
  registrosOperativos: RegistroOperativo[],
  headcountRecords: HeadcountRecord[],
  equiposRecords: EquipoMovilRecord[],
  tramosRecords: TramoRecord[],
  plantillasEspeciales: PlantillaEspecial[],
  kpiRecords: KpiLogistica[]
) {
  const zip = new JSZip();
  const timestamp = format(new Date(), 'yyyyMMdd_HHmm');

  const addFileToZip = (content: string | null, fileName: string) => {
    if (content) {
      zip.file(fileName, '\uFEFF' + content);
    }
  };

  addFileToZip(getPuntosCSVContent(puntos), `Bitacora_Puntos_${timestamp}.csv`);
  addFileToZip(getOperativoCSVContent(registrosOperativos), `Reporte_Ausentismo_${timestamp}.csv`);
  addFileToZip(getHeadcountCSVContent(headcountRecords), `Bitacora_HC_${timestamp}.csv`);
  addFileToZip(getEquiposCSVContent(equiposRecords), `Inventario_Equipos_${timestamp}.csv`);
  addFileToZip(getTramosCSVContent(tramosRecords), `Inventario_Tramos_${timestamp}.csv`);
  addFileToZip(getPlantillasCSVContent(plantillasEspeciales), `Plantillas_Especiales_${timestamp}.csv`);
  addFileToZip(getKpisCSVContent(kpiRecords), `Configuracion_KPIs_${timestamp}.csv`);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `Backup_Control_Minutas_${timestamp}.zip`);
}
