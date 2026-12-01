import React, { useState } from 'react';
import { 
  Calendar as CalendarIcon
} from 'lucide-react';
import { ClassSession, Student, CalendarEvent, AgendaSubTab, CompanyModality, CompanyLocation, SystemUser } from '../../types';
import { AgendaCalendarioView } from './agenda/AgendaCalendarioView';
import { AgendaGradeView } from './agenda/AgendaGradeView';
import { AgendaLocacoesView } from './agenda/AgendaLocacoesView';
import { AgendaEventosView } from './agenda/AgendaEventosView';

interface AgendaTabProps {
  classes: ClassSession[];
  students: Student[];
  calendarEvents: CalendarEvent[];
  modalities?: CompanyModality[];
  locations?: CompanyLocation[];
  subTab?: AgendaSubTab;
  onSubTabChange?: (subTab: AgendaSubTab) => void;
  onToggleCheckIn: (classId: string, studentId: string) => void;
  onSetAttendance?: (classId: string, studentId: string, status: 'presente' | 'falta' | 'pendente') => void;
  onBulkSetAttendance?: (classId: string, status: 'presente' | 'falta' | 'pendente') => void;
  onEnrollStudent: (classId: string, student: Student) => void;
  onAddNewClass: (newClass: ClassSession) => void;
  onAddCalendarEvent: (event: CalendarEvent) => void;
  onUpdateCalendarEventStatus: (eventId: string, newStatus: CalendarEvent['status']) => void;
  onDeleteCalendarEvent: (eventId: string) => void;
  onOpenConfiguracoes?: () => void;
  isStudentMode?: boolean;
  currentUser?: SystemUser | null;
}

export const AgendaTab: React.FC<AgendaTabProps> = ({
  classes,
  students,
  calendarEvents,
  modalities = [],
  locations = [],
  subTab: externalSubTab,
  onSubTabChange,
  onToggleCheckIn,
  onSetAttendance,
  onBulkSetAttendance,
  onEnrollStudent,
  onAddNewClass,
  onAddCalendarEvent,
  onUpdateCalendarEventStatus,
  onDeleteCalendarEvent,
  onOpenConfiguracoes,
  isStudentMode = false,
  currentUser
}) => {
  const [internalSubTab, setInternalSubTab] = useState<AgendaSubTab>('calendario');
  const rawActiveSubTab = externalSubTab || internalSubTab;
  const normalizedSubTab: AgendaSubTab = (rawActiveSubTab as string) === 'jogos' ? 'calendario' : rawActiveSubTab;
  const activeSubTab: AgendaSubTab = isStudentMode
    ? (normalizedSubTab === 'grade' ? 'grade' : 'calendario')
    : normalizedSubTab;

  const handleSubTabClick = (tab: AgendaSubTab) => {
    if (onSubTabChange) {
      onSubTabChange(tab);
    } else {
      setInternalSubTab(tab);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <CalendarIcon className="h-5 w-5 text-blue-600" />
            {isStudentMode ? 'Minha Agenda' : 'Agenda & Calendário Geral'}
          </h1>
          <p className="text-sm text-slate-500">
            {isStudentMode
              ? 'Consulte a programação do calendário e a grade de horários das turmas da sua academia'
              : 'Gestão integrada de horários de turmas, locação de quadras/campos e eventos diversos'}
          </p>
        </div>
      </div>

      {/* Sub-tab Content Rendering */}
      <div key={activeSubTab} className="animate-subtab-fade-in">
        {activeSubTab === 'calendario' && (
          <AgendaCalendarioView
            events={calendarEvents}
            onAddEvent={onAddCalendarEvent}
            onUpdateEventStatus={onUpdateCalendarEventStatus}
            onDeleteEvent={onDeleteCalendarEvent}
            isStudentMode={isStudentMode}
            currentUser={currentUser}
          />
        )}

        {activeSubTab === 'grade' && (
          <AgendaGradeView
            classes={classes}
            students={students}
            modalities={modalities}
            locations={locations}
            onToggleCheckIn={onToggleCheckIn}
            onSetAttendance={onSetAttendance}
            onBulkSetAttendance={onBulkSetAttendance}
            onEnrollStudent={onEnrollStudent}
            onAddNewClass={onAddNewClass}
            onOpenConfiguracoes={isStudentMode ? undefined : onOpenConfiguracoes}
            isStudentMode={isStudentMode}
            currentUser={currentUser}
          />
        )}

        {!isStudentMode && activeSubTab === 'locacoes' && (
          <AgendaLocacoesView
            events={calendarEvents}
            onAddEvent={onAddCalendarEvent}
            onUpdateEventStatus={onUpdateCalendarEventStatus}
            onOpenAddModalWithCategory={() => {
              handleSubTabClick('calendario');
            }}
          />
        )}

        {!isStudentMode && activeSubTab === 'eventos' && (
          <AgendaEventosView
            events={calendarEvents}
            onAddEvent={onAddCalendarEvent}
            onUpdateEventStatus={onUpdateCalendarEventStatus}
            onOpenAddModalWithCategory={() => {
              handleSubTabClick('calendario');
            }}
          />
        )}
      </div>
    </div>
  );
};
