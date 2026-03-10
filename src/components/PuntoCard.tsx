
"use client"

import { useState, useEffect, useMemo } from 'react';
import { Punto, PuntoStatus, FollowUp } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, CheckCircle2, CircleDashed, Timer, Trash2, MapPin, User, MessageSquareText, AlertCircle, UserCheck, MessageSquarePlus, MessageCircle, ShieldCheck, Image as ImageIcon, Pen } from 'lucide-react';
import { format, parseISO, isValid, isBefore, startOfDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useAdmin } from '@/context/AdminProvider';

interface PuntoCardProps {
  punto: Punto;
  onStatusChange?: (id: string, status: PuntoStatus, closingComment?: string, closedBy?: string, approvedBy?: string) => void;
  onDelete?: (id: string) => void;
  onAddFollowUp?: (puntoId: string, followUpData: Omit<FollowUp, 'createdAt'>) => void;
  onDescriptionChange?: (id: string, description: string) => void;
}

export default function PuntoCard({ punto, onStatusChange, onDelete, onAddFollowUp, onDescriptionChange }: PuntoCardProps) {
  const { isAdmin } = useAdmin();
  const [isMounted, setIsMounted] = useState(false);
  const [isCloseDialogOpen, setCloseDialogOpen] = useState(false);
  const [closingComment, setClosingComment] = useState('');
  const [closedBy, setClosedBy] = useState('');

  const [isApproveDialogOpen, setApproveDialogOpen] = useState(false);
  const [approverName, setApproverName] = useState('');

  const [isFollowUpDialogOpen, setFollowUpDialogOpen] = useState(false);
  const [followUpComment, setFollowUpComment] = useState('');
  const [followUpCreatedBy, setFollowUpCreatedBy] = useState('');

  const [isEditDialogOpen, setEditDialogOpen] = useState(false);
  const [newDescription, setNewDescription] = useState(punto.description);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const statusColors = {
    'Open': 'bg-blue-100 text-blue-700 border-blue-200',
    'In Progress': 'bg-orange-100 text-orange-700 border-orange-200',
    'Closed': 'bg-green-100 text-green-700 border-green-200',
    'Pending Approval': 'bg-yellow-100 text-yellow-700 border-yellow-200',
  };

  const trafficLight = useMemo(() => {
    if (!isMounted) {
      return { color: 'bg-slate-200', label: 'Cargando...', icon: <Clock className="w-3 h-3" /> };
    }

    if (punto.status === 'Closed') {
      return { color: 'bg-green-500', label: 'Cerrado', icon: <CheckCircle2 className="w-3 h-3" /> };
    }
    
    if (punto.targetClosureDate) {
      const targetDate = startOfDay(parseISO(punto.targetClosureDate));
      const today = startOfDay(new Date());
      
      if (isValid(targetDate) && isBefore(targetDate, today)) {
        return { color: 'bg-red-500 animate-pulse', label: 'Vencido', icon: <AlertCircle className="w-3 h-3" /> };
      }
    }
    
    if (punto.status === 'Pending Approval') {
      return { color: 'bg-yellow-400', label: 'Por Aprobar', icon: <Timer className="w-3 h-3" /> };
    }

    return { color: 'bg-yellow-400', label: 'En Tiempo', icon: <Timer className="w-3 h-3" /> };
  }, [punto.status, punto.targetClosureDate, isMounted]);

  const safeFormatDate = (dateStr: string | undefined, formatStr: string) => {
    if (!dateStr) return 'No registrada';
    try {
      const date = parseISO(dateStr);
      if (!isValid(date)) return 'Fecha inválida';
      return format(date, formatStr, { locale: es });
    } catch (e) {
      return 'Error de fecha';
    }
  };
  
  const handleRequestCloseConfirm = () => {
    if (onStatusChange) {
      onStatusChange(punto.id, 'Pending Approval', closingComment, closedBy.trim().split(' ')[0]);
    }
    setClosingComment('');
    setClosedBy('');
    setCloseDialogOpen(false);
  };

  const handleApproveConfirm = () => {
    if (onStatusChange && isAdmin) {
      onStatusChange(punto.id, 'Closed', punto.closingComment, punto.closedBy, approverName.trim().split(' ')[0] || 'Benigno');
    }
    setApproverName('');
    setApproveDialogOpen(false);
  };

  const handleAddFollowUpConfirm = () => {
    if (!followUpComment.trim() || !followUpCreatedBy.trim() || !onAddFollowUp) return;

    onAddFollowUp(punto.id, {
      comment: followUpComment,
      createdBy: followUpCreatedBy.trim().split(' ')[0],
    });

    setFollowUpComment('');
    setFollowUpCreatedBy('');
    setFollowUpDialogOpen(false);
  };

  const handleEditConfirm = () => {
    if (onDescriptionChange && newDescription.trim() && newDescription.trim() !== punto.description) {
      onDescriptionChange(punto.id, newDescription.trim());
    }
    setEditDialogOpen(false);
  };

  return (
    <>
      <Card className="overflow-hidden border-l-4 shadow-sm relative" style={{ borderLeftColor: trafficLight.color.includes('bg-red-500') ? '#ef4444' : trafficLight.color.includes('bg-yellow-400') ? '#facc15' : trafficLight.color.includes('bg-green-500') ? '#22c55e' : '#cbd5e1' }}>
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={cn("font-medium", statusColors[punto.status])}>
                {punto.status === 'Open' && <CircleDashed className="w-3 h-3 mr-1" />}
                {punto.status === 'In Progress' && <Timer className="w-3 h-3 mr-1" />}
                {punto.status === 'Closed' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                {punto.status === 'Pending Approval' && <ShieldCheck className="w-3 h-3 mr-1" />}
                {punto.status}
              </Badge>
              <div className={cn(
                "flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm",
                trafficLight.color
              )}>
                {trafficLight.icon}
                {trafficLight.label}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground bg-secondary px-2 py-0.5 rounded-full">
                T{punto.shift}
              </span>
              {onDelete && (
                <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={() => onDelete(punto.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          <div className="flex justify-between items-start gap-2">
            <CardTitle className="text-lg leading-tight mt-2 font-headline flex-grow">
              {punto.description}
            </CardTitle>
            {isAdmin && onDescriptionChange && (
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary shrink-0 mt-1" onClick={() => {
                setNewDescription(punto.description);
                setEditDialogOpen(true);
              }}>
                <Pen className="h-4 w-4" />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-1 text-[10px] text-muted-foreground font-semibold italic">
            <User className="w-3 h-3" /> Registrado por: <span className="text-primary not-italic">{punto.createdBy}</span>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Photo Preview if exists */}
          {punto.photoBase64 && (
            <Dialog>
              <DialogTrigger asChild>
                <div className="relative group cursor-zoom-in rounded-xl overflow-hidden border bg-muted aspect-video">
                  <img src={punto.photoBase64} alt="Evidencia" className="w-full h-full object-cover transition-transform group-hover:scale-105" />
                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="bg-white/90 p-2 rounded-full shadow-lg">
                      <ImageIcon className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </div>
              </DialogTrigger>
              <DialogContent className="max-w-3xl p-1 bg-black overflow-hidden border-none">
                <DialogHeader className="sr-only">
                  <DialogTitle>Vista previa de fotografía</DialogTitle>
                  <DialogDescription>Imagen de evidencia del punto de seguimiento: {punto.description}</DialogDescription>
                </DialogHeader>
                <img src={punto.photoBase64} alt="Evidencia Full" className="w-full h-auto max-h-[85vh] object-contain" />
              </DialogContent>
            </Dialog>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-2 text-xs font-medium bg-muted/50 p-2 rounded-lg">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              <span className="truncate">{punto.nave}</span>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium bg-muted/50 p-2 rounded-lg">
              <UserCheck className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="truncate">{punto.responsable}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-[10px] uppercase tracking-wider font-bold">
            <div className="flex flex-col gap-1">
              <div className="flex items-center text-muted-foreground">
                <Calendar className="w-3 h-3 mr-1" />
                Creado
              </div>
              <p className="text-foreground">
                {safeFormatDate(punto.createdAt, 'dd/MM/yy HH:mm')}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center text-muted-foreground">
                <Clock className="w-3 h-3 mr-1" />
                Meta de Cierre
              </div>
              <p className={cn(
                "text-foreground",
                isMounted && trafficLight.label === 'Vencido' && "text-red-600"
              )}>
                {safeFormatDate(punto.targetClosureDate, 'dd MMM yyyy')}
              </p>
            </div>
          </div>
          
          {(punto.followUps && punto.followUps.length > 0) && (
            <div className="pt-3 border-t">
                <h4 className="text-xs font-bold uppercase text-muted-foreground tracking-wider mb-2">Seguimientos</h4>
                <div className="space-y-3 max-h-40 overflow-y-auto pr-2 -mr-2">
                    {punto.followUps.slice().reverse().map((followUp, index) => (
                        <div key={index} className="flex gap-3 text-xs bg-slate-50 p-2.5 rounded-lg border">
                            <MessageCircle className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                            <div>
                                <p className="italic text-foreground/90">"{followUp.comment}"</p>
                                <p className="text-right text-[10px] text-muted-foreground mt-1.5">
                                    — <span className="font-bold">{followUp.createdBy}</span> el {safeFormatDate(followUp.createdAt, 'dd MMM yy, HH:mm')}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
          )}

          {punto.status === 'Closed' && punto.closedAt && (
            <div className="pt-2 border-t text-xs space-y-1">
              <div className="flex justify-between items-center text-green-700">
                <span className="font-bold">Cerrado por:</span>
                <span className="font-semibold">{punto.closedBy}</span>
              </div>
               {punto.approvedBy && (
                 <div className="flex justify-between items-center text-green-700">
                    <span className="font-bold">Aprobado por:</span>
                    <span className="font-semibold">{punto.approvedBy}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-green-600 text-[10px]">
                <span>Fecha:</span>
                <span>{safeFormatDate(punto.closedAt, 'dd MMM yyyy HH:mm')}</span>
              </div>
            </div>
          )}
          
          {(punto.status === 'Closed' || punto.status === 'Pending Approval') && punto.closingComment && (
            <div className="pt-3 border-t bg-slate-50 p-3 rounded-lg">
              <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground mb-1">
                 <MessageSquareText className="h-4 w-4" />
                 Comentario de Cierre:
              </div>
              <p className="text-sm italic text-foreground/80">"{punto.closingComment}"</p>
            </div>
          )}

          {(onStatusChange || onAddFollowUp) && (
            <div className="flex gap-2 pt-2 border-t">
              {onStatusChange && (punto.status === 'In Progress' || punto.status === 'Pending Approval') && (
                <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8" onClick={() => onStatusChange(punto.id, 'Open')}>
                  Re-abrir
                </Button>
              )}
              {onStatusChange && punto.status === 'Closed' && (
                <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8" onClick={() => onStatusChange(punto.id, 'Open')}>
                  Re-abrir
                </Button>
              )}
              
              {onStatusChange && punto.status === 'Open' && (
                <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8 border-accent text-accent hover:bg-accent/10" onClick={() => onStatusChange(punto.id, 'In Progress')}>
                  En Progreso
                </Button>
              )}
              
              {punto.status !== 'Closed' && punto.status !== 'Pending Approval' && (
                <>
                  {onAddFollowUp && (
                    <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8" onClick={() => setFollowUpDialogOpen(true)}>
                      <MessageSquarePlus className="h-3.5 w-3.5 mr-1" />
                      Seguimiento
                    </Button>
                  )}
                  {onStatusChange && (
                    <Button variant="outline" size="sm" className="flex-1 text-[10px] h-8 border-green-600 text-green-600 hover:bg-green-50" onClick={() => setCloseDialogOpen(true)}>
                      Solicitar Cierre
                    </Button>
                  )}
                </>
              )}
               {isAdmin && punto.status === 'Pending Approval' && onStatusChange && (
                  <Button variant="default" size="sm" className="flex-1 text-[10px] h-8 bg-green-600 hover:bg-green-700" onClick={() => setApproveDialogOpen(true)}>
                      Aprobar Cierre
                  </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={isCloseDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Solicitar Cierre de Punto</DialogTitle>
            <DialogDescription>
              Documenta quién solicita el cierre y los detalles de la resolución. Un administrador deberá aprobarlo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid w-full gap-2">
              <Label htmlFor="closedBy" className="font-bold text-xs uppercase text-muted-foreground">Tu Nombre (Solo Nombre)</Label>
              <Input
                id="closedBy"
                placeholder="Ej: Pedro"
                value={closedBy}
                onChange={(e) => setClosedBy(e.target.value)}
                required
              />
            </div>
            <div className="grid w-full gap-2">
              <Label htmlFor="closing-comment" className="font-bold text-xs uppercase text-muted-foreground">Comentario de Cierre</Label>
              <Textarea
                id="closing-comment"
                placeholder="Ej: Se completó la reparación del sensor..."
                value={closingComment}
                onChange={(e) => setClosingComment(e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <Button 
              type="submit"
              onClick={handleRequestCloseConfirm}
              disabled={!closingComment.trim() || !closedBy.trim()}
              className="bg-yellow-500 hover:bg-yellow-600 text-white"
            >
              Solicitar Cierre
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isApproveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Aprobar Cierre de Punto</DialogTitle>
            <DialogDescription>
              Confirma que el punto ha sido resuelto y aprueba su cierre.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
              <div className="grid w-full gap-2">
                  <Label htmlFor="approverName" className="font-bold text-xs uppercase text-muted-foreground">Tu Nombre (Admin)</Label>
                  <Input
                      id="approverName"
                      placeholder="Ej: Benigno"
                      value={approverName}
                      onChange={(e) => setApproverName(e.target.value)}
                      required
                  />
              </div>
              <div className="text-sm space-y-1 bg-muted/50 p-3 rounded-lg">
                  <p><span className="font-bold text-muted-foreground">Solicitado por:</span> {punto.closedBy}</p>
                  <p><span className="font-bold text-muted-foreground">Comentario:</span> "{punto.closingComment}"</p>
              </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <Button 
              type="submit"
              onClick={handleApproveConfirm}
              disabled={!approverName.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              Aprobar y Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFollowUpDialogOpen} onOpenChange={setFollowUpDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Añadir Seguimiento</DialogTitle>
            <DialogDescription>
              Añade un comentario sobre el progreso de este punto sin cambiar su estado. Esta acción modificará la fecha de última actualización.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid w-full gap-2">
              <Label htmlFor="followUpBy" className="font-bold text-xs uppercase text-muted-foreground">Tu Nombre (Solo Nombre)</Label>
              <Input
                id="followUpBy"
                placeholder="Ej: Laura"
                value={followUpCreatedBy}
                onChange={(e) => setFollowUpCreatedBy(e.target.value)}
                required
              />
            </div>
            <div className="grid w-full gap-2">
              <Label htmlFor="followup-comment" className="font-bold text-xs uppercase text-muted-foreground">Comentario de Seguimiento</Label>
              <Textarea
                id="followup-comment"
                placeholder="Ej: Se contactó al proveedor, se espera respuesta..."
                value={followUpComment}
                onChange={(e) => setFollowUpComment(e.target.value)}
                className="min-h-[100px]"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <Button 
              type="submit"
              onClick={handleAddFollowUpConfirm}
              disabled={!followUpComment.trim() || !followUpCreatedBy.trim()}
            >
              Guardar Seguimiento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Editar Descripción</DialogTitle>
            <DialogDescription>
              Modifica la descripción del punto de seguimiento. Este cambio actualizará la fecha de última modificación.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid w-full gap-2">
              <Label htmlFor="edit-description" className="font-bold text-xs uppercase text-muted-foreground">Descripción del Punto</Label>
              <Textarea
                id="edit-description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                className="min-h-[120px]"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">Cancelar</Button>
            </DialogClose>
            <Button 
              type="submit"
              onClick={handleEditConfirm}
              disabled={!newDescription.trim() || newDescription.trim() === punto.description}
            >
              Guardar Cambios
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
