import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  type Bolsa, comentarNoBalcao, disponiveis, emAndamento, entregaveis, escolherFala, type Ficha, horaDe, item, type MomentoDoBalcao, morador, type NomeDeItem, type NomeDeMorador, type NomeDeObjetivo, objetivo, type Pedido, PRECO_DE_AMOLAR, progresso,
} from "@arrebol/shared";
import type { IconeDeMenu } from "../arte/iconesDeMenu.ts";
import { guardarOuvida, ouvidasDe } from "../jogo/ouvidas.ts";
import { Forja } from "./Forja.tsx";
import { IconeDeItem, IconeDeMoeda, IconeDoMenu } from "./Icone.tsx";
import { Rosto } from "./Rosto.tsx";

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

const LETRAS_POR_SEGUNDO = 70;
/** A fala aparece letra a letra. O texto inteiro está lá desde o começo, para a caixa não crescer e o leitor de tela não gaguejar. */
function Fala({ texto }: { texto: string }) {
  const [ate, setAte] = useState(() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? texto.length : 0));
  const pronta = ate >= texto.length;
  useEffect(() => {
    if (pronta) return;
    const relogio = setInterval(() => setAte((n) => n + 2), 2000 / LETRAS_POR_SEGUNDO);
    return () => clearInterval(relogio);
  }, [pronta]);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: tocar só adianta a fala, que termina sozinha.
    <p className="prosa-fala" aria-live="polite" onClick={() => setAte(texto.length)}>
      {texto.slice(0, ate)}
      <span className="prosa-por-vir">{texto.slice(ate)}</span>
    </p>
  );
}

function Escolha({ icone, chama = false, aoEscolher, children }: { icone: IconeDeMenu; chama?: boolean; aoEscolher: () => void; children: ReactNode }) {
  return (
    <li>
      <button type="button" data-chama={chama} onClick={aoEscolher}>
        <IconeDoMenu nome={icone} />
        <span>{children}</span>
      </button>
    </li>
  );
}

type Vista = "conversa" | "trato" | "comprar" | "vender" | "forja";

/** Conversa com um morador. Quem chama usa `key={com}`: cada um começa do zero. */
export function Prosa({ com, bolsa, ficha, aoTratar, aoSeguir, aoFechar }: {
  com: NomeDeMorador;
  bolsa: Bolsa;
  ficha: Ficha;
  aoTratar: (pedido: Pedido) => void;
  aoSeguir: (qual: NomeDeObjetivo) => void;
  aoFechar: () => void;
}) {
  const { nome, oficio, aparencia, vende = [], compra = [], amola, arma } = morador(com);
  const [entrega] = entregaveis(bolsa, com);
  const [pedido] = disponiveis(bolsa, ficha.nivel, com);
  const esperando = emAndamento(bolsa).filter((o) => objetivo(o).para === com && o !== entrega);
  const vendaveis = compra.filter((c) => (bolsa.itens[c] ?? 0) > 0);

  const proximaFala = () => {
    const { id, texto } = escolherFala(com, { nivel: ficha.nivel, classe: ficha.classe, raca: ficha.raca, bolsa, hora: horaDe(new Date().getHours()) }, ouvidasDe(com));
    guardarOuvida(com, id);
    return texto;
  };
  const [vista, setVista] = useState<Vista>(entrega ? "trato" : "conversa");
  const [dita, setDita] = useState(() => (entrega ? "" : proximaFala()));
  /** O agradecimento de quem acabou de receber fica até a pessoa seguir a conversa. */
  const [acabou, setAcabou] = useState<NomeDeObjetivo | null>(null);
  const agradeceu = acabou !== null && bolsa.feitos.includes(acabou);

  const comentar = (momento: MomentoDoBalcao) => {
    const texto = comentarNoBalcao(com, momento, dita);
    if (texto) setDita(texto);
  };
  // Só comenta a compra ou a venda que o servidor confirmou: é quando o ouro muda.
  const ouroAntes = useRef(bolsa.ouro);
  // biome-ignore lint/correctness/useExhaustiveDependencies: reage ao ouro, e só a ele.
  useEffect(() => {
    const mudou = bolsa.ouro - ouroAntes.current;
    ouroAntes.current = bolsa.ouro;
    if (mudou === 0 || (vista !== "comprar" && vista !== "vender" && vista !== "forja")) return;
    comentar(mudou < 0 ? "comprou" : "vendeu");
  }, [bolsa.ouro]);

  const abrirBalcao = (qual: Vista) => {
    const maisBarato = Math.min(...vende.map((v) => item(v).compra ?? 0));
    comentar(qual === "vender" && vendaveis.length === 0 ? "nada" : qual === "comprar" && bolsa.ouro < maisBarato ? "semOuro" : "abre");
    setVista(qual);
  };
  const conversar = () => {
    setDita(proximaFala());
    setVista("conversa");
  };

  const emTrato = vista === "trato" && (agradeceu || entrega || pedido);
  const fala = !emTrato ? dita : agradeceu ? objetivo(acabou).obrigado : entrega ? objetivo(entrega).chegada : pedido ? objetivo(pedido).pedido : dita;
  const voltar = (
    <button type="button" className="prosa-voltar" onClick={conversar}>
      Voltar à conversa
    </button>
  );

  return (
    <section className="prosa" aria-label={`Conversa com ${nome}`} data-vista={vista}>
      <header>
        <Rosto aparencia={aparencia} grande />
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
        {fala && <Fala key={fala} texto={fala} />}
        {emTrato ? (
          agradeceu ? (
            <div className="prosa-trato">
              <strong>{objetivo(acabou).nome}: feito</strong>
              <Premio de={acabou} />
              <button type="button" className="entrar" onClick={() => {
                setAcabou(null);
                if (!entrega && !pedido) conversar();
              }}>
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
          ) : (
            pedido && (
              <div className="prosa-trato">
                <strong>{objetivo(pedido).nome}</strong>
                <Premio de={pedido} />
                <button type="button" className="simples" onClick={conversar}>
                  Agora não
                </button>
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
            )
          )
        ) : vista === "comprar" ? (
          <>
            <ul className="balcao" aria-label="À venda">
              {vende.map((qual) => {
                const preco = item(qual).compra ?? 0;
                return <Linha key={qual} qual={qual} quantos={bolsa.itens[qual] ?? 0} preco={preco} acao="Comprar" pode={bolsa.ouro >= preco} aoFazer={() => aoTratar({ com, acao: "comprar", item: qual, quantos: 1 })} />;
              })}
            </ul>
            {voltar}
          </>
        ) : vista === "vender" ? (
          <>
            {vendaveis.length === 0 && <p className="quieto">Você não tem nada que interesse a {nome} agora.</p>}
            <ul className="balcao" aria-label="Para vender">
              {vendaveis.map((qual) => {
                const quantos = bolsa.itens[qual] ?? 0;
                return <Linha key={qual} qual={qual} quantos={quantos} preco={(item(qual).venda ?? 0) * quantos} acao={quantos > 1 ? "Vender tudo" : "Vender"} pode aoFazer={() => aoTratar({ com, acao: "vender", item: qual, quantos })} />;
              })}
            </ul>
            {voltar}
          </>
        ) : vista === "forja" ? (
          <>
            <Forja bolsa={bolsa} ficha={ficha} aoTratar={(p) => aoTratar({ com, ...p })} />
            {voltar}
          </>
        ) : (
          <>
            {esperando.map((o) => (
              <p key={o} className="quieto">
                {objetivo(o).nome}: {progresso(bolsa, o).feito} de {progresso(bolsa, o).de}. {objetivo(o).espera}
              </p>
            ))}
            <ul className="prosa-escolhas">
              {(entrega ?? pedido) && (
                <Escolha icone={entrega ? "pronto" : "pedido"} chama aoEscolher={() => setVista("trato")}>
                  {entrega ? `Sobre ${objetivo(entrega).nome}` : "Tem algum trabalho para mim?"}
                </Escolha>
              )}
              {vende.length > 0 && (
                <Escolha icone="sacola" aoEscolher={() => abrirBalcao("comprar")}>
                  O que tem para vender?
                </Escolha>
              )}
              {compra.length > 0 && (
                <Escolha icone="moedas" aoEscolher={() => abrirBalcao("vender")}>
                  Quero vender umas coisas
                </Escolha>
              )}
              {arma && (
                <Escolha icone="sacola" aoEscolher={() => abrirBalcao("forja")}>
                  Quero ver armas e roupas
                </Escolha>
              )}
              {amola && (
                <li>
                  <button type="button" disabled={bolsa.ouro < PRECO_DE_AMOLAR} aria-label={`Amolar a arma por ${PRECO_DE_AMOLAR} de ouro`} onClick={() => aoTratar({ com, acao: "amolar" })}>
                    <IconeDeItem item="amolar" />
                    <span>
                      Amole a minha arma <small>8% mais dano por dez minutos</small>
                    </span>
                    <span className="ouro">
                      <IconeDeMoeda /> {PRECO_DE_AMOLAR}
                    </span>
                  </button>
                </li>
              )}
              <Escolha icone="prosa" aoEscolher={conversar}>
                Puxar conversa
              </Escolha>
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
