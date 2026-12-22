import { type FormEvent, useEffect, useRef, useState } from "react";
import { TAMANHO_DA_FALA } from "@arrebol/shared";
import type { LinhaDaConversa } from "../jogo/estado.ts";

const TEMPO_DA_LINHA = 9000;

/** Conversa com quem está por perto. Fechada, mostra só as últimas falas, que somem sozinhas. */
export function Conversa({ linhas, aberta, aoAbrir, aoFalar }: {
  linhas: readonly LinhaDaConversa[];
  aberta: boolean;
  aoAbrir: (aberta: boolean) => void;
  aoFalar: (texto: string) => void;
}) {
  const [texto, setTexto] = useState("");
  const [lidaAte, setLidaAte] = useState(0);
  const caixa = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLOListElement>(null);
  const ultima = linhas.at(-1)?.numero ?? 0;

  useEffect(() => {
    if (ultima === 0) return;
    const relogio = setTimeout(() => setLidaAte((antes) => Math.max(antes, ultima)), TEMPO_DA_LINHA);
    return () => clearTimeout(relogio);
  }, [ultima]);

  useEffect(() => {
    if (aberta) caixa.current?.focus();
  }, [aberta]);

  // Rola até o fim quando chega fala nova ou a caixa abre.
  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight });
  }, [ultima, aberta]);

  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    if (texto.trim()) aoFalar(texto);
    setTexto("");
    aoAbrir(false);
  };

  const visiveis = aberta ? linhas : linhas.filter((l) => l.numero > lidaAte).slice(-5);
  return (
    <section className="conversa" data-aberta={aberta} aria-label="Conversa">
      <ol ref={lista} role="log" aria-live="polite">
        {visiveis.map((linha) => (
          <li key={linha.numero} data-tipo={linha.nome === null ? "recado" : linha.minha ? "minha" : "outra"}>
            {linha.nome !== null && <strong>{linha.nome}: </strong>}
            {linha.texto}
          </li>
        ))}
        {aberta && linhas.length === 0 && <li data-tipo="recado">Quem está por perto ouve o que você diz.</li>}
      </ol>
      {aberta && (
        <form onSubmit={enviar}>
          <input
            ref={caixa}
            value={texto}
            maxLength={TAMANHO_DA_FALA}
            placeholder="Diga algo"
            aria-label="Sua fala"
            autoComplete="off"
            enterKeyHint="send"
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") aoAbrir(false);
            }}
            // No toque, encostar em Falar tira o foco antes do clique: espera um pouco para não fechar cedo demais.
            onBlur={() => setTimeout(() => caixa.current && !texto.trim() && aoAbrir(false), 150)}
          />
          <button type="submit">Falar</button>
        </form>
      )}
    </section>
  );
}
