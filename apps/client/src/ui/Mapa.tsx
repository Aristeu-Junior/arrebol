import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { BIOMAS, type Bioma, type Bolsa, destinoDe, entradaDe, disponiveis, entregaveis, morador, type NomeDeObjetivo, NOMES_DE_MORADOR, REGIOES, BLOCO, covisDoPousoAlto, criarPousoAlto, fichaDe, type Ponto, Terreno, type TipoDeBicho, tipoDe } from "@arrebol/shared";

/** Pixels de mapa por bloco. */
export const ESCALA = 5;
const mapa = criarPousoAlto();
const covis = covisDoPousoAlto(mapa).filter((c) => c.tipo !== "boneco");
/** Chefes que ninguém marcou no mapa: descobrir onde estão é parte da graça. */
const SEGREDOS: readonly TipoDeBicho[] = ["vampiro", "holandes", "fafnir"];
const COR = { bicho: "#ff5a5a", chefe: "#ff9a3c" } as const;

/** O chão, a mata e as construções de cada bioma, vistos de longe. */
const CORES: Readonly<Record<Bioma, readonly [grama: string, terra: string, agua: string, mata: string]>> = {
  outono: ["#9a6a2f", "#c99a62", "#3f7fa8", "#83501f"], verao: ["#5c8a3a", "#c0a06a", "#3f8fb0", "#3a6430"], primavera: ["#7aa648", "#cdb27c", "#4a9ac0", "#d88aa8"], neve: ["#dfe8f0", "#b0aebc", "#7fb4d8", "#8fa4b8"],
  areia: ["#dcb878", "#c09058", "#3f9ab0", "#8a9a4a"], brejo: ["#5a6438", "#7c6a48", "#3f6a58", "#38432a"], bruma: ["#5c6470", "#847c88", "#4a5e88", "#3a3e4e"], selva: ["#2f7048", "#8a7a4a", "#3a8f98", "#1c4a34"],
  cinza: ["#4c4044", "#7a5e54", "#ff7a2c", "#2c2228"], crepusculo: ["#44645c", "#7c6a74", "#3c5a84", "#28403e"], lunar: ["#6c6690", "#9a90b0", "#5a7ad0", "#4c4674"],
};

/** Quem vive em cada região, dos mais fracos aos mais fortes. O vale vem primeiro. */
interface Lugar { id: string; nome: string; niveis: readonly [number, number]; chegada: string; bichos: { tipo: TipoDeBicho; nome: string; de: number; ate: number; chefe: boolean }[] }
const regioes = mapa.zonas.filter((z) => z.chegada);
const NO_VALE = { nome: "Vale do Arrebol", chegada: "Onde tudo começa. A vila é segura: nenhum inimigo entra." };
const donoDe = ({ x, y }: Ponto) => regioes.find((z) => x >= z.x && y >= z.y && x < z.x + z.largura && y < z.y + z.altura)?.nome ?? NO_VALE.nome;
const LUGARES_DO_MAPA: readonly Lugar[] = [NO_VALE, ...regioes].map(({ nome, chegada = "" }) => {
  const daqui = covis.filter((c) => donoDe(c) === nome);
  const bichos = [...new Set(daqui.map((c) => c.tipo))].flatMap((tipo) => {
    if (SEGREDOS.includes(tipo)) return [];
    const niveis = daqui.filter((c) => c.tipo === tipo).map((c) => c.nivel);
    return [{ tipo, nome: fichaDe(tipo).nome, de: Math.min(...niveis), ate: Math.max(...niveis), chefe: Boolean(fichaDe(tipo).chefe) }];
  });
  bichos.sort((a, b) => a.de - b.de);
  return { id: REGIOES.find((r) => r.nome === nome)?.id ?? "vila", nome, chegada, bichos, niveis: [Math.min(...bichos.map((b) => b.de)), Math.max(...bichos.map((b) => b.ate))] };
});
const NO_VALE_DO_MAPA = LUGARES_DO_MAPA[0];
const faixa = (de: number, ate: number) => (de === ate ? `nível ${de}` : `níveis ${de} a ${ate}`);

const prontos: Partial<Record<"longe" | "perto", HTMLCanvasElement>> = {};
/** O desenho do mundo é sempre o mesmo: feito uma vez de cada jeito. De longe, só o que ainda se lê: chão, construções e chefes. */
export function desenharMundo(perto: boolean): HTMLCanvasElement {
  const pronto = prontos[perto ? "perto" : "longe"];
  if (pronto) return pronto;
  const tela = document.createElement("canvas");
  tela.width = mapa.largura * ESCALA;
  tela.height = mapa.altura * ESCALA;
  const ctx = tela.getContext("2d");
  if (!ctx) return tela;
  const coresDo = (bx: number, by: number) => CORES[BIOMAS[mapa.bioma[Math.min(mapa.altura - 1, by) * mapa.largura + Math.min(mapa.largura - 1, bx)] ?? 0] ?? "outono"];
  const ponto = (x: number, y: number) => (mapa.terreno[y * (mapa.largura + 1) + x] ?? 0) as Terreno;
  for (let y = 0; y < mapa.altura; y++) {
    for (let x = 0; x < mapa.largura; x++) {
      // Cada bloco se divide em quatro: a cor de cada canto vem do terreno que mora nele.
      for (const [dx, dy, l] of [[0, 0, 3], [1, 0, 2], [0, 1, 3], [1, 1, 2]] as const) {
        ctx.fillStyle = coresDo(x, y)[ponto(x + dx, y + dy)] ?? "#000";
        ctx.fillRect(x * ESCALA + dx * 3, y * ESCALA + dy * 3, l, dy ? 2 : 3);
      }
    }
  }
  if (mapa.paredao !== null) {
    ctx.fillStyle = "#5f4a63";
    ctx.fillRect(0, 0, tela.width, (mapa.paredao + 4) * ESCALA);
  }
  for (const { tipo, x, y } of mapa.objetos) {
    const { rasteiro, copa, base } = tipoDe(tipo);
    if (rasteiro || !base || (!perto && base.largura < 90)) continue;
    const [px, py] = [Math.round((x / BLOCO) * ESCALA), Math.round((y / BLOCO) * ESCALA)];
    const l = Math.round((base.largura / BLOCO) * ESCALA);
    if (copa && l < 6) {
      // Discretas: no mapa, o que precisa saltar aos olhos são os bichos e a pessoa.
      ctx.fillStyle = coresDo(Math.floor(x / BLOCO), Math.floor(y / BLOCO))[3];
      ctx.fillRect(px - 2, py - 5, 4, 5);
    } else if (l >= 12) {
      // Construções grandes: paredes, telhado e a borda escura.
      const a = Math.round(l * 0.72);
      ctx.fillStyle = "#2a1a30";
      ctx.fillRect(px - (l >> 1) - 1, py - a - 1, l + 2, a + 2);
      ctx.fillStyle = tipo.startsWith("casa") ? "#b03a34" : "#8a7a8c";
      ctx.fillRect(px - (l >> 1), py - a, l, a >> 1);
      ctx.fillStyle = tipo.startsWith("casa") ? "#e0b878" : "#c4b4b0";
      ctx.fillRect(px - (l >> 1), py - a + (a >> 1), l, a - (a >> 1));
    } else if (l >= 4) {
      ctx.fillStyle = "#3a2c40";
      ctx.fillRect(px - (l >> 1), py - 4, l, 4);
    }
  }
  for (const { tipo, x, y } of covis) {
    const { chefe } = fichaDe(tipo);
    if (SEGREDOS.includes(tipo) || (!perto && !chefe)) continue;
    const [px, py, r] = [Math.round((x / BLOCO) * ESCALA), Math.round((y / BLOCO) * ESCALA), chefe ? 7 : 3];
    ctx.fillStyle = "#17112b";
    ctx.fillRect(px - r - 2, py - r - 2, r * 2 + 4, r * 2 + 4);
    ctx.fillStyle = chefe ? COR.chefe : COR.bicho;
    ctx.fillRect(px - r, py - r, r * 2, r * 2);
    if (chefe) {
      // Uma coroa dentro do marcador.
      ctx.fillStyle = "#7a2438";
      ctx.fillRect(px - 5, py + 1, 10, 3);
      for (const dx of [-5, -1, 3]) ctx.fillRect(px + dx, py - 4, 2, 5);
    }
  }
  prontos[perto ? "perto" : "longe"] = tela;
  return tela;
}

const COR_DO_MORADOR = { calmo: "#9fe8c8", pede: "#ffd24a" } as const;

export function Mapa({ bolsa, nivel, seguindo, bloco, lugar, aoViajar, aoFechar }: {
  bolsa: Bolsa;
  nivel: number;
  seguindo: NomeDeObjetivo | null;
  bloco: Ponto;
  lugar: string | null;
  aoViajar: (para: string) => void;
  aoFechar: () => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [perto, aproximar] = useState(false);
  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    if (!ctx) return;
    const [x, y] = [(bloco.x + 0.5) * ESCALA, (bloco.y + 0.5) * ESCALA];
    ctx.drawImage(desenharMundo(perto), 0, 0);
    const marcar = ({ x: mx, y: my }: Ponto, raio: number, cor: string) => {
      const [px, py] = [Math.round((mx / BLOCO) * ESCALA), Math.round((my / BLOCO) * ESCALA)];
      ctx.fillStyle = "#17112b";
      ctx.fillRect(px - raio - 2, py - raio - 2, raio * 2 + 4, raio * 2 + 4);
      ctx.fillStyle = cor;
      ctx.fillRect(px - raio, py - raio, raio * 2, raio * 2);
    };
    for (const quem of NOMES_DE_MORADOR) {
      const chama = entregaveis(bolsa, quem).length + disponiveis(bolsa, nivel, quem).length > 0;
      marcar(morador(quem).onde, chama ? 3 : 2, chama ? COR_DO_MORADOR.pede : COR_DO_MORADOR.calmo);
    }
    if (seguindo) {
      // Um alvo em volta do lugar do objetivo.
      const { onde } = destinoDe(bolsa, seguindo);
      const [px, py] = [Math.round((onde.x / BLOCO) * ESCALA), Math.round((onde.y / BLOCO) * ESCALA)];
      for (const [raio, grosso, cor] of [[13, 5, "#17112b"], [12, 3, COR_DO_MORADOR.pede]] as const) {
        ctx.strokeStyle = cor;
        ctx.lineWidth = grosso;
        ctx.strokeRect(px - raio, py - raio, raio * 2, raio * 2);
      }
    }
    for (const [raio, cor] of [[6, "#17112b"], [4.5, "#ffffff"], [3, "#4fd06a"]] as const) {
      ctx.fillStyle = cor;
      ctx.fillRect(Math.round(x - raio), Math.round(y - raio), Math.round(raio * 2), Math.round(raio * 2));
    }
  }, [bloco, bolsa, nivel, seguindo, perto]);
  const aqui = donoDe({ x: (bloco.x + 0.5) * BLOCO, y: (bloco.y + 0.5) * BLOCO });
  const [aberto, abrir] = useState(aqui);
  const janela = useRef<HTMLDivElement>(null);
  // De perto, começa com a pessoa no meio.
  useLayoutEffect(() => {
    const j = janela.current;
    if (!j) return;
    j.scrollLeft = ((bloco.x + 0.5) / mapa.largura) * j.scrollWidth - j.clientWidth / 2;
    j.scrollTop = ((bloco.y + 0.5) / mapa.altura) * j.scrollHeight - j.clientHeight / 2;
    // Andar com o mapa aberto não pode puxar a janela da mão de quem olha.
  }, [perto]);
  const [largura, altura] = [mapa.largura * BLOCO, mapa.altura * BLOCO];
  const conhece = (l: Lugar) => l.id === "vila" || bolsa.marcos.includes(l.id);
  const lugarAberto = LUGARES_DO_MAPA.find((l) => l.nome === aberto) ?? LUGARES_DO_MAPA[0];
  const meio = (z: { x: number; y: number; largura: number; altura: number }) => ({ left: `${((z.x + z.largura / 2) / largura) * 100}%`, top: `${((z.y + z.altura / 2) / altura) * 100}%` });
  return (
    <aside className="painel mapa" aria-label="Mapa">
      <header>
        <h2>{mapa.nome}</h2>
        <button type="button" className="fechar" onClick={() => aproximar(!perto)}>
          {perto ? "Ver tudo" : "Aproximar"}
        </button>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <div className="mapa-janela" ref={janela} data-perto={perto}>
          <div className="mapa-tela" style={{ aspectRatio: `${mapa.largura} / ${mapa.altura}` }}>
            <canvas ref={tela} width={mapa.largura * ESCALA} height={mapa.altura * ESCALA} role="img" aria-label={`Você está em ${lugar ?? NO_VALE.nome}`} />
            {mapa.zonas.filter((z) => !z.chegada && (perto || z.nome === lugar)).map((z) => (
              <span key={z.nome} data-aqui={z.nome === lugar} style={meio(z)}>
                {z.nome}
              </span>
            ))}
            {NO_VALE_DO_MAPA && (
              <button type="button" className="regiao" data-aqui={aqui === NO_VALE.nome} aria-pressed={aberto === NO_VALE.nome} style={{ left: "13%", top: "24%" }} onClick={() => abrir(NO_VALE.nome)}>
                {NO_VALE.nome}
                <small>{NO_VALE_DO_MAPA.niveis.join(" a ")}</small>
              </button>
            )}
            {regioes.map((z) => (
              <button key={z.nome} type="button" className="regiao" data-aqui={z.nome === aqui} aria-pressed={z.nome === aberto} data-dificil={(z.niveis?.[0] ?? 1) - nivel >= 4} style={meio(z)} onClick={() => abrir(z.nome)}>
                {z.nome}
                <small>{z.niveis?.join(" a ")}</small>
              </button>
            ))}
          </div>
        </div>
        <div className="mapa-ao-lado">
        <ul className="legenda">
          <li data-cor="eu">Você</li>
          <li style={{ "--cor": COR_DO_MORADOR.calmo } as CSSProperties}>Moradores</li>
          <li style={{ "--cor": COR_DO_MORADOR.pede } as CSSProperties}>Objetivo</li>
          <li style={{ "--cor": COR.bicho } as CSSProperties}>Inimigos</li>
          <li style={{ "--cor": COR.chefe } as CSSProperties}>Chefe</li>
        </ul>
        {lugarAberto && (
          <section className="sobre-o-lugar" aria-label={lugarAberto.nome}>
            <h3>
              {lugarAberto.nome} <small>{faixa(...lugarAberto.niveis)}</small>
            </h3>
            <p>{lugarAberto.chegada}</p>
            {conhece(lugarAberto) && lugarAberto.nome !== aqui && (
              <button
                type="button"
                className="simples"
                onClick={() => {
                  aoViajar(lugarAberto.id);
                  aoFechar();
                }}
              >
                Viajar para {lugarAberto.id === "vila" ? "a vila" : "lá"}
              </button>
            )}
            {!conhece(lugarAberto) && import.meta.env.MODE === "amostra" && (
              <button
                type="button"
                className="simples"
                onClick={() => {
                  window.dispatchEvent(new CustomEvent("arrebol:ir", { detail: entradaDe(lugarAberto.id) ?? mapa.nascer }));
                  aoFechar();
                }}
              >
                Ir para lá sem andar (só na versão de teste)
              </button>
            )}
            {!conhece(lugarAberto) && import.meta.env.MODE !== "amostra" && <p className="quieto">Vá uma vez a pé, e depois você viaja para cá pelo mapa.</p>}
            <ul>
              {lugarAberto.bichos.map((b) => (
                <li key={b.tipo} data-chefe={b.chefe}>
                  {b.nome}, {faixa(b.de, b.ate)}
                </li>
              ))}
            </ul>
          </section>
        )}
        </div>
      </div>
    </aside>
  );
}
