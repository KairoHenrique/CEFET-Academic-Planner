import Link from "next/link";

interface RegisterAccountExistsNoticeProps {
  portalLabel?: string;
}

export function RegisterAccountExistsNotice({
  portalLabel = "portal",
}: RegisterAccountExistsNoticeProps) {
  return (
    <div className="auth-account-exists" role="alert">
      <p className="auth-account-exists-title">Já existe conta neste curso</p>
      <p className="auth-account-exists-body">
        Entre com sua senha do {portalLabel} na aba Entrar para acessar o ACME HUB.
      </p>
      <Link href="/login" className="btn-gold auth-account-exists-link">
        Ir para login
      </Link>
    </div>
  );
}
