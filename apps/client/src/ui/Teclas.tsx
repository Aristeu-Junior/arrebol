import { useEffect, useState, useSyncExternalStore } from "react";
import { ACOES, type AcaoDeTecla, guardarTeclas, LISTA_DE_ACOES, nomeDaTecla, PADRAO, recusaDaTecla, teclas, trocarTecla } from "../jogo/teclas.ts";

export function Teclas({ aoFechar }: { aoFechar: () => void }) {
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const [esperando, setEsperando] = useState<{ acao: AcaoDeTecla; lado: 0 | 1 } | null>(null);
  const [recusa, setRecusa] = useState<string | null>(null);

  useEffect(() => {
    if (!esperando) return;
    // Na captura, antes de qualquer outro: a tecla escolhida não pode também agir no jogo.
    const aoApertar = (evento: KeyboardEvent) => {
      evento.preventDefault();
      evento.stopImmediatePropagation();
      if (evento.code === "Escape") return setEsperando(null);
      const motivo = recusaDaTecla(evento.code);
      setRecusa(motivo);
      if (motivo) return;
      guardarTeclas(trocarTecla(teclas.ler(), esperando.acao, esperando.lado, evento.code));
      setEsperando(null);
    };
    window.addEventListener("keydown", aoApertar, true);
    return () => window.removeEventListener("keydown", aoApertar, true);
  }, [esperando]);

  return (
    <aside className="painel painel-largo" aria-label="Teclas">
      <header>
        <h2>Teclas</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <p className="quieto">Clique numa tecla e aperte a nova. Botão esquerdo bate ou anda; o direito usa a habilidade 1.</p>
        {recusa && (
          <p className="falha" role="alert">
            {recusa}
          </p>
        )}
        <ul className="teclas">
          {LISTA_DE_ACOES.map((acao) => (
            <li key={acao}>
              <span>{ACOES[acao].nome}</span>
              {([0, 1] as const).map((lado) => {
                const aqui = esperando?.acao === acao && esperando.lado === lado;
                const codigo = atuais[acao][lado];
                return (
                  <button
                    key={lado}
                    type="button"
                    aria-label={`${ACOES[acao].nome}, ${lado === 0 ? "principal" : "alternativa"}: ${codigo ? nomeDaTecla(codigo) : "nenhuma"}`}
                    aria-pressed={aqui}
                    onClick={() => {
                      setRecusa(null);
                      setEsperando(aqui ? null : { acao, lado });
                    }}
                  >
                    {aqui ? "..." : codigo ? nomeDaTecla(codigo) : "–"}
                  </button>
                );
              })}
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="simples"
          onClick={() => {
            setRecusa(null);
            guardarTeclas(PADRAO);
          }}
        >
          Voltar ao padrão
        </button>
        <p className="quieto">Se o Windows perguntar sobre teclas de aderência ao apertar Shift várias vezes, desligue esse atalho ou esquive com V.</p>
      </div>
    </aside>
  );
}
