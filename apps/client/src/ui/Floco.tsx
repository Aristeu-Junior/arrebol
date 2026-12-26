import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ARVORES, centelhasGastas, centelhasLivres, CUSTO_DO_FLOCO, type Ficha, FICHAS, floco, habilidade, impedimento, MAESTRIA_MAXIMA, NIVEL_MAXIMO, type No, type NomeDeHabilidade, nosDe, type Passivas, PONTAS_PARA_O_CENTRO, provaDe, sabeNo,
} from "@arrebol/shared";
import { COR_DO_ELEMENTO, emTexto } from "../arte/elementos.ts";
import type { NomeDeIcone, NomeDeTalento } from "../arte/icones.ts";
import { sons } from "../arte/som.ts";
import { type Demonstracao, jogo } from "../jogo/estado.ts";
import { teclaDe, teclas } from "../jogo/teclas.ts";
import { ESPACO_NA_BARRA } from "./Habilidades.tsx";
import { Icone, IconeDeNo } from "./Icone.tsx";
import { Magia } from "./Magia.ts";
import { Fechar } from "./Fechar.tsx";

/** Quanto se segura para aprender. */
const CARGA_MS = 1100;
const OURO = 0xffd84a;

const corDe = (ficha: Ficha, no: No) => (no.caminho === null ? OURO : ARVORES[ficha.classe][no.caminho].cor);
const lugar = ({ raio, angulo }: Pick<No, "raio" | "angulo">, r: number) => ({ x: Math.cos((angulo * Math.PI) / 180) * raio * r, y: Math.sin((angulo * Math.PI) / 180) * raio * r });
/** O ícone de um talento que só liga alguma coisa. O mais marcante vem primeiro. */
const LIGA: readonly (readonly [keyof Passivas, NomeDeTalento])[] = [
  ["comum", "t-comum"], ["acuado", "t-acuado"], ["finaliza", "t-finaliza"], ["aoEsquivar", "t-esquivar"], ["aoDerrubar", "t-derrubar"], ["acumula", "t-acumula"], ["devolve", "t-devolve"], ["rouba", "t-rouba"], ["costas", "t-costas"],
  ["contra", "t-contra"], ["elemento", "t-elemento"], ["critico", "t-critico"], ["danoCritico", "t-critico"], ["dor", "t-dor"], ["cura", "t-cura"], ["passo", "t-passo"], ["ritmo", "t-passo"], ["marcas", "t-marcas"], ["vida", "t-vida"], ["dano", "t-dano"],
];
const iconeDe = ({ talento: { abre, muda, combo, sempre } }: No): NomeDeIcone => abre ?? (combo ? combo.usa : ((Object.keys(muda ?? {})[0] as NomeDeHabilidade | undefined) ?? (LIGA.find(([campo]) => sempre?.[campo] !== undefined)?.[1] ?? "talento")));

const TIPO: Readonly<Record<No["tamanho"], string>> = { pequeno: "Reforço", talento: "Talento", combo: "Combo", habilidade: "Nova habilidade", ponta: "Ponta do floco", suprema: "Habilidade suprema" };

/** Quanto cabe na tela. Os nós têm sempre o mesmo tamanho; o que muda é a distância entre eles. */
function useRaio() {
  const medir = () => {
    const largo = window.innerWidth > 760;
    const espaco = Math.min(window.innerWidth - (largo ? 380 : 0), window.innerHeight - 96);
    return Math.max(272, Math.min(430, (espaco - 90) / 2));
  };
  const [raio, setRaio] = useState(medir);
  useEffect(() => {
    const mudou = () => setRaio(medir());
    window.addEventListener("resize", mudou);
    return () => window.removeEventListener("resize", mudou);
  }, []);
  return raio;
}

function porque(ficha: Ficha, no: No, feitos: number): string {
  const motivo = impedimento(ficha.classe, ficha.caminhos, no.id, ficha.nivel, centelhasLivres(ficha), feitos);
  if (motivo === "sabe") return "Você já sabe. É seu para sempre.";
  if (motivo === "longe") return no.caminho === null ? `Complete ${PONTAS_PARA_O_CENTRO} pontas do floco para acender o centro.` : "Aprenda antes um nó ligado a este.";
  if (motivo === "nivel") return `Pede nível ${no.nivel}.`;
  if (motivo === "prova") {
    const pede = provaDe(ficha.classe, ficha.caminhos, no.id);
    return `Os moradores ainda não confiam em você: cumpra ${pede} objetivos (${feitos} de ${pede}).`;
  }
  if (motivo === "centelhas") {
    const faltam = no.custo - centelhasLivres(ficha);
    return faltam === 1 ? "Falta 1 centelha." : `Faltam ${faltam} centelhas.`;
  }
  return "";
}

function saldo({ nivel, maestria }: Ficha) {
  if (nivel < NIVEL_MAXIMO) return `Mais 3 no nível ${nivel + 1}`;
  return maestria < MAESTRIA_MAXIMA ? "A experiência agora vira centelhas" : "Todas as centelhas são suas";
}

/** O botão que se segura: junta energia e só então aprende. */
function Segurar({ cor, aoMudar, aoCompletar }: { cor: string; aoMudar: (parte: number) => void; aoCompletar: () => void }) {
  const [parte, setParte] = useState(0);
  const quadro = useRef(0);
  const parar = () => {
    cancelAnimationFrame(quadro.current);
    setParte(0);
    aoMudar(0);
  };
  useEffect(() => () => cancelAnimationFrame(quadro.current), []);
  const comecar = () => {
    cancelAnimationFrame(quadro.current);
    const inicio = performance.now();
    sons.tocar("magia", 0.7);
    const passo = () => {
      const p = Math.min(1, (performance.now() - inicio) / CARGA_MS);
      setParte(p);
      aoMudar(p);
      if (p < 1) quadro.current = requestAnimationFrame(passo);
      else {
        setParte(0);
        aoMudar(0);
        aoCompletar();
      }
    };
    quadro.current = requestAnimationFrame(passo);
  };
  const apertar = (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    comecar();
  };
  const naTecla = (e: KeyboardEvent) => {
    if ((e.key !== "Enter" && e.key !== " ") || e.repeat) return;
    e.preventDefault();
    comecar();
  };
  return (
    <button type="button" className="segurar" data-carregando={parte > 0} style={{ "--parte": `${parte * 100}%`, "--cor": cor } as CSSProperties} onPointerDown={apertar} onPointerUp={parar} onPointerCancel={parar} onKeyDown={naTecla} onKeyUp={(e) => (e.key === "Enter" || e.key === " ") && parar()}
      onContextMenu={(e) => e.preventDefault()} onClick={(e) => e.detail === 0 && e.preventDefault()}>
      <span>{parte > 0 ? "Continue segurando..." : "Segure para aprender"}</span>
    </button>
  );
}

/** Depois de aprender: a árvore sai da frente e o personagem mostra o que aprendeu. */
function Mostra({ mostra, ficha, aoContinuar }: { mostra: Demonstracao; ficha: Ficha; aoContinuar: () => void }) {
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  const nome = mostra.nomes.at(-1) ?? "soco";
  const h = habilidade(nome);
  const espaco = ficha.barra.indexOf(nome);
  const acao = ESPACO_NA_BARRA[espaco];
  return (
    <div className="mostra" role="status" style={{ "--cor": emTexto(COR_DO_ELEMENTO[h.elemento]) } as CSSProperties}>
      <Icone nome={mostra.combo ? "combo" : nome} />
      <div>
        <span className="mostra-tipo">{mostra.combo ? "Combo novo" : "Você aprendeu"}</span>
        <strong>{mostra.combo ?? h.nome}</strong>
        <p>{mostra.combo ? `${habilidade(mostra.nomes[0] ?? "soco").nome} e, logo depois, ${h.nome}.` : h.descricao}</p>
        {!mostra.combo && <p className="quieto">{espaco > 0 && acao ? <>Já está num botão<span className="so-com-mouse">: <kbd>{teclaDe(acao, atuais)}</kbd></span><span className="so-com-toque">.</span></> : "Ponha num botão em Barra de ação."}</p>}
      </div>
      <button type="button" className="segurar" onClick={aoContinuar}>
        <span>Continuar</span>
      </button>
    </div>
  );
}

/** A árvore de habilidades em forma de floco de neve. */
export function Floco({ ficha, feitos, aoAprender, aoVerBotoes, aoFechar }: { ficha: Ficha; feitos: number; aoAprender: (no: number) => void; aoVerBotoes: () => void; aoFechar: () => void }) {
  const { classe, caminhos, nivel } = ficha;
  const nos = floco(classe);
  const livres = centelhasLivres(ficha);
  const r = useRaio();
  const lado = r * 2 + 130;
  const meio = lado / 2;
  const pode = (no: No) => impedimento(classe, caminhos, no.id, nivel, livres, feitos) === null;
  const [escolhido, setEscolhido] = useState<number>(() => (nos.find(pode) ?? nos.find((n) => impedimento(classe, caminhos, n.id, nivel, livres, feitos) !== "sabe") ?? nos[0])?.id ?? 0);
  const [mostra, setMostra] = useState<Demonstracao | null>(null);
  const [recente, setRecente] = useState<number | null>(null);
  const esperando = useRef<number | null>(null);
  const janela = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const magia = useRef<Magia | null>(null);
  const no = nos[escolhido] ?? nos[0];

  useEffect(() => {
    if (!tela.current) return;
    const m = new Magia(tela.current);
    magia.current = m;
    return () => m.parar();
  }, []);

  // No celular o floco é maior que a tela: abre centrado no que se está olhando.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só ao abrir e ao mudar de tamanho.
  useLayoutEffect(() => {
    const j = janela.current;
    if (!j || !no) return;
    const { x, y } = lugar({ ...no, raio: no.raio * 0.6 }, r);
    j.scrollTo({ left: meio + x - j.clientWidth / 2, top: meio + y - j.clientHeight / 2 });
  }, [r]);

  const ondeFica = (n: No) => {
    const { x, y } = lugar(n, r);
    return { x: meio + x, y: meio + y };
  };

  // O servidor confirmou: acende o nó, corre a luz e mostra o que se aprendeu.
  // biome-ignore lint/correctness/useExhaustiveDependencies: reage à ficha nova, e só a ela.
  useEffect(() => {
    const id = esperando.current;
    const novo = id === null ? undefined : nos[id];
    if (id === null || !novo || !sabeNo(caminhos, id)) return;
    esperando.current = null;
    setRecente(id);
    const cor = corDe(ficha, novo);
    const grande = novo.tamanho !== "pequeno";
    const vizinho = novo.vizinhos.map((v) => nos[v]).find((v) => v && sabeNo(caminhos, v.id));
    magia.current?.acender(vizinho ? ondeFica(vizinho) : { x: meio, y: meio }, ondeFica(novo), cor, novo.tamanho === "suprema" || novo.tamanho === "ponta" ? 3 : grande ? 2 : 1);
    sons.tocar(grande ? "nivel" : "almas", 1);
    const { abre, combo } = novo.talento;
    const seguinte: Demonstracao | null = combo ? { nomes: [combo.depois, combo.usa], combo: combo.nome } : abre ? { nomes: [abre], combo: null } : null;
    const relogio = setTimeout(() => {
      if (!seguinte) return;
      setMostra(seguinte);
      jogo.mudar({ demonstracao: seguinte });
    }, 1000);
    return () => clearTimeout(relogio);
  }, [caminhos.join()]);
  useEffect(() => () => jogo.mudar({ demonstracao: null }), []);

  const continuar = () => {
    setMostra(null);
    jogo.mudar({ demonstracao: null });
  };
  if (!no) return null;
  const cor = corDe(ficha, no);
  const motivo = porque(ficha, no, feitos);
  const gastas = centelhasGastas(classe, caminhos);
  return (
    <section className="floco" aria-label="Árvore de habilidades" data-mostrando={mostra !== null}>
      <header>
        <h2>{FICHAS[classe].nome}</h2>
        <p className="floco-saldo" data-tem={livres > 0}>
          <b data-testid="centelhas">{livres}</b> {livres === 1 ? "centelha" : "centelhas"}
          <span className="so-largo quieto"> · {saldo(ficha)}</span>
        </p>
        <button type="button" onClick={aoVerBotoes}>
          Barra de ação
        </button>
        <Fechar ao={aoFechar} />
      </header>
      <div className="floco-janela" ref={janela}>
        <div className="floco-campo" style={{ width: lado, height: lado }}>
          <svg width={lado} height={lado} aria-hidden="true">
            {/* As facetas de gelo ao fundo. */}
            {[1, 0.77, 0.57, 0.38, 0.2].map((k, i) => (
              <polygon key={k} className="faceta" style={{ opacity: 0.1 + i * 0.05 }} points={Array.from({ length: 12 }, (_, q) => { const { x, y } = lugar({ raio: (q % 2 ? 0.7 : 1.08) * k, angulo: q * 30 - 90 }, r); return `${meio + x},${meio + y}`; }).join(" ")} />
            ))}
            {[0, 1, 2, 3, 4, 5].map((p) => { const n = nos[p * 9]; if (!n) return null; const { x, y } = ondeFica(n); return <line key={p} x1={meio} y1={meio} x2={x} y2={y} className="ligacao" data-estado={sabeNo(caminhos, n.id) ? "feita" : "aberta"} style={{ stroke: emTexto(corDe(ficha, n)) }} />; })}
            {nos.flatMap((n) => n.vizinhos.filter((v) => v > n.id).map((v) => {
              const outro = nos[v];
              if (!outro) return null;
              const [a, b] = [ondeFica(n), ondeFica(outro)];
              const [ca, cb] = [sabeNo(caminhos, n.id), sabeNo(caminhos, v)];
              return <line key={`${n.id}-${v}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="ligacao" data-estado={ca && cb ? "feita" : ca || cb ? "aberta" : "longe"} style={{ stroke: emTexto(corDe(ficha, n)) }} />;
            }))}
          </svg>
          {nos.map((n) => {
            const { x, y } = ondeFica(n);
            const sabe = sabeNo(caminhos, n.id);
            const estado = sabe ? "feito" : pode(n) ? "pode" : impedimento(classe, caminhos, n.id, nivel, livres, feitos) === "longe" ? "longe" : "quase";
            return (
              <button key={n.id} type="button" className="no" data-tamanho={n.tamanho} data-estado={estado} data-recente={recente === n.id} aria-pressed={escolhido === n.id} aria-label={`${n.talento.nome}. ${TIPO[n.tamanho]}${sabe ? ", aprendido" : ""}`}
                style={{ left: x, top: y, "--cor": emTexto(corDe(ficha, n)) } as CSSProperties} onClick={() => setEscolhido(n.id)}>
                {n.tamanho === "pequeno" ? <IconeDeNo nome={n.talento.nome} /> : <Icone nome={iconeDe(n)} />}
                {n.tamanho === "combo" && <span className="no-combo">+</span>}
              </button>
            );
          })}
          <canvas ref={tela} width={lado} height={lado} aria-hidden="true" />
        </div>
      </div>
      <aside className="floco-ficha" style={{ "--cor": emTexto(cor) } as CSSProperties} aria-live="polite">
        <div className="floco-titulo">
          {no.tamanho === "pequeno" ? <IconeDeNo nome={no.talento.nome} /> : <Icone nome={iconeDe(no)} />}
          <div>
            <strong>{no.talento.nome}</strong>
            <span>
              {TIPO[no.tamanho]}
              {no.caminho !== null && ` · ${ARVORES[classe][no.caminho].nome}`}
            </span>
          </div>
        </div>
        <p>{no.talento.descricao}</p>
        <p className="quieto">
          Custa {no.custo} {no.custo === 1 ? "centelha" : "centelhas"} · nível {no.nivel}
          {no.tamanho === "ponta" && !sabeNo(caminhos, no.id) && ` · ${provaDe(classe, caminhos, no.id)} objetivos cumpridos`}
        </p>
        {motivo ? (
          <p className="floco-motivo" data-sabe={sabeNo(caminhos, no.id)}>
            {motivo}
            {sabeNo(caminhos, no.id) && (no.talento.abre || no.talento.combo) && (
              <button type="button" className="simples" onClick={() => {
                const { abre, combo } = no.talento;
                const de: Demonstracao = combo ? { nomes: [combo.depois, combo.usa], combo: combo.nome } : { nomes: [abre ?? "soco"], combo: null };
                setMostra(de);
                jogo.mudar({ demonstracao: de });
              }}>
                Ver de novo
              </button>
            )}
          </p>
        ) : (
          <Segurar key={no.id} cor={emTexto(cor)} aoMudar={(parte) => magia.current?.carregar(ondeFica(no), cor, parte)} aoCompletar={() => { esperando.current = no.id; magia.current?.estalar(ondeFica(no), cor); aoAprender(no.id); }} />
        )}
        <p className="floco-total quieto">
          {nosDe(caminhos).length} de {nos.length} nós · {Math.round((gastas / CUSTO_DO_FLOCO) * 100)}% do floco
        </p>
      </aside>
      {mostra && <Mostra mostra={mostra} ficha={ficha} aoContinuar={continuar} />}
    </section>
  );
}
