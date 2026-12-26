import { type CSSProperties, useState } from "react";
import {
  type Bolsa, CUSTO_NA_LOJA, type Ficha, fazerPeca, LUGARES, type Molde, moldeDe, moldesDe, type NomeDeMorador, type Peca, PECAS_NA_MOCHILA, type Pedido, podeUsar, precoDaPeca, RARIDADES, type Raridade,
} from "@arrebol/shared";
import { corDaRaridade } from "../arte/iconesDePeca.ts";
import { ehMelhor, FichaDaPeca } from "./Equipamento.tsx";
import { IconeDeMoeda, IconeDePeca } from "./Icone.tsx";

type SemQuem<P> = P extends { com: NomeDeMorador } ? Omit<P, "com"> : never;

/** Como a peça da feira sai: comum e no nível do molde. */
const daFeira = (m: Molde): Peca => fazerPeca(m, m.nivel, 0, () => 0);
const cor = (r: Raridade) => ({ "--raridade": corDaRaridade(r) }) as CSSProperties;

/** O balcão da ferreira: comprar as peças simples e vender as que se acha por aí. */
export function Forja({ bolsa, ficha, aoTratar }: { bolsa: Bolsa; ficha: Ficha; aoTratar: (pedido: SemQuem<Pedido>) => void }) {
  const [aba, setAba] = useState<"comprar" | "vender">("comprar");
  const [vista, setVista] = useState<string | null>(null);
  const [marcadas, setMarcadas] = useState<ReadonlySet<number>>(new Set());
  const ofertas = moldesDe("vila").filter((m) => podeUsar(ficha.classe, m));
  const vai = bolsa.pecas.filter((p) => marcadas.has(p.semente));
  const total = vai.reduce((t, p) => t + precoDaPeca(p), 0);
  const marcar = (semente: number) => setMarcadas((antes) => {
    const novas = new Set(antes);
    if (!novas.delete(semente)) novas.add(semente);
    return novas;
  });
  // O que quase nunca faz falta: comuns e incomuns que não são melhores que o que se veste.
  const sobras = bolsa.pecas.filter((p) => p.raridade <= 1 && !ehMelhor(p, ficha, bolsa.vestido)).map((p) => p.semente);
  const cheia = bolsa.pecas.length >= PECAS_NA_MOCHILA;
  return (
    <div className="forja">
      <div className="abas" role="tablist" aria-label="Armas e roupas">
        <button type="button" role="tab" aria-selected={aba === "comprar"} onClick={() => setAba("comprar")}>Comprar</button>
        <button type="button" role="tab" aria-selected={aba === "vender"} onClick={() => setAba("vender")}>Vender ({bolsa.pecas.length})</button>
      </div>
      {aba === "comprar" ? (
        <ul className="balcao" aria-label="Armas e roupas à venda">
          {ofertas.map((m) => {
            const peca = daFeira(m);
            const preco = precoDaPeca(peca) * CUSTO_NA_LOJA;
            const baixo = ficha.nivel < m.nivel;
            return (
              <li key={m.id} style={cor(0)}>
                <button type="button" className="vaga" aria-label={`Ver ${m.nome}`} aria-expanded={vista === m.id} onClick={() => setVista(vista === m.id ? null : m.id)}>
                  <IconeDePeca peca={peca} />
                </button>
                <div>
                  <strong>{m.nome}</strong>
                  <p>{LUGARES[m.lugar].nome} · nível {m.nivel}</p>
                </div>
                <button type="button" disabled={bolsa.ouro < preco || baixo || cheia} aria-label={`Comprar ${m.nome} por ${preco} de ouro`} onClick={() => aoTratar({ acao: "comprar-peca", molde: m.id })}>
                  {baixo ? `Nível ${m.nivel}` : cheia ? "Cheia" : "Comprar"}
                  <span><IconeDeMoeda /> {preco}</span>
                </button>
                {vista === m.id && <FichaDaPeca peca={peca} atual={bolsa.vestido[m.lugar]} />}
              </li>
            );
          })}
        </ul>
      ) : (
        <>
          {bolsa.pecas.length === 0 && <p className="quieto">Você não tem peças guardadas.</p>}
          <ul className="pecas" aria-label="Escolha o que vender">
            {bolsa.pecas.map((p) => (
              <li key={p.semente}>
                <button type="button" className="vaga" style={cor(p.raridade)} data-serve="true" aria-pressed={marcadas.has(p.semente)} aria-label={`${moldeDe(p.molde)?.nome}, ${RARIDADES[p.raridade].nome}, vale ${precoDaPeca(p)}`} onClick={() => marcar(p.semente)}>
                  <IconeDePeca peca={p} />
                </button>
              </li>
            ))}
          </ul>
          <div className="peca-botoes">
            <button type="button" className="entrar" disabled={vai.length === 0} onClick={() => { aoTratar({ acao: "vender-pecas", sementes: vai.map((p) => p.semente) }); setMarcadas(new Set()); }}>
              {vai.length === 0 ? "Marque o que vender" : `Vender ${vai.length} por ${total}`}
            </button>
            {sobras.length > 0 && (
              <button type="button" className="simples" onClick={() => setMarcadas(new Set(sobras))}>
                Marcar sobras ({sobras.length})
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
