import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  Edit3,
  Pause,
  Play,
  Sliders,
  X,
} from 'lucide-react';
import {
  ESTACOES_OPERACIONAIS,
  PIPELINE_GERAL,
  STATUS_META,
  type StationSpec,
  type StationStatus,
} from '../data/operationsData';

interface StationDrawerProps {
  station: StationSpec | null;
  status: StationStatus;
  activeStepIndex: number;
  nextStepText: string;
  onClose: () => void;
  onSelectStation: (stationId: string) => void;
  onChangeStatus: (stationId: string, status: StationStatus) => void;
  onChangeActiveStep: (stationId: string, index: number) => void;
  onChangeNextStep: (stationId: string, text: string) => void;
}

const STATUS_OPTIONS: { value: StationStatus; icon: typeof Play }[] = [
  { value: 'operando', icon: Play },
  { value: 'em_producao', icon: Clock },
  { value: 'ajuste', icon: Sliders },
  { value: 'pausada', icon: Pause },
];

export function StationDrawer({
  station,
  status,
  activeStepIndex,
  nextStepText,
  onClose,
  onSelectStation,
  onChangeStatus,
  onChangeActiveStep,
  onChangeNextStep,
}: StationDrawerProps) {
  const [editingNextStep, setEditingNextStep] = useState(false);
  const [draftNextStep, setDraftNextStep] = useState(nextStepText);

  useEffect(() => {
    setEditingNextStep(false);
    setDraftNextStep(nextStepText);
  }, [station?.id, nextStepText]);

  if (!station) return null;

  const currentIdx = ESTACOES_OPERACIONAIS.findIndex((s) => s.id === station.id);
  const prevStation =
    ESTACOES_OPERACIONAIS[(currentIdx - 1 + ESTACOES_OPERACIONAIS.length) % ESTACOES_OPERACIONAIS.length];
  const nextStation =
    ESTACOES_OPERACIONAIS[(currentIdx + 1) % ESTACOES_OPERACIONAIS.length];

  const isAmber = station.accent === 'amber';
  const statusMeta = STATUS_META[status];

  const handleSaveNextStep = () => {
    const trimmed = draftNextStep.trim();
    if (trimmed) {
      onChangeNextStep(station.id, trimmed);
    } else {
      setDraftNextStep(nextStepText);
    }
    setEditingNextStep(false);
  };

  return (
    <aside
      aria-label={`Detalhes da estação ${station.nome}`}
      className="fixed inset-x-0 bottom-0 z-30 flex max-h-[82dvh] flex-col rounded-t-2xl border-t border-slate-800 bg-[#0B1116]/96 shadow-2xl md:inset-y-0 md:left-auto md:right-0 md:top-14 md:max-h-none md:w-[420px] md:rounded-none md:border-l md:border-t-0 lg:w-[448px]"
    >
      {/* Mobile drag grabber */}
      <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
        <div className="h-1 w-10 rounded-full bg-slate-700" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-800/90 px-5 py-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span
              className={`font-mono-tech font-semibold ${
                isAmber ? 'text-amber-400' : 'text-teal-400'
              }`}
            >
              Estação {station.numero}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate text-slate-300">{station.canalOuPlataforma}</span>
          </div>
          <h2 className="font-display mt-1 text-xl font-bold tracking-tight text-white">
            {station.nome}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar painel da estação"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-[#101820] text-slate-300 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="industrial-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5">
        {/* Resumo e especificações */}
        <div>
          <p className="text-sm leading-relaxed text-slate-300">{station.resumo}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2.5">
            {station.especificacoes.map((spec) => (
              <div
                key={spec.label}
                className="rounded-lg border border-slate-800/90 bg-[#0F171E] px-3 py-2.5"
              >
                <dt className="text-[11px] font-medium text-slate-400">{spec.label}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-slate-100">{spec.valor}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Status Operacional */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              Status operacional
            </h3>
            <span className={`text-xs font-medium ${statusMeta.corTexto}`}>
              {statusMeta.label}
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {STATUS_OPTIONS.map((opt) => {
              const meta = STATUS_META[opt.value];
              const Icon = opt.icon;
              const isActive = status === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeStatus(station.id, opt.value)}
                  className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isActive
                      ? `${meta.corFundo} ${meta.corBorda} ${meta.corTexto}`
                      : 'border-slate-800 bg-[#0F171E] text-slate-400 hover:border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Processo em passos */}
        <div>
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-slate-200">
              Processo em passos
            </h3>
            <span className="font-mono-tech text-xs text-slate-400">
              Passo {activeStepIndex + 1}/{station.passos.length}
            </span>
          </div>

          <ol className="mt-3 space-y-2.5">
            {station.passos.map((passo, index) => {
              const isDone = index < activeStepIndex;
              const isCurrent = index === activeStepIndex;
              const pipelineInfo = PIPELINE_GERAL.find((p) => p.id === passo.estagioPipeline);

              return (
                <li key={passo.id}>
                  <button
                    type="button"
                    onClick={() => onChangeActiveStep(station.id, index)}
                    className={`flex w-full min-h-[48px] items-start gap-3 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isCurrent
                        ? isAmber
                          ? 'border-amber-500/60 bg-amber-500/10'
                          : 'border-teal-500/60 bg-teal-500/10'
                        : isDone
                          ? 'border-slate-800/80 bg-[#0E161C]/70'
                          : 'border-slate-800 bg-[#0F171E] hover:border-slate-700'
                    }`}
                  >
                    <span
                      className={`font-mono-tech mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                        isCurrent
                          ? isAmber
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-teal-400 text-slate-950'
                          : isDone
                            ? 'bg-teal-500/20 text-teal-300'
                            : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isDone ? <Check className="h-3.5 w-3.5" /> : `0${index + 1}`}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isCurrent ? 'text-white' : 'text-slate-200'
                          }`}
                        >
                          {passo.titulo}
                        </span>
                        {pipelineInfo && (
                          <span className="text-[11px] font-medium text-slate-400">
                            Etapa {pipelineInfo.nome}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {passo.descricao}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Próximo passo */}
        <div
          className={`rounded-xl border p-4 ${
            isAmber
              ? 'border-amber-500/35 bg-[#141510]'
              : 'border-teal-500/35 bg-[#0D1718]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ChevronRight
                className={`h-4 w-4 ${isAmber ? 'text-amber-400' : 'text-teal-400'}`}
              />
              <h3 className="font-display text-sm font-semibold text-white">
                Próximo passo
              </h3>
            </div>
            {!editingNextStep && (
              <button
                type="button"
                onClick={() => setEditingNextStep(true)}
                className="flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Editar</span>
              </button>
            )}
          </div>

          {editingNextStep ? (
            <div className="mt-3 space-y-2.5">
              <textarea
                value={draftNextStep}
                onChange={(e) => setDraftNextStep(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-slate-700 bg-[#080D11] p-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                placeholder="Descreva o próximo passo operacional..."
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDraftNextStep(nextStepText);
                    setEditingNextStep(false);
                  }}
                  className="min-h-[40px] rounded-lg border border-slate-700 px-3 text-xs font-medium text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveNextStep}
                  className="min-h-[40px] rounded-lg bg-amber-500 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-400"
                >
                  Salvar
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm leading-relaxed text-slate-200">{nextStepText}</p>
          )}
        </div>
      </div>

      {/* Footer Prev/Next Navigation */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-800/90 bg-[#090E13] px-5 py-3">
        <button
          type="button"
          onClick={() => onSelectStation(prevStation.id)}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#101820] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">{prevStation.numero} · {prevStation.nomeCurto}</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectStation(nextStation.id)}
          className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-slate-800 bg-[#101820] px-3 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <span className="truncate">{nextStation.numero} · {nextStation.nomeCurto}</span>
          <ArrowRight className="h-4 w-4 shrink-0" />
        </button>
      </div>
    </aside>
  );
}
