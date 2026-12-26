import { BLOCO, type Bolsa, destinoDe, item, morador, type NomeDeItem, type NomeDeMorador, type NomeDeObjetivo, objetivo, type Ponto, progresso } from "@arrebol/shared";
import { IconeDeItem, IconeDeMoeda } from "./Icone.tsx";
import { emPalavras } from "./textos.ts";

/** Embaixo do retrato: o ouro e a comida mais à mão. */
export function Bolso({ bolsa, comida, tecla, aoAbrir, aoComer }: { bolsa: Bolsa; comida: NomeDeItem | null; tecla: string; aoAbrir: () => void; aoComer: () => void }) {
  return (
    <div className="bolso">
      <button type="button" onClick={aoAbrir} aria-label={`Ouro: ${bolsa.ouro}. Abrir a mochila`}>
        <IconeDeMoeda /> <b data-testid="ouro">{bolsa.ouro}</b>
      </button>
      {comida && (
        <button type="button" onClick={aoComer} aria-label={`Comer ${item(comida).nome}`} title={`${item(comida).nome} (${tecla})`}>
          <IconeDeItem item={comida} /> {bolsa.itens[comida]} <kbd className="so-com-mouse">{tecla}</kbd>
        </button>
      )}
    </div>
  );
}

/** Embaixo do minimapa: o objetivo que a pessoa segue, com o lado para onde ir. */
export function Rumo({ bolsa, seguindo, bloco, aoAbrir }: { bolsa: Bolsa; seguindo: NomeDeObjetivo | null; bloco: Ponto; aoAbrir: () => void }) {
  if (!seguindo) return null;
  const { feito, de } = progresso(bolsa, seguindo);
  const destino = destinoDe(bolsa, seguindo);
  const { nome, resumo, meta, para } = objetivo(seguindo);
  const cumpriu = feito >= de && meta.tipo !== "falar";
  return (
    <section className="rumo" aria-label="Objetivo">
      <button type="button" onClick={aoAbrir} data-cumpriu={cumpriu}>
        <strong>{nome}</strong>
        <span>
          {cumpriu ? `Volte a falar com ${morador(para).nome}` : resumo}
          {de > 1 && ` (${feito} de ${de})`}
        </span>
        <span className="quieto">{emPalavras(bloco, { x: destino.onde.x / BLOCO, y: destino.onde.y / BLOCO }, destino.nome)}</span>
      </button>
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
