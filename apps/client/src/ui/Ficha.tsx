import { type CSSProperties, useState } from "react";
import {
  type Aparencia, type Atributo, ATRIBUTOS, type Atributos, atributosDe, type Classe, experienciaPara, type Ficha as DadosDaFicha, FICHAS, NIVEL_MAXIMO, NOME_DO_ATRIBUTO,
  type Numeros, numerosDe, PARA_QUE_SERVE, pontosLivres, RACAS, SEM_PONTOS,
} from "@arrebol/shared";
import { COR_DA_CLASSE } from "../arte/elementos.ts";
import { EscolhaDeClasse } from "./EscolhaDeClasse.tsx";
import { DaRaca } from "./DaRaca.tsx";
import { Retrato } from "./Retrato.tsx";
import { Fechar } from "./Fechar.tsx";

const porcento = (n: number) => `${(n * 100).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
/** O que a ficha mostra, e como cada número é lido. */
const LINHAS: readonly { nome: string; ler: (n: Numeros) => string }[] = [
  { nome: "Vida", ler: (n) => String(n.vida) },
  { nome: "Dano", ler: (n) => porcento(n.dano) },
  { nome: "Cura e escudos", ler: (n) => porcento(n.cura) },
  { nome: "Chance de crítico", ler: (n) => porcento(n.critico) },
  { nome: "Força do crítico", ler: (n) => porcento(n.danoCritico) },
  { nome: "Rapidez do golpe", ler: (n) => porcento(n.ritmo) },
  { nome: "Fôlego", ler: (n) => porcento(n.alento) },
  { nome: "Espera das habilidades", ler: (n) => porcento(n.recarga) },
  { nome: "Sofre de golpes físicos", ler: (n) => porcento(n.sofreFisico) },
  { nome: "Sofre de elementos", ler: (n) => porcento(n.sofreElemento) },
  { nome: "Duração das marcas", ler: (n) => porcento(n.marcas) },
];

export function Ficha({ ficha, aparencia, visitante, aoVerAparencia, aoDistribuir, aoRedistribuir, aoTrocarClasse, aoFechar }: {
  ficha: DadosDaFicha;
  aparencia: Aparencia;
  visitante: boolean;
  aoVerAparencia: () => void;
  aoDistribuir: (pontos: Partial<Atributos>) => void;
  aoRedistribuir: () => void;
  aoTrocarClasse: (classe: Classe) => void;
  aoFechar: () => void;
}) {
  // Pontos escolhidos e ainda não confirmados. Valem só para a ficha em que foram postos.
  const [rascunho, setRascunho] = useState<{ de: DadosDaFicha; pontos: Atributos }>({ de: ficha, pontos: SEM_PONTOS });
  const [trocando, setTrocando] = useState(false);
  const novos = rascunho.de === ficha ? rascunho.pontos : SEM_PONTOS;
  const comNovos: DadosDaFicha = { ...ficha, pontos: Object.fromEntries(ATRIBUTOS.map((a) => [a, ficha.pontos[a] + novos[a]])) as Atributos };
  const [antes, depois] = [numerosDe(ficha), numerosDe(comNovos)];
  const [base, final] = [atributosDe(ficha), atributosDe(comNovos)];
  const livres = pontosLivres(comNovos);
  const mudou = ATRIBUTOS.some((a) => novos[a] > 0);
  const { nome, principal } = FICHAS[ficha.classe];
  const falta = experienciaPara(ficha.nivel);
  const mexer = (atributo: Atributo, passo: number) => setRascunho({ de: ficha, pontos: { ...novos, [atributo]: novos[atributo] + passo } });

  return (
    <aside className="painel painel-largo ficha" aria-label="Personagem">
      <header>
        <h2>Personagem</h2>
        <Fechar ao={aoFechar} />
      </header>
      <div className="painel-corpo">
        <div className="ficha-topo">
          <Retrato aparencia={aparencia} />
          <div>
            <strong style={{ color: COR_DA_CLASSE[ficha.classe] }}>{nome}</strong>
            <span>
              {RACAS[ficha.raca].nome} · Nível {ficha.nivel}
            </span>
            <span className="poder" title="Soma do nível e dos atributos">
              Poder <b data-testid="poder">{depois.poder}</b>
              {depois.poder > antes.poder && <em> +{depois.poder - antes.poder}</em>}
            </span>
            <div className="barra barra-experiencia" style={{ "--parte": `${ficha.nivel >= NIVEL_MAXIMO ? 100 : (ficha.experiencia / falta) * 100}%` } as CSSProperties} />
            <span className="quieto">{ficha.nivel >= NIVEL_MAXIMO ? "Nível máximo por enquanto" : `${ficha.experiencia} de ${falta} de experiência`}</span>
          </div>
        </div>
        <button type="button" className="simples" onClick={aoVerAparencia}>
          Mudar a aparência
        </button>
        <DaRaca raca={ficha.raca} nivel={ficha.nivel} />

        <h3>
          Atributos {livres > 0 && <span className="livres">{livres === 1 ? "1 ponto livre" : `${livres} pontos livres`}</span>}
        </h3>
        <ul className="atributos">
          {ATRIBUTOS.map((a) => (
            <li key={a} data-principal={a === principal}>
              <div>
                <strong>{NOME_DO_ATRIBUTO[a]}</strong>
                <span>
                  {a === principal && "Seu dano. "}
                  {PARA_QUE_SERVE[a]}
                </span>
              </div>
              <button type="button" aria-label={`Tirar de ${NOME_DO_ATRIBUTO[a]}`} disabled={novos[a] === 0} onClick={() => mexer(a, -1)}>
                −
              </button>
              <b data-mudou={final[a] > base[a]}>{final[a]}</b>
              <button type="button" aria-label={`Pôr em ${NOME_DO_ATRIBUTO[a]}`} disabled={livres === 0} onClick={() => mexer(a, 1)}>
                +
              </button>
            </li>
          ))}
        </ul>
        <h3>Na luta</h3>
        <dl className="numeros">
          {LINHAS.map(({ nome: rotulo, ler }) => (
            <div key={rotulo}>
              <dt>{rotulo}</dt>
              <dd>
                {ler(antes)}
                {ler(antes) !== ler(depois) && <em> → {ler(depois)}</em>}
              </dd>
            </div>
          ))}
        </dl>
        {ATRIBUTOS.some((a) => ficha.pontos[a] > 0) && (
          <button type="button" className="discreto" onClick={aoRedistribuir}>
            Devolver todos os pontos, de graça por enquanto
          </button>
        )}
        {import.meta.env.MODE === "amostra" && ficha.nivel < NIVEL_MAXIMO && (
          <>
            <button type="button" className="simples" onClick={() => window.dispatchEvent(new CustomEvent("arrebol:subir-de-nivel", { detail: ficha.nivel + 1 }))}>
              Subir um nível (só na versão de teste)
            </button>
            <button type="button" className="simples" onClick={() => window.dispatchEvent(new CustomEvent("arrebol:subir-de-nivel", { detail: NIVEL_MAXIMO }))}>
              Ir ao nível {NIVEL_MAXIMO} e provar as roupas da mochila
            </button>
          </>
        )}
        {visitante && (
          <>
            <button type="button" className="simples" aria-expanded={trocando} onClick={() => setTrocando(!trocando)}>
              Experimentar outra classe
            </button>
            {trocando && <EscolhaDeClasse classe={ficha.classe} aoEscolher={aoTrocarClasse} />}
          </>
        )}
        {mudou && (
          <div className="pe-fixo">
            <ul className="ganhos" aria-label="O que muda">
              {LINHAS.filter(({ ler }) => ler(antes) !== ler(depois)).map(({ nome: rotulo, ler }) => (
                <li key={rotulo}>
                  {rotulo} {ler(antes)} <em>→ {ler(depois)}</em>
                </li>
              ))}
            </ul>
            <div className="lado-a-lado">
              <button type="button" className="simples" onClick={() => setRascunho({ de: ficha, pontos: SEM_PONTOS })}>
                Desfazer
              </button>
              <button type="button" className="entrar" onClick={() => aoDistribuir(Object.fromEntries(ATRIBUTOS.filter((a) => novos[a] > 0).map((a) => [a, novos[a]])))}>
                Confirmar
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
