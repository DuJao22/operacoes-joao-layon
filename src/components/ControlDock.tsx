import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Clock,
  Layers,
  Pause,
  Play,
  Radio,
} from 'lucide-react';
import {
  ESTACOES_OPERACIONAIS,
  PIPELINE_GERAL,
  ROTINA_OPERACIONAL,
  STATUS_META,
  type PipelineStageId,
  type StationStatus,
} from '../data/operationsData';

export type DockTab = 'estacoes' | 'pipeline' | 'rotina';

interface ControlDockProps {
  activeTab: DockTab;
  onChangeTab: (tab: DockTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  activePipelineStage: PipelineStageId | null;
  onSelectPipelineStage: (stageId: PipelineStageId | null) => void;
  stationStatuses: Record<string, StationStatus>;
  conveyorRunning: boolean;
  onToggleConveyor: () => void;
  drawerOpen: boolean;
}

export function ControlDock({
  activeTab,
  onChangeTab,
  collapsed,
  onToggleCollapse,
  selectedStationId,
  onSelectStation,
  activePipelineStage,
  onSelectPipelineStage,
  stationStatuses,
  conveyorRunning,
  onToggleConveyor,
  drawerOpen,
}: ControlDockProps) {
  const selectedStageObj = PIPELINE_GERAL.find((s) => s.id === activePipelineStage) ?? null;

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center px-3 pb-3 transition-transform duration-200 md:px-6 md:pb-4 ${
        drawerOpen ? 'hidden md:flex md:pr-[444px] lg:pr-[472px]' : ''
      }`}
    >
      <div className="pointer-events-auto w-full max-w-[960px]">
        {/* Top bar of dock: Collapse toggle + Conveyor control + Tab switcher */}
        <div className="flex items-center justify-between gap-2 pb-1.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0C1217]/95 px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {collapsed ? (
                <>
                  <ChevronUp className="h-4 w-4 text-amber-400" />
                  <span className="whitespace-nowrap">Painel operacional</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4 text-amber-400" />
                  <span className="whitespace-nowrap">Recolher</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onToggleConveyor}
              aria-pressed={conveyorRunning}
              className="hidden min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0C1217]/95 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:flex"
            >
              {conveyorRunning ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-teal-400" />
                  <span className="whitespace-nowrap">Pausar esteira</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-amber-400" />
                  <span className="whitespace-nowrap">Ligar esteira</span>
                </>
              )}
            </button>
          </div>

          <div
            role="tablist"
            aria-label="Modos do painel inferior"
            className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0C1217]/95 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!collapsed && activeTab === 'estacoes'}
              onClick={() => {
                if (collapsed) {
                  onChangeTab('estacoes');
                  onToggleCollapse();
                } else if (activeTab === 'estacoes') {
                  onToggleCollapse();
                } else {
                  onChangeTab('estacoes');
                }
              }}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                !collapsed && activeTab === 'estacoes'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5 hidden sm:block" />
              <span>Estações</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!collapsed && activeTab === 'pipeline'}
              onClick={() => {
                if (collapsed) {
                  onChangeTab('pipeline');
                  onToggleCollapse();
                } else if (activeTab === 'pipeline') {
                  onToggleCollapse();
                } else {
                  onChangeTab('pipeline');
                }
              }}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                !collapsed && activeTab === 'pipeline'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ArrowRight className="h-3.5 w-3.5 hidden sm:block" />
              <span>Pipeline</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!collapsed && activeTab === 'rotina'}
              onClick={() => {
                if (collapsed) {
                  onChangeTab('rotina');
                  onToggleCollapse();
                } else if (activeTab === 'rotina') {
                  onToggleCollapse();
                } else {
                  onChangeTab('rotina');
                }
              }}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                !collapsed && activeTab === 'rotina'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Clock className="h-3.5 w-3.5 hidden sm:block" />
              <span>Rotina</span>
            </button>
          </div>
        </div>

        {/* Main Dock Surface */}
        {!collapsed && (
          <div className="rounded-xl border border-slate-800 bg-[#0B1116]/95 p-2.5 shadow-2xl md:p-3">
            {activeTab === 'estacoes' && (
              <div className="no-scrollbar flex items-stretch gap-2 overflow-x-auto pb-0.5 md:grid md:grid-cols-6 md:overflow-visible md:pb-0">
                {ESTACOES_OPERACIONAIS.map((station) => {
                  const isSelected = selectedStationId === station.id;
                  const isAmber = station.accent === 'amber';
                  const st = stationStatuses[station.id] || station.statusPadrao;
                  const stMeta = STATUS_META[st];

                  return (
                    <button
                      key={station.id}
                      type="button"
                      onClick={() => onSelectStation(station.id)}
                      className={`flex min-h-[52px] min-w-[144px] shrink-0 flex-col justify-between rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 md:min-w-0 ${
                        isSelected
                          ? isAmber
                            ? 'border-amber-400 bg-amber-500/12'
                            : 'border-teal-400 bg-teal-500/12'
                          : 'border-slate-800/90 bg-[#10171E] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1.5">
                        <span
                          className={`font-mono-tech text-[11px] font-bold ${
                            isAmber ? 'text-amber-400' : 'text-teal-400'
                          }`}
                        >
                          {station.numero}
                        </span>
                        <span className={`truncate text-[10px] font-medium ${stMeta.corTexto}`}>
                          {stMeta.label}
                        </span>
                      </div>
                      <span className="font-display mt-1 truncate text-xs font-semibold text-slate-100">
                        {station.nomeCurto}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {activeTab === 'pipeline' && (
              <div className="space-y-2.5">
                <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5 md:grid md:grid-cols-6 md:gap-2 md:overflow-visible md:pb-0">
                  {PIPELINE_GERAL.map((stage, idx) => {
                    const isActive = activePipelineStage === stage.id;
                    return (
                      <button
                        key={stage.id}
                        type="button"
                        onClick={() => onSelectPipelineStage(isActive ? null : stage.id)}
                        className={`flex min-h-[48px] min-w-[126px] shrink-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 md:min-w-0 ${
                          isActive
                            ? 'border-teal-400 bg-teal-500/15 text-white'
                            : 'border-slate-800 bg-[#10171E] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="min-w-0">
                          <span className="font-mono-tech block text-[10px] text-teal-400">
                            {stage.ordem}
                          </span>
                          <span className="font-display block truncate text-xs font-semibold">
                            {stage.nome}
                          </span>
                        </div>
                        {idx < PIPELINE_GERAL.length - 1 && (
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-600" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1 border-t border-slate-800/80 pt-2 text-xs text-slate-300 sm:flex-row sm:items-center sm:justify-between">
                  {selectedStageObj ? (
                    <>
                      <p className="leading-snug text-slate-200">{selectedStageObj.descricao}</p>
                      <span className="shrink-0 text-[11px] font-medium text-teal-300">
                        Frentes: {selectedStageObj.frentesRelacionadas.join(' · ')}
                      </span>
                    </>
                  ) : (
                    <p className="text-slate-400">
                      Fluxo geral da esteira: Conteúdo → Post → Comentário → Lead → Checkout → Venda. Toque em uma etapa para destacar o pórtico na máquina 3D.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'rotina' && (
              <div className="no-scrollbar flex items-stretch gap-2 overflow-x-auto pb-0.5 md:grid md:grid-cols-5 md:overflow-visible md:pb-0">
                {ROTINA_OPERACIONAL.map((item) => {
                  const isAmber = item.accent === 'amber';
                  return (
                    <div
                      key={item.id}
                      className="flex min-w-[168px] shrink-0 flex-col justify-between rounded-lg border border-slate-800 bg-[#10171E] px-3 py-2.5 md:min-w-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-tech text-sm font-bold ${
                            isAmber ? 'text-amber-400' : 'text-teal-400'
                          }`}
                        >
                          {item.horario}
                        </span>
                        {item.tipo === 'monitor' && (
                          <Radio className="h-3.5 w-3.5 text-amber-400" />
                        )}
                      </div>
                      <p className="font-display mt-1 text-xs font-semibold text-white">
                        {item.titulo}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-slate-400">
                        {item.descricao}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
