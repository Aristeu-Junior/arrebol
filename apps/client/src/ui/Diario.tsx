import { type CSSProperties, useState } from "react";
import { type Bolsa, cumprido, destinoDe, emAndamento, morador, type NomeDeObjetivo, NOMES_DE_MORADOR, NOMES_DE_OBJETIVO, objetivo, OBJETIVOS_POR_PONTA, progresso } from "@arrebol/shared";
import { Fechar } from "./Fechar.tsx";
import { Premio } from "./Prosa.tsx";
import { Rosto } from "./Rosto.tsx";

/** O que os moradores pediram, o que já foi feito e quanto falta para a próxima ponta do floco. */
export function Diario({ bolsa, seguindo, aoSeguir, aoFechar }: { bolsa: Bolsa; seguindo: NomeDeObjetivo | null; aoSeguir: (qual: NomeDeObjetivo) => void; aoFechar: () => void }) {
  const [aba, setAba] = useState<"andamento" | "cumpridos">("andamento");
  const andando = emAndamento(bolsa);
  const cumpridos = bolsa.feitos.length;
  const proxima = OBJETIVOS_POR_PONTA.find((n) => n > cumpridos);
  return (
    <aside className="painel painel-largo diario" aria-label="Diário">
      <header>
        <h2>Diário</h2>
        <span className="quieto">
          {cumpridos} de {NOMES_DE_OBJETIVO.length}
        </span>
        <Fechar ao={aoFechar} />
      </header>
      <div className="abas" role="tablist" aria-label="Partes do diário">
        <button type="button" role="tab" aria-selected={aba === "andamento"} onClick={() => setAba("andamento")}>
          Em andamento
        </button>
        <button type="button" role="tab" aria-selected={aba === "cumpridos"} onClick={() => setAba("cumpridos")}>
          Cumpridos
        </button>
      </div>
      <div className="painel-corpo" role="tabpanel">
        {aba === "andamento" ? (
          <>
            {proxima !== undefined && (
              <p className="diario-confianca">
                Confiança dos moradores: {cumpridos} de {proxima} para abrir mais uma ponta das Habilidades.
                <span className="barra" style={{ "--parte": `${(cumpridos / proxima) * 100}%`, "--cor": "#8fe388" } as CSSProperties} />
              </p>
            )}
            {andando.length === 0 && <p className="quieto">Nada por agora. Quem tem algo a pedir fica com um sinal amarelo sobre a cabeça.</p>}
            <ul className="objetivos">
              {andando.map((nome) => {
                const { feito, de } = progresso(bolsa, nome);
                const o = objetivo(nome);
                const pronto = cumprido(bolsa, nome) && o.meta.tipo !== "falar";
                return (
                  <li key={nome}>
                    <button type="button" aria-pressed={nome === seguindo} onClick={() => aoSeguir(nome)}>
                      <Rosto aparencia={morador(o.para).aparencia} />
                      <span className="objetivo-texto">
                        <strong>{o.nome}</strong>
                        <span>{pronto ? `Volte a falar com ${morador(o.para).nome}.` : `${o.resumo}.`}</span>
                        <span className="quieto">{destinoDe(bolsa, nome).nome}</span>
                        {de > 1 && (
                          <span className="barra" data-conta={`${feito} de ${de}`} style={{ "--parte": `${(feito / de) * 100}%`, "--cor": pronto ? "#8fe388" : "#e6ac45" } as CSSProperties} />
                        )}
                        <Premio de={nome} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            {cumpridos === 0 && <p className="quieto">As páginas ainda estão em branco.</p>}
            {NOMES_DE_MORADOR.map((quem) => {
              const dele = bolsa.feitos.filter((nome) => objetivo(nome).para === quem);
              return (
                dele.length > 0 && (
                  <section key={quem} className="cumpridos">
                    <Rosto aparencia={morador(quem).aparencia} />
                    <div>
                      <h3>{morador(quem).nome}</h3>
                      <p>{dele.map((nome) => objetivo(nome).nome).join(" · ")}</p>
                    </div>
                  </section>
                )
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
}
