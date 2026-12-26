import { BLOCO, type Bolsa, destinoDe, item, morador, type NomeDeItem, type NomeDeMorador, type NomeDeObjetivo, objetivo, type Ponto, progresso } from "@arrebol/shared";
import { IconeDeItem, IconeDeMoeda } from "./Icone.tsx";
import { emPalavras } from "./textos.ts";

/** No canto: o ouro, a comida e o objetivo que a pessoa segue, com o lado para onde ir. */
export function Rumo({ bolsa, seguindo, bloco, comida, tecla, aoAbrir, aoComer }: {
  bolsa: Bolsa;
  seguindo: NomeDeObjetivo | null;
  bloco: Ponto;
  comida: NomeDeItem | null;
  tecla: string;
  aoAbrir: () => void;
  aoComer: () => void;
}) {
  const conta = seguindo && progresso(bolsa, seguindo);
  const destino = seguindo && destinoDe(bolsa, seguindo);
  const cumpriu = conta !== null && conta.feito >= conta.de;
  return (
    <section className="rumo" aria-label="Objetivo">
      <div className="rumo-topo">
        <button type="button" onClick={aoAbrir} aria-label={`Mochila, ${bolsa.ouro} de ouro`}>
          <IconeDeMoeda /> <b data-testid="ouro">{bolsa.ouro}</b>
        </button>
        {comida && (
          <button type="button" onClick={aoComer} aria-label={`Comer ${item(comida).nome}`} title={`${item(comida).nome} (${tecla})`}>
            <IconeDeItem item={comida} /> {bolsa.itens[comida]}
          </button>
        )}
      </div>
      {seguindo && conta && destino && (
        <button type="button" className="rumo-objetivo" onClick={aoAbrir}>
          <strong>{objetivo(seguindo).nome}</strong>
          <span>
            {cumpriu && objetivo(seguindo).meta.tipo !== "falar" ? `Volte a falar com ${morador(objetivo(seguindo).para).nome}` : objetivo(seguindo).resumo}
            {conta.de > 1 && ` (${conta.feito} de ${conta.de})`}
          </span>
          <span className="quieto">{emPalavras(bloco, { x: destino.onde.x / BLOCO, y: destino.onde.y / BLOCO }, destino.nome)}</span>
        </button>
      )}
    </section>
  );
}

/** Aparece quando há alguém ao alcance da voz. */
export function Chamado({ quem, tecla, aoFalar }: { quem: NomeDeMorador; tecla: string; aoFalar: () => void }) {
  return (
    <button type="button" className="chamado" onClick={aoFalar}>
      Falar com {morador(quem).nome} <kbd className="so-com-mouse">{tecla}</kbd>
    </button>
  );
}
