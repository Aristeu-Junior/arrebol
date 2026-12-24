import { type Bolsa, emAndamento, item, type NomeDeItem, type NomeDeObjetivo, NOMES_DE_ITEM, NOMES_DE_OBJETIVO, objetivo, progresso } from "@arrebol/shared";
import { IconeDeItem, IconeDeMoeda } from "./Icone.tsx";
import { Premio } from "./Prosa.tsx";

/** O que a pessoa carrega e o que ainda tem a fazer. */
export function Mochila({ bolsa, seguindo, aoUsar, aoSeguir, aoFechar }: {
  bolsa: Bolsa;
  seguindo: NomeDeObjetivo | null;
  aoUsar: (qual: NomeDeItem) => void;
  aoSeguir: (qual: NomeDeObjetivo) => void;
  aoFechar: () => void;
}) {
  const coisas = NOMES_DE_ITEM.filter((n) => (bolsa.itens[n] ?? 0) > 0);
  const andando = emAndamento(bolsa);
  return (
    <aside className="painel mochila" aria-label="Mochila">
      <header>
        <h2>Mochila</h2>
        <span className="ouro">
          <IconeDeMoeda /> {bolsa.ouro}
        </span>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <h3>Objetivos</h3>
        {andando.length === 0 && <p className="quieto">Nada por agora. Quem tem algo a pedir fica com um sinal amarelo sobre a cabeça.</p>}
        <ul className="objetivos">
          {andando.map((nome) => {
            const { feito, de } = progresso(bolsa, nome);
            const o = objetivo(nome);
            return (
              <li key={nome}>
                <button type="button" aria-pressed={nome === seguindo} onClick={() => aoSeguir(nome)}>
                  <strong>{o.nome}</strong>
                  <span>
                    {o.resumo}
                    {o.meta.tipo !== "falar" && ` (${feito} de ${de})`}
                  </span>
                  <Premio de={nome} />
                </button>
              </li>
            );
          })}
        </ul>
        <p className="quieto">
          Feitos: {bolsa.feitos.length} de {NOMES_DE_OBJETIVO.length}
        </p>
        <h3>Coisas</h3>
        {coisas.length === 0 && <p className="quieto">Vazia. A feira fica em volta da praça.</p>}
        <ul className="balcao">
          {coisas.map((nome) => {
            const { nome: titulo, descricao, uso } = item(nome);
            return (
              <li key={nome}>
                <IconeDeItem item={nome} />
                <div>
                  <strong>
                    {titulo} <span className="quieto">× {bolsa.itens[nome]}</span>
                  </strong>
                  <p>{descricao}</p>
                </div>
                {uso && (
                  <button type="button" aria-label={`Usar ${titulo}`} onClick={() => aoUsar(nome)}>
                    Usar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
