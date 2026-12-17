import { useCallback, useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ControlDock, type DockTab } from './components/ControlDock';
import { StationDrawer } from './components/StationDrawer';
import {
  ESTACOES_OPERACIONAIS,
  type PipelineStageId,
  type StationStatus,
} from './data/operationsData';
import { IndustrialMachineScene } from './three/IndustrialMachineScene';

interface PersistedOpsState {
  statuses: Record<string, StationStatus>;
  activeSteps: Record<string, number>;
  nextSteps: Record<string, string>;
}

const STORAGE_KEY = 'usina-operacional-state-v1';

function buildInitialOpsState(): PersistedOpsState {
  const statuses: Record<string, StationStatus> = {};
  const activeSteps: Record<string, number> = {};
  const nextSteps: Record<string, string> = {};

  for (const st of ESTACOES_OPERACIONAIS) {
    statuses[st.id] = st.statusPadrao;
    activeSteps[st.id] = 0;
    nextSteps[st.id] = st.proximoPassoPadrao;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedOpsState>;
      return {
        statuses: { ...statuses, ...(parsed.statuses ?? {}) },
        activeSteps: { ...activeSteps, ...(parsed.activeSteps ?? {}) },
        nextSteps: { ...nextSteps, ...(parsed.nextSteps ?? {}) },
      };
    }
  } catch {
    // ignore storage errors
  }

  return { statuses, activeSteps, nextSteps };
}

export default function App() {
  const [opsState, setOpsState] = useState<PersistedOpsState>(buildInitialOpsState);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [activePipelineStage, setActivePipelineStage] = useState<PipelineStageId | null>(null);
  const [dockTab, setDockTab] = useState<DockTab>('estacoes');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );
  const [conveyorRunning, setConveyorRunning] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(opsState));
    } catch {
      // ignore quota/private mode errors
    }
  }, [opsState]);

  const handleSelectStation = useCallback((stationId: string) => {
    setSelectedStationId(stationId);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedStationId(null);
  }, []);

  const handleChangeStatus = useCallback((stationId: string, status: StationStatus) => {
    setOpsState((prev) => ({
      ...prev,
      statuses: { ...prev.statuses, [stationId]: status },
    }));
  }, []);

  const handleChangeActiveStep = useCallback((stationId: string, index: number) => {
    setOpsState((prev) => ({
      ...prev,
      activeSteps: { ...prev.activeSteps, [stationId]: index },
    }));
  }, []);

  const handleChangeNextStep = useCallback((stationId: string, text: string) => {
    setOpsState((prev) => ({
      ...prev,
      nextSteps: { ...prev.nextSteps, [stationId]: text },
    }));
  }, []);

  const handleOpenDockTab = (tab: DockTab) => {
    setDockTab(tab);
    setDockCollapsed(false);
  };

  const handleResetView = () => {
    setSelectedStationId(null);
    setActivePipelineStage(null);
    setResetSignal((n) => n + 1);
  };

  const selectedStation =
    ESTACOES_OPERACIONAIS.find((s) => s.id === selectedStationId) ?? null;

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#070B0E] text-slate-100">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-slate-800/80 bg-[#080C10]/95 px-4 md:h-14 md:gap-8 md:px-6">
        <a
          href="#topo"
          onClick={(e) => {
            e.preventDefault();
            handleResetView();
          }}
          className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 md:text-lg"
        >
          Usina Operacional
        </a>

        <nav
          aria-label="Seções operacionais"
          className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
        >
          <button
            type="button"
            onClick={() => handleOpenDockTab('estacoes')}
            className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              !dockCollapsed && dockTab === 'estacoes' ? 'text-amber-400' : ''
            }`}
          >
            Estações
          </button>
          <button
            type="button"
            onClick={() => handleOpenDockTab('pipeline')}
            className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 ${
              !dockCollapsed && dockTab === 'pipeline' ? 'text-teal-400' : ''
            }`}
          >
            Pipeline Geral
          </button>
          <button
            type="button"
            onClick={() => handleOpenDockTab('rotina')}
            className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              !dockCollapsed && dockTab === 'rotina' ? 'text-amber-400' : ''
            }`}
          >
            Rotina e Monitores
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={handleResetView}
            className="flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-800 bg-[#10171D] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/60 hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 md:px-4"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-400" />
            <span>Resetar vista</span>
          </button>
        </div>
      </header>

      {/* Main 3D Machine Viewport */}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        <IndustrialMachineScene
          selectedStationId={selectedStationId}
          onSelectStation={handleSelectStation}
          activePipelineStage={activePipelineStage}
          stationStatuses={opsState.statuses}
          conveyorRunning={conveyorRunning}
          resetSignal={resetSignal}
          hudHidden={false}
        />

        {/* Subtle Non-Occluding Operational Summary Overlay (Top-Left) */}
        <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[calc(100vw-24px)] space-y-1 md:left-6 md:top-5 md:max-w-xl">
          <p className="text-xs font-medium text-slate-300">
            Arraste para girar as estações · Clique em um módulo para abrir passos e status
          </p>
          <div className="hidden flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 sm:flex">
            <span className="font-semibold text-teal-400">Pipeline</span>
            <span>Conteúdo → Post → Comentário → Lead → Checkout → Venda</span>
          </div>
          <div className="hidden flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-400 sm:flex">
            <span className="font-semibold text-amber-400">Rotina</span>
            <span className="font-mono-tech">08:44 Relatório</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tech">09h / 15h / 20h</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tech">Monitores a cada 10 min</span>
          </div>
        </div>

        {/* Lateral Station Detail Drawer */}
        <StationDrawer
          station={selectedStation}
          status={
            selectedStation
              ? opsState.statuses[selectedStation.id] || selectedStation.statusPadrao
              : 'operando'
          }
          activeStepIndex={
            selectedStation ? opsState.activeSteps[selectedStation.id] ?? 0 : 0
          }
          nextStepText={
            selectedStation
              ? opsState.nextSteps[selectedStation.id] ?? selectedStation.proximoPassoPadrao
              : ''
          }
          onClose={handleCloseDrawer}
          onSelectStation={handleSelectStation}
          onChangeStatus={handleChangeStatus}
          onChangeActiveStep={handleChangeActiveStep}
          onChangeNextStep={handleChangeNextStep}
        />

        {/* Collapsible Bottom Control Dock */}
        <ControlDock
          activeTab={dockTab}
          onChangeTab={setDockTab}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          selectedStationId={selectedStationId}
          onSelectStation={handleSelectStation}
          activePipelineStage={activePipelineStage}
          onSelectPipelineStage={setActivePipelineStage}
          stationStatuses={opsState.statuses}
          conveyorRunning={conveyorRunning}
          onToggleConveyor={() => setConveyorRunning((r) => !r)}
          drawerOpen={selectedStation !== null}
        />
      </main>
    </div>
  );
}
