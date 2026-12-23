import { type CSSProperties, useState } from "react";
import { ARVORES, caminhoPrincipal, type Ficha, habilidade, NIVEL_MAXIMO, type NomeDeHabilidade, type Talento, TALENTOS_POR_CAMINHO, talentosLivres } from "@arrebol/shared";
import { emTexto } from "../arte/elementos.ts";
import type { NomeDeIcone } from "../arte/icones.ts";
import { Icone } from "./Icone.tsx";

/** O talento mostra a habilidade que abre ou muda; sem nenhuma, uma estrela. */
const iconeDe = ({ abre, muda }: Talento): NomeDeIcone => abre ?? (Object.keys(muda ?? {})[0] as NomeDeHabilidade | undefined) ?? "talento";

function saldo(livres: number, nivel: number) {
  if (livres > 0) return livres === 1 ? "1 talento para usar" : `${livres} talentos para usar`;
  return nivel >= NIVEL_MAXIMO ? "Todos os talentos usados" : `Mais um talento no nível ${nivel + 1}`;
}

export function Arvore({ ficha, aoAprender, aoEsquecer, aoLevarParaBarra }: {
  ficha: Ficha;
  aoAprender: (caminho: number) => void;
  aoEsquecer: () => void;
  aoLevarParaBarra: () => void;
}) {
  const { classe, caminhos, nivel, barra } = ficha;
  const livres = talentosLivres(ficha);
  const [aberto, setAberto] = useState<number>(caminhoPrincipal(caminhos) ?? 0);
  const caminho = ARVORES[classe][aberto] ?? ARVORES[classe][0];
  const andado = caminhos[aberto] ?? 0;
  return (
    <>
      <div className="caminhos" role="tablist" aria-label="Caminhos">
        {ARVORES[classe].map(({ nome, cor }, i) => (
          <button key={nome} type="button" role="tab" aria-selected={i === aberto} style={{ "--cor": emTexto(cor) } as CSSProperties} onClick={() => setAberto(i)}>
            {nome}
            <span className="passos" role="img" aria-label={`${caminhos[i]} de ${TALENTOS_POR_CAMINHO}`}>
              {Array.from({ length: TALENTOS_POR_CAMINHO }, (_, k) => (
                <i key={k} data-feito={k < (caminhos[i] ?? 0)} />
              ))}
            </span>
          </button>
        ))}
      </div>
      <p className="caminho-resumo">
        {caminho.resumo} <span className={livres > 0 ? "livres" : "quieto"}>{saldo(livres, nivel)}</span>
      </p>
      <ol className="talentos" style={{ "--cor": emTexto(caminho.cor) } as CSSProperties} aria-label={caminho.nome}>
        {caminho.talentos.map((talento, i) => {
          const estado = i < andado ? "feito" : i === andado ? "proximo" : "longe";
          return (
            <li key={talento.nome} data-estado={estado}>
              <Icone nome={iconeDe(talento)} />
              <div>
                <strong>{talento.nome}</strong>
                {talento.abre && <span className="selo">Nova habilidade</span>}
                <p>{talento.descricao}</p>
                {estado === "feito" && talento.abre && !barra.includes(talento.abre) && (
                  <button type="button" className="simples" onClick={aoLevarParaBarra}>
                    Pôr {habilidade(talento.abre).nome} num botão
                  </button>
                )}
              </div>
              {estado === "proximo" && livres > 0 && (
                <button type="button" className="aprender" onClick={() => aoAprender(aberto)} aria-label={`Aprender ${talento.nome}`}>
                  Aprender
                </button>
              )}
            </li>
          );
        })}
      </ol>
      {caminhos.some((n) => n > 0) && (
        <button type="button" className="discreto" onClick={aoEsquecer}>
          Refazer a árvore, de graça, na vila
        </button>
      )}
    </>
  );
}
