import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";

/** Envia um formulário mostrando a espera e o motivo de uma recusa. */
export function useEnvio(fazer: () => Promise<void>) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const enviar = async (evento?: FormEvent) => {
    evento?.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      await fazer();
    } catch (motivo) {
      setErro((motivo as Error).message);
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, erro, enviar, limparErro: () => setErro(null) };
}

export const Falha = ({ erro }: { erro: string | null }) =>
  erro ? (
    <p className="falha" role="alert">
      {erro}
    </p>
  ) : null;

/** Janela no meio da tela inicial. Sem `aoFechar`, a pessoa precisa responder. */
export function Porta({ titulo, aoFechar, children }: { titulo: string; aoFechar?: () => void; children: ReactNode }) {
  const janela = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // A janela nativa já prende o foco e devolve para o botão certo ao fechar.
    janela.current?.showModal();
  }, []);
  return (
    <dialog
      ref={janela}
      className="painel porta"
      aria-label={titulo}
      onCancel={(evento) => {
        evento.preventDefault();
        aoFechar?.();
      }}
    >
      <header>
        <h2>{titulo}</h2>
        {aoFechar && (
          <button type="button" className="fechar" onClick={aoFechar}>
            Fechar
          </button>
        )}
      </header>
      <div className="painel-corpo">{children}</div>
    </dialog>
  );
}
