import { type CSSProperties, useState } from "react";
import {
  type Aparencia, type Bolsa, codificarPeca, domDe, FEITIOS, type Ficha, FICHAS, linhasDe, type Lugar, LUGARES, type Molde, moldeDe, NOMES_DE_LUGAR, type Peca, PECAS_NA_MOCHILA, poderDaPeca, podeUsar, precoDaPeca, quemUsa, RARIDADES, TIPOS_DE_ARMA, type Troca,
} from "@arrebol/shared";
import { corDaRaridade } from "../arte/iconesDePeca.ts";
import { IconeDeMoeda, IconeDePeca } from "./Icone.tsx";
import { Retrato } from "./Retrato.tsx";

const cor = (peca: Peca) => ({ "--raridade": corDaRaridade(peca.raridade) }) as CSSProperties;
const chaveDaPeca = (peca: Peca) => codificarPeca(peca).join();

const serve = (peca: Peca, m: Molde, ficha: Ficha) => podeUsar(ficha.classe, m) && ficha.nivel >= peca.nivel;
/** Vale mais que o que está vestido no mesmo lugar? */
export function ehMelhor(peca: Peca, ficha: Ficha, vestido: Bolsa["vestido"]): boolean {
  const m = moldeDe(peca.molde);
  if (!m || !serve(peca, m, ficha)) return false;
  const atual = vestido[m.lugar];
  return !atual || poderDaPeca(peca) > poderDaPeca(atual);
}

/** Tudo sobre uma peça: o que ela dá, quem usa, e a comparação com a que está vestida. */
export function FichaDaPeca({ peca, atual }: { peca: Peca; atual?: Peca | undefined }) {
  const m = moldeDe(peca.molde);
  if (!m) return null;
  const dom = domDe(peca);
  const [forca, antes] = [poderDaPeca(peca), atual ? poderDaPeca(atual) : 0];
  const tipo = m.tipo ? `${TIPOS_DE_ARMA[m.tipo].nome} · ${quemUsa(m.tipo).map((c) => FICHAS[c].nome).join(", ")}` : `${LUGARES[m.lugar].nome}${m.feitio && m.lugar !== "amuleto" && m.lugar !== "anel" ? ` · ${FEITIOS[m.feitio].nome}` : ""}`;
  return (
    <div className="peca-ficha" style={cor(peca)}>
      <IconeDePeca peca={peca} />
      <div>
        <strong className="peca-nome">{m.nome}</strong>
        <span className="peca-tipo">
          <b>{RARIDADES[peca.raridade].nome}</b> · nível {peca.nivel} · {tipo}
        </span>
      </div>
      <ul>
        {linhasDe(peca).map((l, i) => <li key={i}>{l.texto}</li>)}
        {dom && (
          <li className="peca-dom">
            <b>{dom.nome}.</b> {dom.descricao}
          </li>
        )}
      </ul>
      {m.conto && <p className="peca-conto">{m.conto}</p>}
      <p className="peca-forca">
        Poder {forca}
        {atual !== peca && <span data-melhor={forca > antes}> {forca >= antes ? "+" : "−"}{Math.abs(forca - antes)} {atual ? "que a atual" : ""}</span>}
      </p>
    </div>
  );
}

export function Equipamento({ aparencia, bolsa, ficha, aoTrocar }: { aparencia: Aparencia; bolsa: Bolsa; ficha: Ficha; aoTrocar: (troca: Troca) => void }) {
  const { pecas, vestido } = bolsa;
  const [escolha, setEscolha] = useState<string | null>(null);
  const [largando, setLargando] = useState(false);
  const escolher = (chave: string) => {
    setLargando(false);
    setEscolha(chave === escolha ? null : chave);
  };
  const lugarEscolhido = NOMES_DE_LUGAR.find((l) => vestido[l] && chaveDaPeca(vestido[l]) === escolha);
  const vestida = lugarEscolhido && vestido[lugarEscolhido];
  const guardada = pecas.find((p) => chaveDaPeca(p) === escolha);
  const peca = vestida ?? guardada;
  const molde = peca && moldeDe(peca.molde);
  // As melhores primeiro; as que não servem à classe, por último.
  const ordem = pecas
    .map((p) => ({ p, m: moldeDe(p.molde) }))
    .sort((a, b) => Number(b.m && podeUsar(ficha.classe, b.m)) - Number(a.m && podeUsar(ficha.classe, a.m)) || poderDaPeca(b.p) - poderDaPeca(a.p));

  const vaga = (lugar: Lugar) => {
    const p = vestido[lugar];
    return (
      <button key={lugar} type="button" className="vaga" style={p && cor(p)} disabled={!p} aria-pressed={p !== undefined && chaveDaPeca(p) === escolha} aria-label={`${LUGARES[lugar].nome}: ${p ? (moldeDe(p.molde)?.nome ?? "") : LUGARES[lugar].vazio}`} onClick={() => p && escolher(chaveDaPeca(p))}>
        {p ? <IconeDePeca peca={p} /> : <span>{LUGARES[lugar].nome}</span>}
      </button>
    );
  };

  return (
    <>
      <div className="vestido">
        <div className="vagas">{(["elmo", "ombros", "armadura", "botas"] as const).map(vaga)}</div>
        <Retrato aparencia={aparencia} />
        <div className="vagas">{(["arma", "capa", "amuleto", "anel"] as const).map(vaga)}</div>
      </div>
      {peca && molde && (
        <div className="peca-escolhida" aria-live="polite">
          <FichaDaPeca peca={peca} atual={vestido[molde.lugar]} />
          <div className="peca-botoes">
            {lugarEscolhido ? (
              <button type="button" className="entrar" onClick={() => { aoTrocar({ acao: "tirar", lugar: lugarEscolhido }); setEscolha(null); }}>
                Tirar
              </button>
            ) : (
              <button type="button" className="entrar" disabled={!serve(peca, molde, ficha)} onClick={() => { aoTrocar({ acao: "vestir", semente: peca.semente }); setEscolha(null); }}>
                {!podeUsar(ficha.classe, molde) ? "Não é da sua classe" : ficha.nivel < peca.nivel ? `Pede nível ${peca.nivel}` : molde.lugar === "arma" ? "Empunhar" : "Vestir"}
              </button>
            )}
            {guardada && (
              <button type="button" className="simples" onClick={() => { if (!largando) return setLargando(true); aoTrocar({ acao: "largar", semente: guardada.semente }); setEscolha(null); }}>
                {largando ? "Largar mesmo?" : "Largar"}
              </button>
            )}
            <span className="ouro" title="Quanto a ferreira paga">
              <IconeDeMoeda /> {precoDaPeca(peca)}
            </span>
          </div>
        </div>
      )}
      <h3>
        Guardado <span className="quieto">{pecas.length} de {PECAS_NA_MOCHILA}</span>
      </h3>
      {pecas.length === 0 && <p className="quieto">Os inimigos deixam armas e roupas. Cada um tem as suas. Ingrid, a ferreira, vende as simples.</p>}
      <ul className="pecas">
        {ordem.map(({ p, m }) => (
          <li key={chaveDaPeca(p)}>
            <button type="button" className="vaga" style={cor(p)} data-serve={m !== undefined && serve(p, m, ficha)} aria-pressed={chaveDaPeca(p) === escolha} aria-label={`${m?.nome}, ${RARIDADES[p.raridade].nome}, nível ${p.nivel}${ehMelhor(p, ficha, vestido) ? ", melhor que a atual" : ""}`} onClick={() => escolher(chaveDaPeca(p))}>
              <IconeDePeca peca={p} />
              {ehMelhor(p, ficha, vestido) && <i className="melhor" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
