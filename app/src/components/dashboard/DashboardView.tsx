"use client";

import { useEffect, useState } from "react";
import { PageGrid } from "@/components/layout/PageGrid";
import { PageHeader } from "@/components/layout/PageHeader";
import { StatsRow } from "@/components/dashboard/StatsRow";
import { SubjectsGrid } from "@/components/dashboard/SubjectsGrid";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";
import { WeeklySchedulePreview } from "@/components/dashboard/WeeklySchedulePreview";
import { IntegrationProgress } from "@/components/dashboard/IntegrationProgress";
import { RuSaldoChip } from "@/components/dashboard/RuSaldoChip";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { DashboardStateCard } from "@/components/dashboard/DashboardStateCard";
import { useDashboard } from "@/hooks/useDashboard";
import { useSync } from "@/hooks/useSync";
import { getSession } from "@/lib/auth/session";
import { getInstituicaoConfig, getInstituicaoForCurso } from "@/lib/auth/account/institution-catalog";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia,";
  if (hour < 18) return "Boa tarde,";
  return "Boa noite,";
}

export function DashboardView() {
  const { data, loading, error, needsSync, refetch } = useDashboard();
  const sync = useSync();
  const [greeting, setGreeting] = useState("Olá,");

  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  if (loading) {
    return (
      <PageGrid>
        <DashboardSkeleton />
      </PageGrid>
    );
  }

  if (needsSync) {
    const session = getSession();
    const instituicao = session?.instituicaoId
      ? getInstituicaoConfig(session.instituicaoId)
      : getInstituicaoForCurso(session?.cursoId);

    if (sync.syncing) {
      return (
        <PageGrid>
          <DashboardStateCard
            title={`Sincronizando com o ${instituicao.portalLabel}…`}
            message={
              sync.stepLabel ||
              `Importando histórico, disciplinas e notas da ${instituicao.campusLabel}…`
            }
          />
        </PageGrid>
      );
    }

    if (instituicao.portalProvider === "lyceum") {
      return (
        <PageGrid>
          <DashboardStateCard
            title={`Sincronize com o ${instituicao.portalLabel}`}
            message={`Clique abaixo para importar seu histórico e disciplinas da ${instituicao.campusLabel} — ou abra o Mapa do Curso para marcar matérias concluídas.`}
            actionLabel={`Sincronizar com ${instituicao.portalLabel}`}
            onRetry={() =>
              void sync.startSync(undefined, {
                mode: "full",
                trigger: "first_login",
              })
            }
          />
        </PageGrid>
      );
    }

    return (
      <PageGrid>
        <DashboardStateCard
          title="Nenhum dado sincronizado"
          message={`Sincronize com o ${instituicao.portalLabel} para importar seu histórico, disciplinas e notas.`}
          actionLabel={`Sincronizar com ${instituicao.portalLabel}`}
          onRetry={() =>
            void sync.startSync(undefined, {
              mode: "full",
              trigger: "first_login",
            })
          }
        />
      </PageGrid>
    );
  }

  if (error || !data) {
    return (
      <PageGrid>
        <DashboardStateCard
          variant="error"
          title="Falha ao carregar"
          message={error ?? "Não foi possível carregar o dashboard."}
          actionLabel="Tentar novamente"
          onRetry={() => void refetch()}
        />
      </PageGrid>
    );
  }

  return (
    <PageGrid>
      <PageHeader
        eyebrow={`Semestre ${data.aluno.semestreAtual}`}
        title={greeting}
        highlight={data.aluno.nome}
        subtitle={`${data.aluno.curso} · ${data.instituicao?.campusLabel ?? "UFCIMG Divinópolis"}`}
        tutorial="dashboard"
        trailing={
          data.instituicao?.hasRu === false ? null : (
            <RuSaldoChip
              refeicoesDisponiveis={data.ru?.refeicoesDisponiveis ?? null}
            />
          )
        }
      />

      <div className="col-12">
        <StatsRow stats={data.stats} />
      </div>
      <div className="col-8">
        <UpcomingTasks tasks={data.tarefas} />
      </div>
      <div className="col-4">
        <IntegrationProgress integralizacao={data.integralizacao} />
      </div>
      <div className="col-12">
        <WeeklySchedulePreview />
      </div>
      <div className="col-12">
        <SubjectsGrid disciplinas={data.disciplinas} />
      </div>
    </PageGrid>
  );
}
