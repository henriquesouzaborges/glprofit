import React from 'react';
import { 
  Clock, 
  CheckSquare, 
  Calendar, 
  Sparkles, 
  FileSpreadsheet, 
  UserCheck, 
  ShieldCheck, 
  Layers, 
  Bell, 
  ArrowRight,
  ClipboardList,
  CalendarCheck,
  Timer
} from 'lucide-react';
import { ProfessoresSubTab, SystemUser, CompanyModality, CompanyLocation, TabType } from '../../types';
import { FolhaPontoView } from './professores/FolhaPontoView';
import { GoogleTasksView } from './professores/GoogleTasksView';
import { AgendaProfessorView } from './professores/AgendaProfessorView';

interface ProfessoresTabProps {
  subTab?: ProfessoresSubTab;
  onSubTabChange?: (subTab: ProfessoresSubTab) => void;
  currentUser?: SystemUser | null;
  modalities?: CompanyModality[];
  locations?: CompanyLocation[];
  onNavigateToTab?: (tab: TabType) => void;
}

export const ProfessoresTab: React.FC<ProfessoresTabProps> = ({
  subTab = 'folha_ponto',
  onSubTabChange,
  currentUser,
  modalities = [],
  locations = [],
  onNavigateToTab
}) => {
  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* SUBTAB 1: FOLHA DE PONTO */}
      {subTab === 'folha_ponto' && (
        <FolhaPontoView
          currentUser={currentUser}
          modalities={modalities}
          locations={locations}
          onNavigateToTab={onNavigateToTab}
        />
      )}

      {/* SUBTAB 2: TAREFAS (GOOGLE TASKS STYLE) */}
      {subTab === 'tarefas' && (
        <GoogleTasksView currentUser={currentUser} />
      )}

      {/* SUBTAB 3: AGENDA (CALENDÁRIO INTEGRADO DO USUÁRIO) */}
      {subTab === 'agenda' && (
        <AgendaProfessorView currentUser={currentUser} />
      )}
    </div>
  );
};
