import { useState, useSyncExternalStore } from "react";
import {
  bencao, conhecidas, espacosAbertos, type Ficha, FICHAS, type Habilidade, habilidade, habilidadeDe, kitDaClasse, NIVEL_DA_RACA, NIVEL_DO_ESPACO, RACA, type NomeDeHabilidade, numerosDe, talentosLivres,
} from "@arrebol/shared";
import { COR_DO_ELEMENTO, emTexto, NOME_DO_ELEMENTO } from "../arte/elementos.ts";
import { type AcaoDeTecla, teclaDe, teclas } from "../jogo/teclas.ts";
import { Arvore } from "./Arvore.tsx";
import { Icone } from "./Icone.tsx";

const ACAO: readonly AcaoDeTecla[] = ["golpe", "h1", "h2", "h3", "h4", "h5"];
const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Os números da habilidade para esta pessoa, com os atributos e os talentos já contados. */
function resumo(h: Habilidade, ficha: Ficha, comum: boolean): string[] {
  const { dano, cura, recarga, ritmo } = numerosDe(ficha);
  const { efeito, alcance } = h;
  const vezes = alcance.tipo === "projetil" && alcance.quantos ? `${alcance.quantos} × ` : "";
  const cada = alcance.tipo === "campo" ? (alcance.cada === 1 ? " por segundo" : ` a cada ${numero(alcance.cada)} s`) : "";
  return [
    h.dano > 0 ? `${vezes}${Math.round(h.dano * dano)} de dano${cada}` : "",
    efeito?.cura ? `cura ${Math.round(efeito.cura * cura)}${cada}` : "",
    efeito?.escudo ? `escudo de ${Math.round(efeito.escudo * cura)}` : "",
    efeito?.bencao ? `${bencao(efeito.bencao).nome}: ${bencao(efeito.bencao).descricao.toLowerCase()}${cada ? "" : ` por ${numero(bencao(efeito.bencao).segundos)} s`}` : "",
    `volta em ${numero(comum ? h.recarga / 60 / ritmo : (h.recarga / 60) * recarga)} s`,
  ].filter(Boolean);
}

/** Põe a habilidade num botão. Se ela já estava em outro, os dois trocam de lugar. */
function trocar(barra: readonly NomeDeHabilidade[], qual: number, nome: NomeDeHabilidade): NomeDeHabilidade[] {
  const antes = barra[qual];
  return barra.map((atual, i) => (i === qual ? nome : atual === nome && antes ? antes : atual));
}

/** Os cinco botões e tudo o que pode ir neles. */
function Botoes({ ficha, aoMontarBarra }: { ficha: Ficha; aoMontarBarra: (barra: readonly NomeDeHabilidade[]) => void }) {
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const { barra, classe, caminhos, nivel } = ficha;
  const abertos = espacosAbertos(nivel);
  const tecla = (i: number) => (i === 0 ? "Clique" : teclaDe(ACAO[i] ?? "h1", atuais));
  const sabe = conhecidas(ficha);
  // Primeiro o que está nos botões, na ordem deles; depois o que ficou de fora; por fim o que ainda vai abrir.
  const fechadas = kitDaClasse(classe).filter((nome, i) => i > 0 && !sabe.includes(nome));
  const daRaca = RACA[ficha.raca].ativa;
  const lista = [...barra.slice(0, abertos), ...sabe.filter((nome) => !barra.slice(0, abertos).includes(nome)), ...fechadas];
  return (
    <>
      <div className="botoes-da-luta" role="group" aria-label="Botões da luta">
        {barra.map((nome, i) => {
          const fechado = i >= abertos;
          return (
            <button key={i} type="button" disabled={i === 0 || fechado} aria-pressed={escolhido === i} data-fechado={fechado}
              aria-label={i === 0 ? "Golpe comum" : fechado ? `Botão ${i}, abre no nível ${NIVEL_DO_ESPACO[i]}` : `Botão ${i}: ${habilidadeDe(classe, caminhos, nome).nome}`}
              onClick={() => setEscolhido(escolhido === i ? null : i)}>
              <Icone nome={nome} />
              <span>{fechado ? `Nv ${NIVEL_DO_ESPACO[i]}` : i === 0 ? "Golpe" : i}</span>
            </button>
          );
        })}
      </div>
      <p className="quieto">{escolhido === null ? "Toque num botão para trocar a habilidade dele." : `Escolha a habilidade do botão ${escolhido}.`}</p>
      <ul className="habilidades">
        {lista.map((nome) => {
          const h = habilidadeDe(classe, caminhos, nome);
          const onde = barra.indexOf(nome);
          const fechada = fechadas.includes(nome);
          const comum = nome === barra[0];
          return (
            <li key={nome} data-fechada={fechada} data-fora={!fechada && onde < 0}>
              <Icone nome={nome} />
              <div>
                <strong>{h.nome}</strong> <span style={{ color: emTexto(COR_DO_ELEMENTO[h.elemento]) }}>{NOME_DO_ELEMENTO[h.elemento]}</span>
                <p>{h.descricao}</p>
                <p className="quieto">{fechada ? `Abre no nível ${NIVEL_DO_ESPACO[kitDaClasse(classe).indexOf(nome)] ?? 1}` : resumo(h, ficha, comum).join(" · ")}</p>
              </div>
              {escolhido !== null && !fechada && !comum && onde !== escolhido ? (
                <button type="button" className="aprender" aria-label={`Usar ${h.nome} no botão ${escolhido}`}
                  onClick={() => {
                    aoMontarBarra(trocar(barra, escolhido, nome));
                    setEscolhido(null);
                  }}>
                  Usar aqui
                </button>
              ) : (
                !fechada && (onde >= 0 ? <kbd className="so-com-mouse">{tecla(onde)}</kbd> : <kbd>Fora</kbd>)
              )}
            </li>
          );
        })}
        <li data-fechada={nivel < NIVEL_DA_RACA}>
          <Icone nome={daRaca} />
          <div>
            <strong>{habilidade(daRaca).nome}</strong> <span>Da sua raça</span>
            <p>{habilidade(daRaca).descricao}</p>
            <p className="quieto">{nivel < NIVEL_DA_RACA ? `Abre no nível ${NIVEL_DA_RACA}` : resumo(habilidade(daRaca), ficha, false).join(" · ")}</p>
          </div>
          {nivel >= NIVEL_DA_RACA && <kbd className="so-com-mouse">{teclaDe("raca", atuais)}</kbd>}
        </li>
      </ul>
    </>
  );
}

export function Habilidades({ ficha, aoAprender, aoEsquecer, aoMontarBarra, aoFechar }: {
  ficha: Ficha;
  aoAprender: (caminho: number) => void;
  aoEsquecer: () => void;
  aoMontarBarra: (barra: readonly NomeDeHabilidade[]) => void;
  aoFechar: () => void;
}) {
  const livres = talentosLivres(ficha);
  const [aba, setAba] = useState<"botoes" | "arvore">(livres > 0 ? "arvore" : "botoes");
  return (
    <aside className="painel painel-largo" aria-label="Habilidades">
      <header>
        <h2>Habilidades de {FICHAS[ficha.classe].nome}</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="abas" role="tablist" aria-label="Partes das habilidades">
        <button type="button" role="tab" aria-selected={aba === "botoes"} onClick={() => setAba("botoes")}>
          Nos botões
        </button>
        <button type="button" role="tab" aria-selected={aba === "arvore"} onClick={() => setAba("arvore")}>
          Árvore {livres > 0 && <span className="novidade">{livres}</span>}
        </button>
      </div>
      <div className="painel-corpo" key={aba}>
        {aba === "botoes" ? (
          <Botoes ficha={ficha} aoMontarBarra={aoMontarBarra} />
        ) : (
          <Arvore key={ficha.classe} ficha={ficha} aoAprender={aoAprender} aoEsquecer={aoEsquecer} aoLevarParaBarra={() => setAba("botoes")} />
        )}
      </div>
    </aside>
  );
}
