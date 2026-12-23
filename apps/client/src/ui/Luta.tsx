import { type CSSProperties, type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  type Elemento, ESQUIVA, fichaDe, FOLEGO_DA_ESQUIVA, FOLEGO_MAXIMO, habilidade, kitDaArma, MARCAS, VIDA_MAXIMA,
} from "@arrebol/shared";
import { COR_DO_ELEMENTO, emTexto, NOME_DO_ELEMENTO } from "../arte/elementos.ts";
import { desenharIcone, LADO_DO_ICONE, type NomeDeIcone } from "../arte/icones.ts";
import { type AlvoNaTela, luta } from "../jogo/luta.ts";

const TECLAS = ["", "Q", "E", "R", "Espaço"] as const;
const REPETE_MS = 90;

function Icone({ nome }: { nome: NomeDeIcone }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    ctx?.clearRect(0, 0, LADO_DO_ICONE, LADO_DO_ICONE);
    ctx?.drawImage(desenharIcone(nome), 0, 0);
  }, [nome]);
  return <canvas ref={tela} width={LADO_DO_ICONE} height={LADO_DO_ICONE} aria-hidden="true" />;
}

const nomes = (elementos: readonly Elemento[]) => elementos.map((e) => NOME_DO_ELEMENTO[e].toLowerCase()).join(" e ");

function Casa({ qual, nome, titulo, falta, segundos, aoAgir }: {
  qual: number;
  nome: NomeDeIcone;
  titulo: string;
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
      data-pronta={falta === 0}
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
      {TECLAS[qual] && <kbd className="so-com-mouse">{TECLAS[qual]}</kbd>}
      {qual === 0 && <kbd className="so-com-mouse">Clique</kbd>}
    </button>
  );
}

function Alvo({ alvo }: { alvo: AlvoNaTela }) {
  const { nome, origem, vida, fraquezas, resistencias } = fichaDe(alvo.tipo);
  return (
    <section className="alvo" aria-label="Alvo">
      <p>
        <strong>{nome}</strong> <span>{origem}</span>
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

function Caido({ levantaEm }: { levantaEm: number }) {
  const [agora, setAgora] = useState(() => performance.now());
  useEffect(() => {
    const relogio = setInterval(() => setAgora(performance.now()), 200);
    return () => clearInterval(relogio);
  }, []);
  const faltam = Math.max(0, Math.ceil((levantaEm - agora) / 1000));
  return (
    <div className="caido" role="alert">
      <strong>Você caiu</strong>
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

/** Vida, fôlego, habilidades e alvo. */
export function Luta({ aoAgir }: { aoAgir: (qual: number) => void }) {
  const { vida, folego, arma, recargas, marcas, alvo, levantaEm } = useSyncExternalStore(luta.ouvir, luta.ler);
  return (
    <>
      <Ferida vida={vida} />
      {alvo && <Alvo alvo={alvo} />}
      <div className="vitais" data-fraca={vida <= VIDA_MAXIMA * 0.3}>
        <div
          className="barra barra-vida"
          role="meter"
          aria-label="Vida"
          aria-valuenow={vida}
          aria-valuemin={0}
          aria-valuemax={VIDA_MAXIMA}
          style={{ "--parte": `${(vida / VIDA_MAXIMA) * 100}%` } as CSSProperties}
        >
          <span data-testid="vida">{vida}</span>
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
        {marcas.length > 0 && (
          <p className="marcas">
            {marcas.map((elemento) => (
              <span key={elemento} style={{ color: emTexto(COR_DO_ELEMENTO[elemento]) }}>
                {MARCAS[elemento]?.nome}
              </span>
            ))}
          </p>
        )}
      </div>
      <div className="casas" role="toolbar" aria-label="Golpes" data-caido={levantaEm !== null}>
        {kitDaArma(arma).map((nome, qual) => {
          const h = habilidade(nome);
          const falta = recargas[qual] ?? 0;
          return (
            <Casa key={nome} qual={qual} nome={nome} titulo={`${h.nome}. ${h.descricao}`} falta={falta} segundos={Math.ceil((falta * h.recarga) / 60)} aoAgir={aoAgir} />
          );
        })}
        <Casa
          qual={ESQUIVA}
          nome="esquiva"
          titulo="Esquiva. Gasta fôlego; no meio dela, nada acerta você."
          falta={folego >= FOLEGO_DA_ESQUIVA ? 0 : 1 - folego / FOLEGO_DA_ESQUIVA}
          segundos={0}
          aoAgir={aoAgir}
        />
      </div>
      {levantaEm !== null && <Caido levantaEm={levantaEm} />}
    </>
  );
}
