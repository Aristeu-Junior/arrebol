import { type CSSProperties, type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  bencao, type Elemento, ESQUIVA, experienciaPara, type Ficha, fichaDe, FOLEGO_DA_ESQUIVA, FOLEGO_MAXIMO, habilidadeDe, MARCAS, NIVEL_DA_RACA, NIVEL_DO_ESPACO, PULO, RACA, RACIAL, vidaDoBicho,
} from "@arrebol/shared";
import { COR_DA_BENCAO, COR_DO_ELEMENTO, emTexto, NOME_DO_ELEMENTO } from "../arte/elementos.ts";
import type { NomeDeIcone } from "../arte/icones.ts";
import { type AlvoNaTela, luta } from "../jogo/luta.ts";
import { type AcaoDeTecla, teclaDe, teclas } from "../jogo/teclas.ts";
import { Icone } from "./Icone.tsx";

const ACAO_DO_ESPACO: readonly AcaoDeTecla[] = ["golpe", "h1", "h2", "h3", "h4", "h5", "raca", "esquiva", "pulo"];
const REPETE_MS = 90;

const nomes = (elementos: readonly Elemento[]) => elementos.map((e) => NOME_DO_ELEMENTO[e].toLowerCase()).join(" e ");

function Casa({ qual, nome, titulo, tecla, falta, segundos, abreNo = 0, aoAgir }: {
  qual: number;
  nome: NomeDeIcone;
  titulo: string;
  tecla: string;
  /** Nível em que abre, se ainda está fechada. */
  abreNo?: number;
  /** De 0 (pronta) a 1 (acabou de usar). */
  falta: number;
  segundos: number;
  aoAgir: (qual: number) => void;
}) {
  const repetindo = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const soltar = () => clearInterval(repetindo.current);
  useEffect(() => soltar, []);
  const apertar = (evento: PointerEvent) => {
    // Sem isto o botão ganharia o foco e a barra de espaço passaria a apertá-lo.
    evento.preventDefault();
    if (evento.button !== 0) return;
    aoAgir(qual);
    // Segurar o golpe comum continua batendo.
    soltar();
    if (qual === 0) repetindo.current = setInterval(() => aoAgir(0), REPETE_MS);
  };
  return (
    <button
      type="button"
      className="casa"
      data-qual={qual}
      data-pronta={falta === 0 && abreNo === 0}
      data-fechada={abreNo > 0}
      style={{ "--falta": `${falta * 100}%` } as CSSProperties}
      aria-label={titulo.split(".")[0]}
      title={titulo}
      onPointerDown={apertar}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      onPointerLeave={soltar}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => e.detail === 0 && aoAgir(qual)}
    >
      <Icone nome={nome} />
      {segundos > 0 && <span className="casa-segundos">{segundos}</span>}
      {abreNo > 0 ? <span className="casa-nivel">Nível {abreNo}</span> : <kbd className="so-com-mouse">{tecla}</kbd>}
    </button>
  );
}

function Alvo({ alvo }: { alvo: AlvoNaTela }) {
  const { nome, origem, fraquezas, resistencias } = fichaDe(alvo.tipo);
  const vida = vidaDoBicho(alvo.tipo, alvo.nivel);
  return (
    <section className="alvo" aria-label="Alvo">
      <p>
        <strong>{nome}</strong>{" "}
        <span>
          {alvo.tipo !== "boneco" && `Nível ${alvo.nivel} · `}
          {origem}
        </span>
      </p>
      <div className="barra barra-inimigo" style={{ "--parte": `${(alvo.vida / vida) * 100}%` } as CSSProperties} />
      {fraquezas.length > 0 && (
        <p className="alvo-relacoes">
          Fraco contra {nomes(fraquezas)}
          {resistencias.length > 0 && <span className="so-largo"> · resiste a {nomes(resistencias)}</span>}
        </p>
      )}
    </section>
  );
}

function Caido({ levantaEm, porque }: { levantaEm: number; porque: string }) {
  const [agora, setAgora] = useState(() => performance.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(performance.now()), 200);
    return () => clearInterval(relogio);
  }, []);
  const faltam = Math.max(0, Math.ceil((levantaEm - agora) / 1000));
  return (
    <div className="caido" role="alert">
      <strong>Você caiu</strong>
      {porque && <p className="caido-porque">{porque}</p>}
      <p>{faltam > 0 ? `Você acorda na praça em ${faltam}` : "Levantando..."}</p>
    </div>
  );
}

/** Pisca a borda da tela quando a vida cai de repente. */
function Ferida({ vida }: { vida: number }) {
  const antes = useRef(vida);
  const [vez, setVez] = useState(0);
  useEffect(() => {
    if (vida < antes.current - 4) setVez((v) => v + 1);
    antes.current = vida;
  }, [vida]);
  return vez > 0 ? <div key={vez} className="ferida" aria-hidden="true" /> : null;
}

/** Bênçãos e marcas de quem joga, com o tempo escorrendo. O tempo conta a partir de quando apareceram. */
function Efeito({ nome, segundos, cor, ruim, descricao }: { nome: string; segundos: number; cor: string; ruim?: boolean; descricao: string }) {
  return (
    <li data-ruim={ruim} title={descricao} style={{ "--cor": cor, "--dura": `${segundos}s` } as CSSProperties}>
      {nome}
    </li>
  );
}

/** Vida, fôlego, habilidades e alvo. */
export function Luta({ ficha, aoAgir }: { ficha: Ficha; aoAgir: (qual: number) => void }) {
  const { vida, vidaMaxima, escudo, folego, nivel, abertos, presteza, recargas, marcas, bencaos, alvo, levantaEm, derrubadoPor } = useSyncExternalStore(luta.ouvir, luta.ler);
  const falta = experienciaPara(ficha.nivel);
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const tecla = (qual: number) => (qual === 0 ? "Clique" : teclaDe(ACAO_DO_ESPACO[qual] ?? "golpe", atuais));
  return (
    <>
      <Ferida vida={vida} />
      {alvo && <Alvo alvo={alvo} />}
      <div className="vitais" data-fraca={vida <= vidaMaxima * 0.3}>
        <b className="nivel" aria-label={`Nível ${nivel}`}>
          {nivel}
        </b>
        <div
          className="barra barra-vida"
          role="meter"
          aria-label="Vida"
          aria-valuenow={vida}
          aria-valuemin={0}
          aria-valuemax={vidaMaxima}
          style={{ "--parte": `${(vida / vidaMaxima) * 100}%` } as CSSProperties}
        >
          {escudo > 0 && <i className="escudo" style={{ width: `${Math.min(100, (escudo / vidaMaxima) * 100)}%` }} />}
          <span>
            <b data-testid="vida">{vida}</b>
            {escudo > 0 && ` +${escudo}`} / {vidaMaxima}
          </span>
        </div>
        <div
          className="barra barra-folego"
          role="meter"
          aria-label="Fôlego"
          aria-valuenow={folego}
          aria-valuemin={0}
          aria-valuemax={FOLEGO_MAXIMO}
          style={{ "--parte": `${(folego / FOLEGO_MAXIMO) * 100}%` } as CSSProperties}
        />
        <div
          className="barra barra-experiencia"
          role="meter"
          aria-label="Experiência"
          aria-valuenow={ficha.experiencia}
          aria-valuemin={0}
          aria-valuemax={Number.isFinite(falta) ? falta : 0}
          style={{ "--parte": `${Number.isFinite(falta) ? (ficha.experiencia / falta) * 100 : 100}%` } as CSSProperties}
        />
        {marcas.length + bencaos.length > 0 && (
          <ul className="efeitos" aria-label="Efeitos em você">
            {bencaos.map((qual) => {
              const { nome, descricao, segundos } = bencao(qual);
              return <Efeito key={qual} nome={nome} descricao={descricao} segundos={qual === "furia" ? 0 : segundos} cor={emTexto(COR_DA_BENCAO[qual])} />;
            })}
            {marcas.map((elemento) => {
              const marca = MARCAS[elemento];
              return marca && <Efeito key={elemento} ruim nome={marca.nome} descricao={marca.nome} segundos={marca.segundos} cor={emTexto(COR_DO_ELEMENTO[elemento])} />;
            })}
          </ul>
        )}
      </div>
      <div className="casas" role="toolbar" aria-label="Golpes" data-caido={levantaEm !== null}>
        {[...ficha.barra, RACA[ficha.raca].ativa].map((nome, qual) => {
          const h = habilidadeDe(ficha.classe, ficha.caminhos, nome);
          const falta = recargas[qual] ?? 0;
          return (
            <Casa key={nome} qual={qual} nome={nome} titulo={`${h.nome}. ${h.descricao}`} tecla={tecla(qual)} falta={falta}
              segundos={Math.ceil((falta * h.recarga * presteza) / 60)} abreNo={qual === RACIAL ? (nivel < NIVEL_DA_RACA ? NIVEL_DA_RACA : 0) : qual < abertos ? 0 : (NIVEL_DO_ESPACO[qual] ?? 1)} aoAgir={aoAgir} />
          );
        })}
        <Casa
          qual={ESQUIVA}
          nome="esquiva"
          titulo="Esquiva. Gasta fôlego; no meio dela, nada acerta você."
          tecla={tecla(ESQUIVA)}
          falta={folego >= FOLEGO_DA_ESQUIVA ? 0 : 1 - folego / FOLEGO_DA_ESQUIVA}
          segundos={0}
          aoAgir={aoAgir}
        />
        <Casa qual={PULO} nome="pulo" titulo="Pulo." tecla={tecla(PULO)} falta={0} segundos={0} aoAgir={aoAgir} />
      </div>
      {levantaEm !== null && <Caido levantaEm={levantaEm} porque={derrubadoPor} />}
    </>
  );
}
