"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { isAuthenticated } from "@/lib/auth/session";

const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=br.cefethub.acme";

type DeviceKind = "android" | "ios" | "other";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function detectDevice(): DeviceKind {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return "ios";
  if (/android/.test(ua)) return "android";
  return "other";
}

function GooglePlayIcon() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="app-dl-play-svg"
    >
      <path
        d="M3.609 1.814L13.792 12 3.61 22.186a.996.996 0 0 1-.61-.92V2.734a1 1 0 0 1 .609-.92z"
        fill="#00D2FF"
      />
      <path
        d="M17.207 8.585L13.792 12l3.415 3.415 3.854-2.193a1.4 1.4 0 0 0 0-2.444l-3.854-2.193z"
        fill="#FFCE00"
      />
      <path
        d="M3.609 1.814L13.792 12l3.415-3.415L5.217 1.766a1.15 1.15 0 0 0-1.608.048z"
        fill="#00F076"
      />
      <path
        d="M17.207 15.415L13.792 12 3.609 22.186a1.15 1.15 0 0 0 1.608.048l11.99-6.819z"
        fill="#F63448"
      />
    </svg>
  );
}

function IosShareIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12" />
      <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
      <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
    </svg>
  );
}

function ThreeDotsIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      <circle cx="12" cy="5.5" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="12" cy="18.5" r="1.75" />
    </svg>
  );
}

function StepItem({
  number,
  title,
  description,
}: {
  number: number;
  title: string;
  description: string;
}) {
  return (
    <li className="app-dl-step">
      <span className="app-dl-step-num" aria-hidden="true">
        {number}
      </span>
      <div className="app-dl-step-body">
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
    </li>
  );
}

function AndroidSection({
  isCurrentDevice,
  installPrompt,
  onInstallClick,
}: {
  isCurrentDevice: boolean;
  installPrompt: BeforeInstallPromptEvent | null;
  onInstallClick: () => void;
}) {
  return (
    <section
      className="app-dl-page-card app-dl-section"
      aria-labelledby="dl-android-title"
    >
      <div className="app-dl-pill-row">
        <span className="app-dl-pill">
          <Icon name="smartphone" size={12} />
          Android
        </span>
        {isCurrentDevice ? (
          <span className="app-dl-pill app-dl-pill--device">Seu aparelho</span>
        ) : null}
      </div>

      <h2 id="dl-android-title" className="app-dl-section-title">
        No Android
      </h2>

      <a
        href={PLAY_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="app-dl-play-cta"
      >
        <span className="app-dl-play-icon">
          <GooglePlayIcon />
        </span>
        <span className="app-dl-play-copy">
          <strong>Baixar na Google Play</strong>
          <span>App oficial Android com notificações push e agenda</span>
        </span>
        <span className="app-dl-play-arrow" aria-hidden="true">
          <Icon name="chevron-right" size={18} />
        </span>
      </a>

      <div className="app-dl-divider" role="separator">
        <span>ou adicione pelo navegador</span>
      </div>

      <p className="app-dl-section-lead">
        No Chrome (e na maioria dos navegadores Android) a opção fica no menu de
        três pontos.
      </p>

      {installPrompt ? (
        <button
          type="button"
          className="btn-gold app-dl-page-cta"
          onClick={onInstallClick}
        >
          <Icon name="download" size={17} />
          Adicionar à tela inicial agora
        </button>
      ) : null}

      <div className="app-dl-tip">
        <span className="app-dl-tip-icon" aria-hidden="true">
          <ThreeDotsIcon />
        </span>
        <p>
          Os três pontinhos ficam no canto superior direito do Chrome, ao lado
          da barra de endereço.
        </p>
      </div>

      <ol className="app-dl-steps">
        <StepItem
          number={1}
          title="Abra o ACME HUB no Chrome"
          description="Espere a tela do app carregar por completo."
        />
        <StepItem
          number={2}
          title="Toque no menu de três pontos"
          description="No canto superior direito da tela."
        />
        <StepItem
          number={3}
          title='Escolha "Adicionar à tela inicial" ou "Instalar app"'
          description="Dependendo da versão do Chrome, a opção tem um desses dois nomes. As duas fazem a mesma coisa."
        />
        <StepItem
          number={4}
          title='Confirme em "Adicionar"'
          description='Pode manter o nome "ACME HUB". O ícone aparece na sua tela inicial (ou na gaveta de apps) na mesma hora.'
        />
      </ol>
    </section>
  );
}

function IosSection({ isCurrentDevice }: { isCurrentDevice: boolean }) {
  return (
    <section
      className="app-dl-page-card app-dl-section"
      aria-labelledby="dl-ios-title"
    >
      <div className="app-dl-pill-row">
        <span className="app-dl-pill">
          <Icon name="smartphone" size={12} />
          iPhone
        </span>
        {isCurrentDevice ? (
          <span className="app-dl-pill app-dl-pill--device">Seu aparelho</span>
        ) : null}
      </div>

      <h2 id="dl-ios-title" className="app-dl-section-title">
        No iPhone, use o Safari
      </h2>

      <p className="app-dl-section-lead">
        No iPhone, a forma que sempre funciona é pelo Safari. Se você abriu este
        site em outro navegador, toque em compartilhar e escolha{" "}
        <strong>&ldquo;Abrir no Safari&rdquo;</strong> primeiro.
      </p>

      <div className="app-dl-tip">
        <span className="app-dl-tip-icon" aria-hidden="true">
          <IosShareIcon />
        </span>
        <p>
          No Safari, o botão Compartilhar é o quadrado com uma seta para cima,
          na barra de baixo da tela.
        </p>
      </div>

      <ol className="app-dl-steps">
        <StepItem
          number={1}
          title="Abra o ACME HUB no Safari"
          description="Digite o endereço no Safari e espere a tela do app carregar por completo."
        />
        <StepItem
          number={2}
          title="Toque no botão Compartilhar"
          description="O quadrado com uma seta para cima, na barra de baixo."
        />
        <StepItem
          number={3}
          title='Escolha "Adicionar à Tela de Início"'
          description='Role a lista de opções para baixo. Se não achar, role até o fim, toque em "Editar Ações" e ative "Adicionar à Tela de Início".'
        />
        <StepItem
          number={4}
          title='Confirme em "Adicionar"'
          description='Pode manter o nome "ACME HUB". O ícone aparece na sua tela inicial na mesma hora.'
        />
      </ol>
    </section>
  );
}

/**
 * Página pública de instalação/download — Play Store (Android) + guia PWA (Android e iPhone).
 */
export function DownloadPageClient() {
  const [device, setDevice] = useState<DeviceKind>("other");
  const [loggedIn, setLoggedIn] = useState(false);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    setDevice(detectDevice());
    setLoggedIn(isAuthenticated());

    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstallClick = () => {
    if (!installPrompt) return;
    void installPrompt.prompt().then(async () => {
      try {
        await installPrompt.userChoice;
      } finally {
        setInstallPrompt(null);
      }
    });
  };

  return (
    <div className="app-dl-page">
      <div className="app-dl-stack">
        <Link href={loggedIn ? "/" : "/login"} className="app-dl-top-back">
          <Icon name="chevron-left" size={16} />
          {loggedIn ? "Voltar ao app" : "Voltar ao login"}
        </Link>

        <header className="app-dl-page-card app-dl-hero">
          <span className="app-dl-icon-tile" aria-hidden="true">
            <Icon name="download" size={24} />
          </span>
          <span className="app-dl-pill">Atalho na tela inicial</span>
          <h1>Deixe o ACME HUB na tela inicial do seu celular.</h1>
          <p className="app-dl-page-lead">
            Em poucos toques você instala o app ou adiciona o ícone na tela
            inicial em tela cheia, sem digitar endereço. É o mesmo app: seu
            login, suas matérias e todo o seu histórico continuam exatamente
            como estão.
          </p>
        </header>

        {device === "ios" ? (
          <>
            <IosSection isCurrentDevice />
            <AndroidSection
              isCurrentDevice={false}
              installPrompt={installPrompt}
              onInstallClick={handleInstallClick}
            />
          </>
        ) : (
          <>
            <AndroidSection
              isCurrentDevice={device === "android"}
              installPrompt={installPrompt}
              onInstallClick={handleInstallClick}
            />
            <IosSection isCurrentDevice={false} />
          </>
        )}
      </div>
    </div>
  );
}
