import { useState } from "react";
import { sons } from "../arte/som.ts";
import type { Painel } from "../jogo/estado.ts";

/** O menu de pausa: tudo o que não é o jogo em si. */
export function Opcoes({ aoAbrir, aoSair, aoFechar }: { aoAbrir: (qual: Painel) => void; aoSair: () => void; aoFechar: () => void }) {
  const [comSom, setComSom] = useState(sons.ligado);
  return (
    <div className="opcoes">
      <div className="opcoes-placa" role="group" aria-label="Opções">
        <h2>Opções</h2>
        <button type="button" className="opcoes-principal" onClick={aoFechar}>
          Voltar ao jogo
        </button>
        <button type="button" onClick={() => aoAbrir("espelho")}>
          Aparência
        </button>
        <button type="button" onClick={() => aoAbrir("ajustes")}>
          Tela e luta
        </button>
        <button type="button" className="so-com-mouse" onClick={() => aoAbrir("teclas")}>
          Controles
        </button>
        <button type="button" aria-pressed={comSom} aria-label="Som" onClick={() => setComSom(sons.alternar())}>
          Som <em>{comSom ? "ligado" : "desligado"}</em>
        </button>
        <button type="button" onClick={() => aoAbrir("creditos")}>
          Créditos
        </button>
        <button type="button" className="opcoes-sair" onClick={aoSair}>
          Sair
        </button>
      </div>
    </div>
  );
}
