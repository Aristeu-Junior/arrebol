import { useState } from "react";
import { type Aparencia, type Bolsa, type Ficha, item, type NomeDeItem, NOMES_DE_ITEM, type Troca } from "@arrebol/shared";
import { Equipamento } from "./Equipamento.tsx";
import { IconeDeItem, IconeDeMoeda } from "./Icone.tsx";
import { Fechar } from "./Fechar.tsx";

/** O que a pessoa veste e carrega. */
const ABAS = { equipamento: "Equipamento", itens: "Itens" } as const;
type Aba = keyof typeof ABAS;
/** A última aba aberta continua aberta na próxima vez. */
let ultima: Aba = "equipamento";

export function Mochila({ aparencia, bolsa, ficha, aoTrocar, aoUsar, aoFechar }: {
  aparencia: Aparencia;
  bolsa: Bolsa;
  ficha: Ficha;
  aoTrocar: (troca: Troca) => void;
  aoUsar: (qual: NomeDeItem) => void;
  aoFechar: () => void;
}) {
  const [aba, setAba] = useState<Aba>(ultima);
  const abrir = (nova: Aba) => {
    ultima = nova;
    setAba(nova);
  };
  const coisas = NOMES_DE_ITEM.filter((n) => (bolsa.itens[n] ?? 0) > 0);
  return (
    <aside className="painel painel-largo mochila" aria-label="Mochila">
      <header>
        <h2>Mochila</h2>
        <span className="ouro">
          <IconeDeMoeda /> {bolsa.ouro}
        </span>
        <Fechar ao={aoFechar} />
      </header>
      <div className="abas" role="tablist" aria-label="Partes da mochila">
        {(Object.keys(ABAS) as Aba[]).map((nome) => (
          <button key={nome} type="button" role="tab" aria-selected={aba === nome} onClick={() => abrir(nome)}>
            {ABAS[nome]}
          </button>
        ))}
      </div>
      <div className="painel-corpo" role="tabpanel" aria-label={ABAS[aba]}>
        {aba === "equipamento" && <Equipamento aparencia={aparencia} bolsa={bolsa} ficha={ficha} aoTrocar={aoTrocar} />}
        {aba === "itens" && <>
        {coisas.length === 0 && <p className="quieto">Vazia. A feira fica em volta da praça.</p>}
        <ul className="balcao">
          {coisas.map((nome) => {
            const { nome: titulo, descricao, uso } = item(nome);
            return (
              <li key={nome}>
                <IconeDeItem item={nome} />
                <div>
                  <strong>
                    {titulo} <span className="quieto">× {bolsa.itens[nome]}</span>
                  </strong>
                  <p>{descricao}</p>
                </div>
                {uso && (
                  <button type="button" aria-label={`Usar ${titulo}`} onClick={() => aoUsar(nome)}>
                    Usar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        </>}
      </div>
    </aside>
  );
}
