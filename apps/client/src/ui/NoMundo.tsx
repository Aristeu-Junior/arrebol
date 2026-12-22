import { useEffect, useState } from "react";
import { type EstadoDoJogo, jogo } from "../jogo/estado.ts";
import { Creditos } from "./Creditos.tsx";
import { Espelho } from "./Espelho.tsx";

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

export function NoMundo({ estado, aoSair }: { estado: EstadoDoJogo; aoSair: () => void }) {
  const { painel, lugar, bloco, jaAndou, aparencia, erro } = estado;
  const alternar = (qual: EstadoDoJogo["painel"]) => jogo.mudar({ painel: jogo.ler().painel === qual ? "nenhum" : qual });
  const fechar = () => jogo.mudar({ painel: "nenhum" });

  useEffect(() => {
    const aoApertar = (evento: KeyboardEvent) => {
      if (evento.repeat || evento.ctrlKey || evento.metaKey || evento.altKey) return;
      if (evento.key === "Escape") jogo.mudar({ painel: "nenhum" });
      if (evento.key.toLowerCase() === "c") jogo.mudar({ painel: jogo.ler().painel === "espelho" ? "nenhum" : "espelho" });
    };
    window.addEventListener("keydown", aoApertar);
    return () => window.removeEventListener("keydown", aoApertar);
  }, []);

  return (
    <div className="mundo">
      <div className="canto">
        <p className="onde">
          <strong>{lugar ?? "Vale do Arrebol"}</strong>
          <span data-testid="bloco">
            {bloco.x}, {bloco.y}
          </span>
        </p>
        <nav className="botoes" aria-label="Menus">
          <button type="button" aria-pressed={painel === "espelho"} onClick={() => alternar("espelho")}>
            Aparência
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
      {!jaAndou && painel === "nenhum" && (
        <p className="dica">
          <span className="so-com-mouse">Ande com WASD, com as setas ou clicando no chão. C abre a aparência.</span>
          <span className="so-com-toque">Toque no chão para andar. Segure para continuar.</span>
        </p>
      )}
      {erro && (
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
