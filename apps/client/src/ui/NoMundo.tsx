import { useEffect, useState, useSyncExternalStore } from "react";
import { sons } from "../arte/som.ts";
import { type EstadoDoJogo, jogo } from "../jogo/estado.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { Conversa } from "./Conversa.tsx";
import { Creditos } from "./Creditos.tsx";
import { Espelho } from "./Espelho.tsx";
import { Luta } from "./Luta.tsx";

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

export function NoMundo({ estado, portal, aoSair, aoFalar, aoAgir }: {
  estado: EstadoDoJogo;
  portal: ConexaoDoPortal;
  aoSair: () => void;
  aoFalar: (texto: string) => void;
  aoAgir: (qual: number) => void;
}) {
  const { painel, lugar, bloco, jaAndou, jaLutou, aparencia, erro, conversa, pessoas, voltando } = estado;
  const [falando, setFalando] = useState(false);
  const [comSom, setComSom] = useState(sons.ligado);
  const alternar = (qual: EstadoDoJogo["painel"]) => jogo.mudar({ painel: jogo.ler().painel === qual ? "nenhum" : qual });
  const fechar = () => jogo.mudar({ painel: "nenhum" });

  useEffect(() => {
    const aoApertar = (evento: KeyboardEvent) => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (evento.target instanceof HTMLInputElement) return;
      // Enter num botão é clique nesse botão, não conversa.
      if (evento.key === "Enter" && !(evento.target instanceof HTMLButtonElement)) {
        evento.preventDefault();
        setFalando(true);
      }
      if (evento.key === "Escape") jogo.mudar({ painel: "nenhum" });
      if (evento.key.toLowerCase() === "c") jogo.mudar({ painel: jogo.ler().painel === "espelho" ? "nenhum" : "espelho" });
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
  }, []);

  return (
    <div className="mundo">
      <div className="canto">
        <p className="onde">
          <strong>{lugar ?? "Vale do Arrebol"}</strong>
          <span data-testid="bloco">
            {bloco.x}, {bloco.y}
          </span>
          <Companhia portal={portal} pessoas={pessoas} />
        </p>
        <nav className="botoes" aria-label="Menus">
          <button type="button" aria-pressed={falando} onClick={() => setFalando(!falando)}>
            Conversar
          </button>
          <button type="button" aria-pressed={painel === "espelho"} onClick={() => alternar("espelho")}>
            Aparência
          </button>
          <button type="button" aria-pressed={comSom} aria-label="Som" onClick={() => setComSom(sons.alternar())}>
            {comSom ? "Som" : "Mudo"}
          </button>
          <button type="button" aria-pressed={painel === "creditos"} onClick={() => alternar("creditos")}>
            Créditos
          </button>
          <button type="button" onClick={aoSair}>
            Sair
          </button>
        </nav>
      </div>
      {lugar && <Letreiro key={lugar} lugar={lugar} />}
      <Luta aoAgir={aoAgir} />
      <Conversa linhas={conversa} aberta={falando} aoAbrir={setFalando} aoFalar={aoFalar} />
      {voltando && (
        <p className="aviso" role="alert">
          A conexão caiu. Voltando para o vale...
        </p>
      )}
      {!jaAndou && !falando && painel === "nenhum" && (
        <p className="dica">
          <span className="so-com-mouse">Ande com WASD, com as setas ou clicando no chão. Enter conversa, C abre a aparência.</span>
          <span className="so-com-toque">Toque no chão para andar. Segure para continuar.</span>
        </p>
      )}
      {jaAndou && !jaLutou && !falando && painel === "nenhum" && (
        <p className="dica">
          <span className="so-com-mouse">Clique num inimigo para lutar. Q, E e R são habilidades, espaço esquiva. Saia do vermelho no chão.</span>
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
      {painel === "espelho" && <Espelho aparencia={aparencia} aoFechar={fechar} />}
      {painel === "creditos" && <Creditos aoFechar={fechar} />}
    </div>
  );
}
