import { useSyncExternalStore } from "react";
import type { Painel } from "../jogo/estado.ts";
import { type AcaoDeTecla, teclaDe, teclas } from "../jogo/teclas.ts";
import { IconeDoMenu } from "./Icone.tsx";
import type { IconeDeMenu } from "../arte/iconesDeMenu.ts";

const BOTOES: readonly { painel: Painel; nome: string; icone: IconeDeMenu; acao?: AcaoDeTecla }[] = [
  { painel: "ficha", nome: "Personagem", icone: "personagem", acao: "ficha" },
  { painel: "mochila", nome: "Mochila", icone: "mochila", acao: "mochila" },
  { painel: "habilidades", nome: "Habilidades", icone: "habilidades", acao: "habilidades" },
  { painel: "diario", nome: "Diário", icone: "diario", acao: "diario" },
  { painel: "mapa", nome: "Mapa", icone: "mapa", acao: "mapa" },
];

/** Os menus do jogo, um ícone para cada um, com a tecla ao lado. */
export function Doca({ painel, novidades, falando, aoAbrir, aoFalar }: {
  painel: Painel;
  /** Quantas coisas esperam a pessoa em cada menu. */
  novidades: Partial<Record<Painel, number>>;
  falando: boolean;
  aoAbrir: (qual: Painel) => void;
  aoFalar: () => void;
}) {
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  return (
    <nav className="doca" aria-label="Menus">
      {BOTOES.map(({ painel: qual, nome, icone, acao }) => {
        const novas = novidades[qual] ?? 0;
        return (
          <button key={qual} type="button" aria-pressed={painel === qual} aria-label={nome} data-nome={nome} data-novidade={novas > 0} onClick={() => aoAbrir(qual)}>
            <IconeDoMenu nome={icone} />
            {novas > 0 && <span className="novidade">{novas}</span>}
            {acao && <kbd className="so-com-mouse">{teclaDe(acao, atuais)}</kbd>}
          </button>
        );
      })}
      <button type="button" aria-pressed={falando} aria-label="Conversa" data-nome="Conversa" onClick={aoFalar}>
        <IconeDoMenu nome="conversa" />
        <kbd className="so-com-mouse">↵</kbd>
      </button>
      <button type="button" aria-pressed={painel === "menu"} aria-expanded={painel === "menu"} aria-label="Opções" data-nome="Opções" onClick={() => aoAbrir("menu")}>
        <IconeDoMenu nome="opcoes" />
        <kbd className="so-com-mouse">Esc</kbd>
      </button>
    </nav>
  );
}
