import React from 'react';
import {
  MessageSquare,
  MessageCircle,
  Clock,
  TrendingUp,
  CheckCircle2,
  Users,
  Smartphone,
  ExternalLink,
  Bot,
  Zap,
  ArrowUpRight,
  ShieldCheck,
  Headphones
} from 'lucide-react';
import { WhatsappConnectionInfo, WhatsappChat } from '../../../types';
import { WHATSAPP_AGENTS } from '../../../mockWhatsappData';

interface WhatsappDashboardViewProps {
  connection: WhatsappConnectionInfo;
  chats: WhatsappChat[];
  onNavigateSubTab: (subTab: any) => void;
}

export const WhatsappDashboardView: React.FC<WhatsappDashboardViewProps> = ({
  connection,
  chats,
  onNavigateSubTab
}) => {
  const activeChatsCount = chats.filter(c => c.status !== 'finalizado').length;
  const waitingQueueCount = chats.filter(c => c.status === 'aguardando').length;
  const totalChatsCount = chats.length;

  const queueCounts = {
    comercial: chats.filter(c => c.queue === 'comercial').length,
    recepcao: chats.filter(c => c.queue === 'recepcao').length,
    financeiro: chats.filter(c => c.queue === 'financeiro').length,
    geral: chats.filter(c => c.queue === 'geral').length
  };
  const pct = (count: number) => (totalChatsCount > 0 ? Math.round((count / totalChatsCount) * 100) : 0);

  return (
    <div className="space-y-6">
      {/* WhatsApp Multi-Atendimento Header Banner */}
      <div className="rounded-xl border border-slate-200 bg-linear-to-r from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <MessageSquare className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                  WhatsApp Multi-Atendimento
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300 border border-emerald-500/30">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400"></span>
                  {connection.status === 'conectado' ? 'Conexão Ativa' : 'Aguardando Pareamento'}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white flex items-center gap-2 mt-0.5">
                <span>{connection.companyName || 'Central de Atendimento'}</span>
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Canal Oficial: <strong className="text-white">{connection.phone || 'Não configurado'}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => onNavigateSubTab('atendimento')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition-colors"
            >
              <Headphones className="h-4 w-4" />
              Abrir Atendimento ao Vivo
            </button>
            <button
              onClick={() => onNavigateSubTab('conexoes')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 hover:text-white transition-colors"
              title="Abrir configurações de conexão"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Painel de Conexão
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Conversas Registradas</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <MessageCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{totalChatsCount}</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 flex items-center justify-between">
            <span>Ativas: <strong>{activeChatsCount}</strong></span>
            <span>Na fila: <strong className="text-amber-600">{waitingQueueCount}</strong></span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Em Atendimento</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {chats.filter(c => c.status === 'atendimento').length}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Conversas abertas no painel
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Finalizadas</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">
              {chats.filter(c => c.status === 'finalizado').length}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Resoluções concluídas
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Status do Canal</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <ShieldCheck className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-lg font-black text-slate-900 capitalize">
              {connection.status}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Integração WhatsApp da unidade
          </div>
        </div>
      </div>

      {/* Status & Queue Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Resumo de Conversas</h3>
              <p className="text-xs text-slate-500">Volume real de mensagens e atendimentos registrados na unidade</p>
            </div>
          </div>

          <div className="py-10 text-center text-xs text-slate-500">
            {totalChatsCount === 0
              ? 'Nenhuma conversa registrada no canal WhatsApp até o momento.'
              : `${totalChatsCount} conversa(s) sincronizada(s), com ${activeChatsCount} ativa(s) e ${waitingQueueCount} aguardando atendimento.`}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
            <span>Gerencie campanhas e atendimentos em tempo real.</span>
            <button
              onClick={() => onNavigateSubTab('disparos')}
              className="text-blue-700 font-semibold hover:underline"
            >
              Criar Campanha de Disparo →
            </button>
          </div>
        </div>

        {/* Queues & Distribution (4 cols) */}
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Filas & Setores</h3>
            <p className="text-xs text-slate-500">Distribuição das conversas ativas</p>
          </div>

          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-blue-600"></span>
                  Comercial & Matrículas (CRM)
                </span>
                <span>{pct(queueCounts.comercial)}% ({queueCounts.comercial})</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct(queueCounts.comercial)}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-600"></span>
                  Recepção & Aulas Coletivas
                </span>
                <span>{pct(queueCounts.recepcao)}% ({queueCounts.recepcao})</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct(queueCounts.recepcao)}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-600"></span>
                  Financeiro & Cobrança (PIX)
                </span>
                <span>{pct(queueCounts.financeiro)}% ({queueCounts.financeiro})</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-amber-600 rounded-full" style={{ width: `${pct(queueCounts.financeiro)}%` }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-purple-600"></span>
                  Atendimento Geral
                </span>
                <span>{pct(queueCounts.geral)}% ({queueCounts.geral})</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-purple-600 rounded-full" style={{ width: `${pct(queueCounts.geral)}%` }}></div>
              </div>
            </div>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="font-bold text-slate-800 flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5 text-blue-700" />
              Automação de Atendimento
            </div>
            <p className="text-[11px] leading-relaxed">
              <strong>{activeChatsCount}</strong> conversa(s) ativa(s) atualmente no painel.
            </p>
          </div>
        </div>
      </div>

      {/* Agents Performance Table & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Equipe de Atendentes</h3>
              <p className="text-xs text-slate-500">Métricas por atendente conectado na unidade</p>
            </div>
            <button
              onClick={() => onNavigateSubTab('conexoes')}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Configurar Conexões →
            </button>
          </div>

          <div className="overflow-x-auto mt-3">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-2.5 font-bold">Atendente</th>
                  <th className="py-2.5 font-bold">Setor</th>
                  <th className="py-2.5 font-bold">Status</th>
                  <th className="py-2.5 font-bold">Em Aberto</th>
                  <th className="py-2.5 font-bold">Finalizados</th>
                  <th className="py-2.5 font-bold">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {WHATSAPP_AGENTS.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-xs text-slate-400">
                      Nenhum atendente conectado nesta unidade.
                    </td>
                  </tr>
                ) : (
                  WHATSAPP_AGENTS.map((agent) => (
                    <tr key={agent.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 font-semibold text-slate-900 flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center font-bold text-[11px] text-slate-700">
                          {agent.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                        </div>
                        <span>{agent.name}</span>
                      </td>
                      <td className="py-3 text-slate-600">{agent.role}</td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span> Online
                        </span>
                      </td>
                      <td className="py-3 font-bold text-slate-900">{agent.activeChats}</td>
                      <td className="py-3 font-medium text-slate-500">0</td>
                      <td className="py-3">
                        <button
                          onClick={() => onNavigateSubTab('atendimento')}
                          className="text-blue-700 font-semibold hover:underline"
                        >
                          Ver Chats
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Ações Rápidas de Atendimento</h3>
          <div className="space-y-2">
            <button
              onClick={() => onNavigateSubTab('atendimento')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900">Atendimento ao Vivo</div>
                  <div className="text-[11px] text-slate-500">Responder leads e alunos no chat</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigateSubTab('kanban')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-blue-50 text-blue-600">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900">CRM Kanban WhatsApp</div>
                  <div className="text-[11px] text-slate-500">Pipeline visual de vendas</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigateSubTab('disparos')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                  <Zap className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900">Disparador em Massa</div>
                  <div className="text-[11px] text-slate-500">Envio de campanhas com delay anti-ban</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </button>

            <button
              onClick={() => onNavigateSubTab('chatbot')}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 transition-all text-left"
            >
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-lg bg-purple-50 text-purple-600">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-xs font-bold text-slate-900">Robô & IA</div>
                  <div className="text-[11px] text-slate-500">Ajustar prompts e fluxos do bot</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
