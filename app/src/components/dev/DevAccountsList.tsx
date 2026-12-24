"use client";

import { useState, useMemo } from "react";
import type { DevAccountPublicView } from "@/lib/dev-panel/types";
import { DevSectionHeader } from "@/components/dev/DevSectionHeader";
import {
  formatDevDateTime,
  subscriptionStatusLabel,
} from "@/components/dev/dev-panel-formatters";
import { getInstituicaoConfig } from "@/lib/auth/account/institution-catalog";
import {
  isAppCursoId,
  resolveCursoLabel,
} from "@/lib/auth/account/curso-catalog";
import { Icon } from "@/components/ui/Icon";

interface DevAccountsListProps {
  accounts: DevAccountPublicView[];
  selectedAccountRef: string | null;
  onSelect: (accountRef: string) => void;
  search: string;
  onSearchChange: (value: string) => void;
  loading?: boolean;
  className?: string;
}

const COURSE_TABS = [
  { id: "eng-computacao", instituicaoId: "ufcimg-div", label: "UFCIMG · Computação" },
  { id: "eng-mecatronica", instituicaoId: "ufcimg-div", label: "UFCIMG · Mecatrônica" },
  { id: "design-moda", instituicaoId: "ufcimg-div", label: "UFCIMG · Moda" },
  { id: "uemg-eng-computacao", instituicaoId: "uemg-div", label: "UEMG · Computação" },
] as const;

function formatLastSync(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DevAccountsList({
  accounts,
  selectedAccountRef,
  onSelect,
  search,
  onSearchChange,
  loading = false,
  className = "col-7",
}: DevAccountsListProps) {
  const searchField = (
    <label className="dev-search-field">
      <Icon name="search" size={16} aria-hidden />
      <input
        type="search"
        className="form-input"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Buscar nome, CPF, e-mail ou matrícula…"
        aria-label="Buscar contas"
      />
    </label>
  );

  const [instituicaoFilter, setInstituicaoFilter] = useState<string>("all");
  const [cursoFilter, setCursoFilter] = useState<string>("all");

  const ufcimgCount = useMemo(
    () => accounts.filter((acc) => acc.instituicaoId === "ufcimg-div").length,
    [accounts]
  );
  const uemgCount = useMemo(
    () => accounts.filter((acc) => acc.instituicaoId === "uemg-div").length,
    [accounts]
  );

  const visibleCourseTabs = useMemo(() => {
    if (instituicaoFilter === "all") return COURSE_TABS;
    return COURSE_TABS.filter((tab) => tab.instituicaoId === instituicaoFilter);
  }, [instituicaoFilter]);

  const filteredAccounts = useMemo(() => {
    return accounts.filter((acc) => {
      if (instituicaoFilter !== "all" && acc.instituicaoId !== instituicaoFilter) {
        return false;
      }
      if (cursoFilter !== "all" && acc.cursoId !== cursoFilter) {
        return false;
      }
      return true;
    });
  }, [accounts, instituicaoFilter, cursoFilter]);

  const handleInstituicaoChange = (next: string) => {
    setInstituicaoFilter(next);
    setCursoFilter("all");
  };

  return (
    <section
      className={`card data-table-wrap dev-accounts-card ${className}`}
    >
      <DevSectionHeader
        icon="users"
        title="Contas & assinaturas"
        subtitle="Trial, plano e credencial do portal — clique para disparo individual."
        actions={searchField}
      />

      <div
        style={{
          padding: "0 24px",
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--border)",
          flexWrap: "wrap",
        }}
      >
        {[
          { id: "all", label: `Todas (${accounts.length})` },
          { id: "ufcimg-div", label: `UFCIMG (${ufcimgCount})` },
          { id: "uemg-div", label: `UEMG (${uemgCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleInstituicaoChange(tab.id)}
            style={{
              background: "none",
              border: "none",
              padding: "12px 16px",
              color:
                instituicaoFilter === tab.id
                  ? "var(--gold, #d4af37)"
                  : "var(--text-secondary, #9fb0c3)",
              borderBottom:
                instituicaoFilter === tab.id
                  ? "2px solid var(--gold, #d4af37)"
                  : "2px solid transparent",
              cursor: "pointer",
              fontWeight: instituicaoFilter === tab.id ? "bold" : "normal",
              fontSize: "0.875rem",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div
        style={{
          padding: "0 24px",
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--border)",
          marginBottom: "16px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setCursoFilter("all")}
          style={{
            background: "none",
            border: "none",
            padding: "10px 12px",
            color:
              cursoFilter === "all"
                ? "var(--gold, #d4af37)"
                : "var(--text-secondary, #9fb0c3)",
            borderBottom:
              cursoFilter === "all"
                ? "2px solid var(--gold, #d4af37)"
                : "2px solid transparent",
            cursor: "pointer",
            fontWeight: cursoFilter === "all" ? "bold" : "normal",
            fontSize: "0.8125rem",
          }}
        >
          Todos os cursos
        </button>
        {visibleCourseTabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCursoFilter(tab.id)}
            style={{
              background: "none",
              border: "none",
              padding: "10px 12px",
              color:
                cursoFilter === tab.id
                  ? "var(--gold, #d4af37)"
                  : "var(--text-secondary, #9fb0c3)",
              borderBottom:
                cursoFilter === tab.id
                  ? "2px solid var(--gold, #d4af37)"
                  : "2px solid transparent",
              cursor: "pointer",
              fontWeight: cursoFilter === tab.id ? "bold" : "normal",
              fontSize: "0.8125rem",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="dev-empty-state" role="status">
          Carregando contas…
        </p>
      ) : filteredAccounts.length === 0 ? (
        <p className="dev-empty-state">Nenhuma conta encontrada.</p>
      ) : (
        <table className="data-table dev-accounts-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Faculdade / Curso</th>
              <th>CPF</th>
              <th>Plano</th>
              <th>Status</th>
              <th>Expira</th>
              <th>Dias</th>
              <th>Credencial</th>
              <th>Último sync</th>
            </tr>
          </thead>
          <tbody>
            {filteredAccounts.map((account) => {
              const selected = selectedAccountRef === account.accountRef;
              const inst = getInstituicaoConfig(account.instituicaoId);

              return (
                <tr
                  key={account.accountRef}
                  className={`data-table-row-clickable ${
                    selected ? "dev-table-row--selected" : ""
                  }`}
                  tabIndex={0}
                  onClick={() => onSelect(account.accountRef)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(account.accountRef);
                    }
                  }}
                  aria-selected={selected}
                >
                  <td>
                    <span className="dev-table-name">{account.displayName}</span>
                    {account.email ? (
                      <span className="dev-table-meta">{account.email}</span>
                    ) : null}
                    {account.matricula ? (
                      <span className="dev-table-meta">
                        Matrícula {account.matricula}
                      </span>
                    ) : null}
                  </td>
                  <td>
                    <span className="dev-table-name">{inst.shortLabel}</span>
                    <span className="dev-table-meta">
                      {isAppCursoId(account.cursoId)
                        ? resolveCursoLabel(account.cursoId)
                        : account.cursoId}
                    </span>
                  </td>
                  <td>{account.cpfMasked}</td>
                  <td>{account.subscription?.planLabel ?? "—"}</td>
                  <td>
                    {account.subscription ? (
                      <span
                        className={`profile-plan-status profile-plan-status--${account.subscription.status}`}
                      >
                        {subscriptionStatusLabel(account.subscription.status)}
                      </span>
                    ) : (
                      <span className="enrollment-status-pill enrollment-status-pill--muted">
                        Sem registro
                      </span>
                    )}
                  </td>
                  <td>
                    {account.subscription
                      ? formatDevDateTime(account.subscription.expiresAt)
                      : "—"}
                  </td>
                  <td>
                    {account.subscription
                      ? account.subscription.daysRemaining
                      : "—"}
                  </td>
                  <td>
                    <span
                      className={`enrollment-status-pill ${
                        account.credentialSaved
                          ? "enrollment-status-pill--success"
                          : "enrollment-status-pill--muted"
                      }`}
                    >
                      {account.credentialSaved
                        ? `${inst.portalLabel} · Salva`
                        : "Ausente"}
                    </span>
                  </td>
                  <td>{formatLastSync(account.lastSyncAt)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
