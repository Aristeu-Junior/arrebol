import { type CSSProperties, type PointerEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  APARAR, type Elemento, ESQUIVA, type Ficha, fichaDe, FOLEGO_DA_ESQUIVA, FOLEGO_DO_APARAR, habilidadeDe, NIVEL_DA_RACA, NIVEL_DO_ESPACO, POR_PAGINA, PULO, RACA, RACIAL, TAMANHO_DA_BARRA, vidaDoBicho,
} from "@arrebol/shared";
import { NOME_DO_ELEMENTO } from "../arte/elementos.ts";
import type { NomeDeIcone } from "../arte/icones.ts";
import { type AlvoNaTela, luta } from "../jogo/luta.ts";
import { type AcaoDeTecla, teclaDe, teclas } from "../jogo/teclas.ts";
import { Icone } from "./Icone.tsx";

const ACAO_DO_ESPACO: readonly AcaoDeTecla[] = ["golpe", "h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8", "h9", "h10", "raca", "esquiva", "pulo", "aparar"];
const REPETE_MS = 90;

const nomes = (elementos: readonly Elemento[]) => elementos.map((e) => NOME_DO_ELEMENTO[e].toLowerCase()).join(" e ");

function Casa({ qual, posicao = qual, vazia = false, nome, titulo, tecla, falta, segundos, abreNo = 0, aoAgir }: {
  qual: number;
  /** Lugar na tela: muda quando as fileiras trocam. */
  posicao?: number;
  vazia?: boolean;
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
      data-lugar={posicao}
      data-vazia={vazia}
      data-pronta={falta === 0 && abreNo === 0 && !vazia}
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

/** Habilidades e alvo. A vida e o fôlego ficam em `Eu`. */
export function Luta({ ficha, aoAgir }: { ficha: Ficha; aoAgir: (qual: number) => void }) {
  const { vida, folego, esperaDaGuarda, nivel, abertos, presteza, recargas, alvo, levantaEm, derrubadoPor, pagina } = useSyncExternalStore(luta.ouvir, luta.ler);
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const tecla = (qual: number) => (qual === 0 ? "Clique" : teclaDe(ACAO_DO_ESPACO[qual] ?? "golpe", atuais));
  // Com as fileiras trocadas, as teclas de uma valem pela outra.
  const daTecla = (qual: number) => (pagina === 0 || qual === 0 || qual >= TAMANHO_DA_BARRA ? qual : qual <= POR_PAGINA ? qual + POR_PAGINA : qual - POR_PAGINA);
  const naFrente = (qual: number) => qual === 0 || qual > POR_PAGINA === (pagina === 1);
  const duas = abertos > POR_PAGINA + 1;
  const casa = (qual: number, posicao: number) => {
    const nome = qual === RACIAL ? RACA[ficha.raca].ativa : (ficha.barra[qual] ?? null);
    if (!nome) return <Casa key={`vazia${qual}`} qual={qual} posicao={posicao} nome="vazio" titulo="Botão vazio." tecla={tecla(daTecla(qual))} falta={0} segundos={0} vazia aoAgir={aoAgir} />;
    const h = habilidadeDe(ficha.classe, ficha.caminhos, nome);
    const falta = recargas[qual] ?? 0;
    return (
      <Casa key={nome} qual={qual} posicao={posicao} nome={nome} titulo={`${h.nome}. ${h.descricao}`} tecla={tecla(daTecla(qual))} falta={falta} segundos={Math.ceil((falta * h.recarga * presteza) / 60)}
        abreNo={qual === RACIAL ? (nivel < NIVEL_DA_RACA ? NIVEL_DA_RACA : 0) : qual < abertos ? 0 : (NIVEL_DO_ESPACO[qual] ?? 1)} aoAgir={aoAgir} />
    );
  };
  const espacos = Array.from({ length: TAMANHO_DA_BARRA }, (_, i) => i);
  return (
    <>
      <Ferida vida={vida} />
      {alvo && <Alvo alvo={alvo} />}
      <div className="casas" role="toolbar" aria-label="Golpes" data-caido={levantaEm !== null}>
        {espacos.filter(naFrente).map((qual, i) => casa(qual, i))}
        {casa(RACIAL, RACIAL)}
        <Casa
          qual={ESQUIVA}
          nome="esquiva"
          titulo="Esquiva. Gasta fôlego; no meio dela, nada acerta você."
          tecla={tecla(ESQUIVA)}
          falta={folego >= FOLEGO_DA_ESQUIVA ? 0 : 1 - folego / FOLEGO_DA_ESQUIVA}
          segundos={0}
          aoAgir={aoAgir}
        />
        <Casa
          qual={APARAR}
          nome="aparar"
          titulo="Aparar. Botão direito do mouse, ou este botão, quando o sinal do inimigo ficar dourado: o golpe não fere e ele fica atordoado. Tiro aparado volta. Área no chão não se apara."
          tecla={tecla(APARAR)}
          falta={Math.max(esperaDaGuarda, folego >= FOLEGO_DO_APARAR ? 0 : 1 - folego / FOLEGO_DO_APARAR)}
          segundos={0}
          aoAgir={aoAgir}
        />
        <Casa qual={PULO} nome="pulo" titulo="Pulo." tecla={tecla(PULO)} falta={0} segundos={0} aoAgir={aoAgir} />
        {duas && (
          <button type="button" className="trocar-fileira so-com-toque" aria-label="Trocar as duas fileiras" onPointerDown={(e) => { e.preventDefault(); luta.mudar({ pagina: pagina === 0 ? 1 : 0 }); }}>
            {pagina === 0 ? "2" : "1"}
          </button>
        )}
      </div>
      {duas && (
        <div className="casas segunda-fileira so-largo" role="toolbar" aria-label="Segunda fileira" data-caido={levantaEm !== null}>
          {espacos.filter((qual) => qual > 0 && !naFrente(qual)).map((qual, i) => casa(qual, i + 1))}
        </div>
      )}
      {levantaEm !== null && <Caido levantaEm={levantaEm} porque={derrubadoPor} />}
    </>
  );
}
