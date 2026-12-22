import {
  CORES_DE_CABELO, CORES_DE_TECIDO, CORPOS, OPCOES, type Parte, RACAS, TRAJES,
} from "@arrebol/shared";
import type { Aparencia } from "@arrebol/shared";
import paletas from "../arte/gerado/paletas.json";
import { vestir } from "../jogo/estado.ts";
import { NOME_DA_COR } from "./nomes.ts";
import { Retrato } from "./Retrato.tsx";

const ROTULOS: readonly (readonly [Parte, string])[] = [
  ["cabeca", "Cabeça"],
  ["tronco", "Tronco"],
  ["pernas", "Pernas"],
  ["pes", "Pés"],
  ["capa", "Capa"],
  ["arma", "Arma"],
  ["escudo", "Escudo"],
];

function Escolha({ rotulo, valor, opcoes, aoMudar }: {
  rotulo: string;
  valor: string;
  opcoes: Readonly<Record<string, string>>;
  aoMudar: (valor: string) => void;
}) {
  const chaves = Object.keys(opcoes);
  const mover = (passo: number) => {
    const proxima = chaves[(chaves.indexOf(valor) + passo + chaves.length) % chaves.length];
    if (proxima) aoMudar(proxima);
  };
  return (
    <div className="escolha" role="group" aria-label={rotulo}>
      <span className="escolha-rotulo">{rotulo}</span>
      <button type="button" aria-label={`${rotulo}: anterior`} onClick={() => mover(-1)}>
        ‹
      </button>
      <span className="escolha-valor" aria-live="polite">
        {opcoes[valor]}
      </span>
      <button type="button" aria-label={`${rotulo}: próximo`} onClick={() => mover(1)}>
        ›
      </button>
    </div>
  );
}

function Cores({ rotulo, valor, cores, paleta, aoMudar }: {
  rotulo: string;
  valor: string;
  cores: readonly string[];
  paleta: "pele" | "cabelo" | "tecido";
  aoMudar: (valor: string) => void;
}) {
  const tons = paletas[paleta].cores as Record<string, string[]>;
  return (
    <fieldset className="cores">
      <legend>{rotulo}</legend>
      {cores.map((cor) => (
        <button
          key={cor}
          type="button"
          className="amostra"
          aria-label={NOME_DA_COR[cor] ?? cor}
          title={NOME_DA_COR[cor] ?? cor}
          aria-pressed={cor === valor}
          style={{ background: tons[cor]?.[3] }}
          onClick={() => aoMudar(cor)}
        />
      ))}
    </fieldset>
  );
}

export function Espelho({ aparencia, aoFechar }: { aparencia: Aparencia; aoFechar: () => void }) {
  const raca = RACAS[aparencia.raca];
  const mudar = (chave: keyof Aparencia) => (valor: string) => vestir({ [chave]: valor } as Partial<Aparencia>);
  const nomesDasRacas = Object.fromEntries(Object.entries(RACAS).map(([id, { nome }]) => [id, nome]));

  return (
    <aside className="painel" aria-label="Aparência">
      <header>
        <h2>Aparência</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <Retrato aparencia={aparencia} />
        <div className="trajes" role="group" aria-label="Trajes prontos">
          {Object.entries(TRAJES).map(([id, { nome, traje }]) => (
            <button key={id} type="button" onClick={() => vestir(traje)}>
              {nome}
            </button>
          ))}
        </div>

        <Escolha rotulo="Raça" valor={aparencia.raca} opcoes={nomesDasRacas} aoMudar={mudar("raca")} />
        <Escolha rotulo="Corpo" valor={aparencia.corpo} opcoes={CORPOS} aoMudar={mudar("corpo")} />
        <Cores rotulo="Pele" valor={aparencia.pele} cores={raca.peles} paleta="pele" aoMudar={mudar("pele")} />
        {raca.cabelo && (
          <>
            <Escolha rotulo="Cabelo" valor={aparencia.cabelo} opcoes={OPCOES.cabelo} aoMudar={mudar("cabelo")} />
            <Escolha rotulo="Barba" valor={aparencia.barba} opcoes={OPCOES.barba} aoMudar={mudar("barba")} />
            <Cores rotulo="Cor do cabelo" valor={aparencia.corDoCabelo} cores={CORES_DE_CABELO} paleta="cabelo" aoMudar={mudar("corDoCabelo")} />
          </>
        )}
        <hr />
        {ROTULOS.map(([parte, rotulo]) => (
          <Escolha key={parte} rotulo={rotulo} valor={aparencia[parte]} opcoes={OPCOES[parte]} aoMudar={mudar(parte)} />
        ))}
        <Cores rotulo="Cor do tecido" valor={aparencia.corDoTecido} cores={CORES_DE_TECIDO} paleta="tecido" aoMudar={mudar("corDoTecido")} />
      </div>
    </aside>
  );
}
