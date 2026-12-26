import { useEffect, useState, useSyncExternalStore } from "react";
import { sons } from "../arte/som.ts";
import { type Atributos, type Barra, centelhasLivres, type Classe, type NomeDeItem, type Pedido, pontosLivres, TRAJES, type Troca } from "@arrebol/shared";
import { comidaDe, comoAparece, type EstadoDoJogo, guardarVisitante, jogo, seguindo, vestir, type Painel } from "../jogo/estado.ts";
import { luta } from "../jogo/luta.ts";
import { acaoDa, teclaDe, teclas } from "../jogo/teclas.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { Ajustes } from "./Ajustes.tsx";
import { Chegada, regiaoDo } from "./Chegada.tsx";
import { Conversa } from "./Conversa.tsx";
import { Creditos } from "./Creditos.tsx";
import { Espelho } from "./Espelho.tsx";
import { Ficha } from "./Ficha.tsx";
import { Floco } from "./Floco.tsx";
import { Habilidades } from "./Habilidades.tsx";
import { Luta } from "./Luta.tsx";
import { Mapa } from "./Mapa.tsx";
import { Mochila } from "./Mochila.tsx";
import { Prosa } from "./Prosa.tsx";
import { Chamado, Rumo } from "./Rumo.tsx";
import { Teclas } from "./Teclas.tsx";

const TEMPO_DO_LETREIRO = 2800;

/** Mostra o nome do lugar por alguns segundos quando se entra nele. */
function Letreiro({ lugar }: { lugar: string }) {
  const [visivel, setVisivel] = useState(true);
  useEffect(() => {
    const relogio = setTimeout(() => setVisivel(false), TEMPO_DO_LETREIRO);
    return () => clearTimeout(relogio);
  }, []);
  return (
    <p className="letreiro" data-visivel={visivel} role="status">
      {lugar}
    </p>
  );
}

/** Quantos estão no vale e quanto a conexão demora. */
function Companhia({ portal, pessoas }: { portal: ConexaoDoPortal; pessoas: number }) {
  const conexao = useSyncExternalStore(portal.ouvir, portal.ler);
  const latencia = conexao.situacao === "online" ? conexao.latencia : null;
  return (
    <span className="companhia" data-testid="pessoas">
      {pessoas === 1 ? "Só você" : `${pessoas} pessoas`}
      {latencia !== null && <span className="latencia"> · {latencia} ms</span>}
    </span>
  );
}

/** O que a pessoa pede ao vale pelos menus. */
export interface AcoesNoVale {
  sair: () => void;
  falar: (texto: string) => void;
  agir: (qual: number) => void;
  distribuir: (pontos: Partial<Atributos>) => void;
  redistribuir: () => void;
  aprender: (no: number) => void;
  montarBarra: (barra: Barra) => void;
  trocarClasse: (classe: Classe) => void;
  tratar: (pedido: Pedido) => void;
  usar: (qual: NomeDeItem) => void;
  viajar: (para: string) => void;
  equipar: (troca: Troca) => void;
}

/** Come o que tiver mais à mão. */
function comerCom(usar: AcoesNoVale["usar"]) {
  const qual = comidaDe(jogo.ler().bolsa);
  if (qual) usar(qual);
}
/** Abre a conversa com quem está ao alcance da voz, ou fecha a que está aberta. */
const falarComQuemEstaPerto = () => jogo.mudar({ prosa: jogo.ler().prosa ? null : jogo.ler().perto, painel: "nenhum" });

const PRINCIPAIS = [["ficha", "Ficha"], ["habilidades", "Habilidades"], ["mapa", "Mapa"]] as const;

export function NoMundo({ estado, portal, acoes }: { estado: EstadoDoJogo; portal: ConexaoDoPortal; acoes: AcoesNoVale }) {
  const { painel, lugar, bloco, jaAndou, jaLutou, aparencia, erro, conversa, pessoas, voltando, ficha, visitante, bolsa, perto, prosa } = estado;
  const alvo = seguindo(estado);
  const comida = comidaDe(bolsa);
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const { lutando } = useSyncExternalStore(luta.ouvir, luta.ler);
  const novidades: Partial<Record<Painel, number>> = { ficha: pontosLivres(ficha), habilidades: centelhasLivres(ficha) };
  const [falando, setFalando] = useState(false);
  const [comSom, setComSom] = useState(sons.ligado);
  const alternar = (qual: Painel) => jogo.mudar({ painel: jogo.ler().painel === qual ? "nenhum" : qual });
  const fechar = () => jogo.mudar({ painel: "nenhum" });
  const { usar } = acoes;
  const comer = () => comerCom(usar);

  useEffect(() => {
    const aoApertar = (evento: KeyboardEvent) => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (evento.target instanceof HTMLInputElement) return;
      // Enter num botão é clique nesse botão, não conversa.
      if (evento.key === "Enter" && !(evento.target instanceof HTMLButtonElement)) {
        evento.preventDefault();
        setFalando(true);
      }
      if (evento.key === "Escape") jogo.mudar({ painel: "nenhum", prosa: null });
      const acao = acaoDa(evento.code);
      if (acao === "ficha" || acao === "habilidades" || acao === "mapa" || acao === "mochila") jogo.mudar({ painel: jogo.ler().painel === acao ? "nenhum" : acao });
      if (acao === "conversar") falarComQuemEstaPerto();
      if (acao === "comer") comerCom(usar);
    };
    // Um menu clicado com o mouse ficaria com o foco, e a barra de espaço o apertaria de novo no meio da luta.
    const aoClicar = (evento: MouseEvent) => {
      if (evento.detail > 0 && evento.target instanceof Element) evento.target.closest("button")?.blur();
    };
    window.addEventListener("keydown", aoApertar);
    window.addEventListener("click", aoClicar);
    return () => {
      window.removeEventListener("keydown", aoApertar);
      window.removeEventListener("click", aoClicar);
    };
  }, [usar]);

  return (
    <div className="mundo" data-floco={painel === "habilidades"} data-lutando={lutando && painel === "nenhum" && !falando && !prosa}>
      <div className="canto">
        <p className="onde">
          <strong>{lugar ?? (bloco.x < 80 && bloco.y < 59 ? "Vale do Arrebol" : "Estrada")}</strong>
          <span data-testid="bloco">
            {bloco.x}, {bloco.y}
          </span>
          <Companhia portal={portal} pessoas={pessoas} />
        </p>
        <nav className="botoes" aria-label="Menus">
          {PRINCIPAIS.map(([qual, nome]) => (
            <button key={qual} type="button" aria-pressed={painel === qual} aria-label={nome} title={`${nome} (${teclaDe(qual, atuais)})`} onClick={() => alternar(qual)}>
              {nome}
              {(novidades[qual] ?? 0) > 0 && <span className="novidade">{novidades[qual]}</span>}
            </button>
          ))}
          <button type="button" aria-pressed={falando} onClick={() => setFalando(!falando)}>
            Conversar
          </button>
          <button type="button" aria-pressed={painel === "menu"} aria-expanded={painel === "menu"} onClick={() => alternar("menu")}>
            Menu
          </button>
        </nav>
      </div>
      {painel === "menu" && (
        <div className="menu" role="group" aria-label="Menu">
          <button type="button" onClick={() => alternar("espelho")}>
            Aparência
          </button>
          <button type="button" onClick={() => alternar("ajustes")}>
            Tela e luta
          </button>
          <button type="button" className="so-com-mouse" onClick={() => alternar("teclas")}>
            Teclas
          </button>
          <button type="button" aria-pressed={comSom} aria-label="Som" onClick={() => setComSom(sons.alternar())}>
            {comSom ? "Som ligado" : "Som desligado"}
          </button>
          <button type="button" onClick={() => alternar("creditos")}>
            Créditos
          </button>
          <button type="button" onClick={acoes.sair}>
            Sair
          </button>
        </div>
      )}
      {lugar && lugar !== regiaoDo(bloco)?.nome && <Letreiro key={lugar} lugar={lugar} />}
      {painel === "nenhum" && !prosa && <Chegada bloco={bloco} nivel={ficha.nivel} marcos={bolsa.marcos} />}
      <Rumo bolsa={bolsa} seguindo={alvo} bloco={bloco} comida={comida} tecla={teclaDe("comer", atuais)} aoAbrir={() => alternar("mochila")} aoComer={comer} />
      {perto && !prosa && painel === "nenhum" && !falando && <Chamado quem={perto} tecla={teclaDe("conversar", atuais)} aoFalar={falarComQuemEstaPerto} />}
      <Luta ficha={ficha} aoAgir={acoes.agir} />
      <Conversa linhas={conversa} aberta={falando} aoAbrir={setFalando} aoFalar={acoes.falar} />
      {voltando && (
        <p className="aviso" role="alert">
          A conexão caiu. Voltando para o vale...
        </p>
      )}
      {!jaAndou && !falando && !prosa && painel === "nenhum" && (
        <p className="dica">
          <span className="so-com-mouse">Ande com WASD, com as setas ou clicando no chão. {teclaDe("pulo", atuais)} pula, {teclaDe("mapa", atuais)} abre o mapa.</span>
          <span className="so-com-toque">Toque no chão para andar. Segure para continuar.</span>
        </p>
      )}
      {jaAndou && !jaLutou && !falando && !prosa && !perto && bolsa.ativos.javalis !== undefined && painel === "nenhum" && (
        <p className="dica">
          <span className="so-com-mouse">Clique num inimigo para lutar. Habilidades em {teclaDe("h1", atuais)} a {teclaDe("h5", atuais)}, {teclaDe("esquiva", atuais)} esquiva. Saia do vermelho no chão.</span>
          <span className="so-com-toque">Toque num inimigo para lutar. Saia do vermelho no chão.</span>
        </p>
      )}
      {erro && !voltando && (
        <p className="aviso" role="alert">
          {erro}
          <button type="button" onClick={() => jogo.mudar({ erro: null })}>
            Entendi
          </button>
        </p>
      )}
      {painel === "espelho" && <Espelho aparencia={comoAparece(estado)} comRaca={visitante} aoFechar={fechar} />}
      {painel === "ajustes" && <Ajustes aoFechar={fechar} />}
      {painel === "teclas" && <Teclas aoFechar={fechar} />}
      {painel === "mochila" && (
        <Mochila aparencia={comoAparece(estado)} bolsa={bolsa} ficha={ficha} aoTrocar={acoes.equipar} seguindo={alvo} aoUsar={acoes.usar} aoSeguir={(escolhido) => jogo.mudar({ escolhido })} aoFechar={fechar} />
      )}
      {prosa && painel === "nenhum" && (
        <Prosa com={prosa} bolsa={bolsa} ficha={ficha} aoTratar={acoes.tratar} aoSeguir={(escolhido) => jogo.mudar({ escolhido })} aoFechar={() => jogo.mudar({ prosa: null })} />
      )}
      {painel === "mapa" && <Mapa bolsa={bolsa} nivel={ficha.nivel} seguindo={alvo} bloco={bloco} lugar={lugar} aoViajar={acoes.viajar} aoFechar={fechar} />}
      {painel === "habilidades" && <Floco key={ficha.classe} ficha={ficha} feitos={bolsa.feitos.length} aoAprender={acoes.aprender} aoVerBotoes={() => jogo.mudar({ painel: "botoes" })} aoFechar={fechar} />}
      {painel === "botoes" && <Habilidades ficha={ficha} aoVerArvore={() => jogo.mudar({ painel: "habilidades" })} aoMontarBarra={acoes.montarBarra} aoFechar={fechar} />}
      {painel === "ficha" && (
        <Ficha
          ficha={ficha}
          aparencia={comoAparece(estado)}
          visitante={visitante}
          aoDistribuir={acoes.distribuir}
          aoRedistribuir={acoes.redistribuir}
          aoTrocarClasse={(classe) => {
            guardarVisitante(aparencia, classe);
            vestir(TRAJES[classe].traje);
            acoes.trocarClasse(classe);
          }}
          aoFechar={fechar}
        />
      )}
      {painel === "creditos" && <Creditos aoFechar={fechar} />}
    </div>
  );
}
