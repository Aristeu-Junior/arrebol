import { useEffect, useState } from "react";
import {
  type Bolsa, disponiveis, type Ficha, emAndamento, entregaveis, item, morador, type NomeDeItem, type NomeDeMorador, type NomeDeObjetivo, objetivo, type Pedido, PRECO_DE_AMOLAR, progresso,
} from "@arrebol/shared";
import { Forja } from "./Forja.tsx";
import { IconeDeItem, IconeDeMoeda } from "./Icone.tsx";
import { Miniatura } from "./Miniatura.tsx";

export function Premio({ de }: { de: NomeDeObjetivo }) {
  const { ouro, experiencia, itens = {} } = objetivo(de).premio;
  return (
    <span className="premio">
      <span>
        <IconeDeMoeda /> {ouro}
      </span>
      <span>{experiencia} exp</span>
      {(Object.entries(itens) as [NomeDeItem, number][]).map(([qual, quantos]) => (
        <span key={qual} title={item(qual).nome}>
          <IconeDeItem item={qual} /> {quantos}
        </span>
      ))}
    </span>
  );
}

function Linha({ qual, quantos, preco, acao, pode, aoFazer }: { qual: NomeDeItem; quantos: number; preco: number; acao: string; pode: boolean; aoFazer: () => void }) {
  const { nome, descricao } = item(qual);
  return (
    <li>
      <IconeDeItem item={qual} />
      <div>
        <strong>
          {nome}
          {quantos > 0 && <span className="quieto"> · você tem {quantos}</span>}
        </strong>
        <p>{descricao}</p>
      </div>
      <button type="button" disabled={!pode} aria-label={`${acao} ${nome} por ${preco} de ouro`} onClick={aoFazer}>
        {acao}
        <span>
          <IconeDeMoeda /> {preco}
        </span>
      </button>
    </li>
  );
}

/** Conversa com um morador: o que ele pede, o que recebe, o que vende e o que tem a dizer. */
export function Prosa({ com, bolsa, ficha, aoTratar, aoSeguir, aoFechar }: {
  com: NomeDeMorador;
  bolsa: Bolsa;
  ficha: Ficha;
  aoTratar: (pedido: Pedido) => void;
  aoSeguir: (qual: NomeDeObjetivo) => void;
  aoFechar: () => void;
}) {
  const { nome, oficio, falas, aparencia, vende = [], compra = [], amola, arma } = morador(com);
  const [vez, setVez] = useState(0);
  /** O agradecimento de quem acabou de receber fica até a pessoa seguir a conversa. */
  const [acabou, setAcabou] = useState<NomeDeObjetivo | null>(null);
  useEffect(() => {
    setVez(0);
    setAcabou(null);
  }, [com]);

  const [entrega] = entregaveis(bolsa, com);
  const [pedido] = disponiveis(bolsa, ficha.nivel, com);
  const esperando = emAndamento(bolsa).find((o) => objetivo(o).para === com && o !== entrega);
  const vendaveis = compra.filter((c) => (bolsa.itens[c] ?? 0) > 0);

  const agradeceu = acabou !== null && bolsa.feitos.includes(acabou);
  const fala = agradeceu
    ? objetivo(acabou).obrigado
    : entrega
      ? objetivo(entrega).chegada
      : pedido
        ? objetivo(pedido).pedido
        : esperando && vez === 0
          ? objetivo(esperando).espera
          : falas[vez % falas.length];

  return (
    <section className="prosa" aria-label={`Conversa com ${nome}`}>
      <header>
        <Miniatura aparencia={aparencia} />
        <h2>
          {nome} <span>{oficio}</span>
        </h2>
        <span className="ouro" title="Seu ouro">
          <IconeDeMoeda /> {bolsa.ouro}
        </span>
        <button type="button" className="fechar" onClick={aoFechar}>
          Tchau
        </button>
      </header>
      <div className="prosa-corpo">
        <p className="prosa-fala" aria-live="polite">
          {fala}
        </p>
        {agradeceu ? (
          <div className="prosa-trato">
            <strong>{objetivo(acabou).nome}: feito</strong>
            <Premio de={acabou} />
            <button type="button" className="entrar" onClick={() => setAcabou(null)}>
              Continuar
            </button>
          </div>
        ) : entrega ? (
          <div className="prosa-trato">
            <strong>{objetivo(entrega).nome}</strong>
            <Premio de={entrega} />
            <button
              type="button"
              className="entrar"
              onClick={() => {
                setAcabou(entrega);
                aoTratar({ com, acao: "entregar", objetivo: entrega });
              }}
            >
              {objetivo(entrega).meta.tipo === "falar" ? "Aqui estou" : "Está feito"}
            </button>
          </div>
        ) : pedido ? (
          <div className="prosa-trato">
            <strong>{objetivo(pedido).nome}</strong>
            <Premio de={pedido} />
            <button
              type="button"
              className="entrar"
              onClick={() => {
                aoTratar({ com, acao: "aceitar", objetivo: pedido });
                aoSeguir(pedido);
                aoFechar();
              }}
            >
              Eu faço
            </button>
          </div>
        ) : (
          <>
            {esperando && (
              <p className="quieto">
                {objetivo(esperando).nome}: {progresso(bolsa, esperando).feito} de {progresso(bolsa, esperando).de}
              </p>
            )}
            <button type="button" className="discreto" onClick={() => setVez(vez + 1)}>
              Continuar a prosa
            </button>
          </>
        )}
        {(vende.length > 0 || amola) && (
          <ul className="balcao" aria-label="À venda">
            {vende.map((qual) => {
              const preco = item(qual).compra ?? 0;
              return <Linha key={qual} qual={qual} quantos={bolsa.itens[qual] ?? 0} preco={preco} acao="Comprar" pode={bolsa.ouro >= preco} aoFazer={() => aoTratar({ com, acao: "comprar", item: qual, quantos: 1 })} />;
            })}
            {amola && (
              <li>
                <IconeDeItem item="amolar" />
                <div>
                  <strong>Amolar a arma</strong>
                  <p>Causa 8% mais dano por dez minutos, ou até você cair.</p>
                </div>
                <button type="button" disabled={bolsa.ouro < PRECO_DE_AMOLAR} aria-label={`Amolar a arma por ${PRECO_DE_AMOLAR} de ouro`} onClick={() => aoTratar({ com, acao: "amolar" })}>
                  Amolar
                  <span>
                    <IconeDeMoeda /> {PRECO_DE_AMOLAR}
                  </span>
                </button>
              </li>
            )}
          </ul>
        )}
        {arma && <Forja bolsa={bolsa} ficha={ficha} aoTratar={(pedido) => aoTratar({ com, ...pedido })} />}
        {compra.length > 0 && (
          <>
            <h3>Ela compra</h3>
            {vendaveis.length === 0 && <p className="quieto">Você não tem nada que interesse a ela agora.</p>}
            <ul className="balcao" aria-label="Para vender">
              {vendaveis.map((qual) => {
                const quantos = bolsa.itens[qual] ?? 0;
                return <Linha key={qual} qual={qual} quantos={quantos} preco={(item(qual).venda ?? 0) * quantos} acao={quantos > 1 ? "Vender tudo" : "Vender"} pode aoFazer={() => aoTratar({ com, acao: "vender", item: qual, quantos })} />;
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
