import { type CSSProperties, useEffect, useRef } from "react";
import { type Bolsa, destinoDe, disponiveis, entregaveis, morador, type NomeDeObjetivo, NOMES_DE_MORADOR, BLOCO, covisDoPousoAlto, criarPousoAlto, fichaDe, type Ponto, Terreno, type TipoDeBicho, tipoDe } from "@arrebol/shared";

/** Pixels de mapa por bloco. */
const ESCALA = 5;
const mapa = criarPousoAlto();
const covis = covisDoPousoAlto(mapa).filter((c) => c.tipo !== "boneco");

/** Um grupo de covis do mesmo bicho vira uma etiqueta só, com os níveis que há ali. */
const COR_DO_BICHO: Partial<Record<TipoDeBicho, string>> = { javali: "#ff5a5a", "fogo-fatuo": "#7fe0ff", draugr: "#d58aff" };
const GRUPOS = [...new Set(covis.map((c) => c.tipo))].map((tipo) => {
  const deles = covis.filter((c) => c.tipo === tipo);
  const niveis = deles.map((c) => c.nivel);
  const [menor, maior] = [Math.min(...niveis), Math.max(...niveis)];
  return { tipo, nome: fichaDe(tipo).nome, niveis: menor === maior ? `nível ${menor}` : `níveis ${menor} a ${maior}` };
});

let pronto: HTMLCanvasElement | null = null;
/** O desenho do vale é sempre o mesmo: feito uma vez, na primeira vez que alguém abre o mapa. */
function desenharVale(): HTMLCanvasElement {
  if (pronto) return pronto;
  const tela = document.createElement("canvas");
  tela.width = mapa.largura * ESCALA;
  tela.height = mapa.altura * ESCALA;
  const ctx = tela.getContext("2d");
  if (!ctx) return tela;
  const cores = { [Terreno.Grama]: "#9a6a2f", [Terreno.Terra]: "#c99a62", [Terreno.Agua]: "#3f7fa8" };
  const ponto = (x: number, y: number) => (mapa.terreno[y * (mapa.largura + 1) + x] ?? 0) as Terreno;
  for (let y = 0; y < mapa.altura; y++) {
    for (let x = 0; x < mapa.largura; x++) {
      // Cada bloco se divide em quatro: a cor de cada canto vem do terreno que mora nele.
      for (const [dx, dy, l] of [[0, 0, 3], [1, 0, 2], [0, 1, 3], [1, 1, 2]] as const) {
        ctx.fillStyle = cores[ponto(x + dx, y + dy)];
        ctx.fillRect(x * ESCALA + dx * 3, y * ESCALA + dy * 3, l, dy ? 2 : 3);
      }
    }
  }
  if (mapa.paredao !== null) {
    ctx.fillStyle = "#5f4a63";
    ctx.fillRect(0, 0, tela.width, (mapa.paredao + 4) * ESCALA);
  }
  for (const { tipo, x, y } of mapa.objetos) {
    const ficha = tipoDe(tipo);
    if (ficha.rasteiro) continue;
    const [px, py] = [Math.round((x / BLOCO) * ESCALA), Math.round((y / BLOCO) * ESCALA)];
    if (ficha.copa) {
      // Discretas: no mapa, o que precisa saltar aos olhos são os bichos e a pessoa.
      ctx.fillStyle = tipo.includes("pinheiro") ? "#4c5a3c" : "#83501f";
      ctx.fillRect(px - 2, py - 5, 4, 5);
    } else if (tipo.startsWith("casa") || tipo.startsWith("torre")) {
      ctx.fillStyle = "#3a1f2b";
      ctx.fillRect(px - 11, py - 17, 22, 17);
      ctx.fillStyle = "#b03a34";
      ctx.fillRect(px - 10, py - 16, 20, 9);
      ctx.fillStyle = "#e0b878";
      ctx.fillRect(px - 9, py - 7, 18, 6);
    }
  }
  for (const { tipo, x, y } of covis) {
    const [px, py] = [Math.round((x / BLOCO) * ESCALA), Math.round((y / BLOCO) * ESCALA)];
    ctx.fillStyle = "#17112b";
    ctx.fillRect(px - 5, py - 5, 10, 10);
    ctx.fillStyle = COR_DO_BICHO[tipo] ?? "#ff5a5a";
    ctx.fillRect(px - 3, py - 3, 6, 6);
  }
  pronto = tela;
  return tela;
}

const COR_DO_MORADOR = { calmo: "#9fe8c8", pede: "#ffd24a" } as const;

export function Mapa({ bolsa, nivel, seguindo, bloco, lugar, aoFechar }: {
  bolsa: Bolsa;
  nivel: number;
  seguindo: NomeDeObjetivo | null;
  bloco: Ponto;
  lugar: string | null;
  aoFechar: () => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    if (!ctx) return;
    const [x, y] = [(bloco.x + 0.5) * ESCALA, (bloco.y + 0.5) * ESCALA];
    ctx.drawImage(desenharVale(), 0, 0);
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
  }, [bloco, bolsa, nivel, seguindo]);
  const [largura, altura] = [mapa.largura * BLOCO, mapa.altura * BLOCO];
  return (
    <aside className="painel mapa" aria-label="Mapa">
      <header>
        <h2>{mapa.nome}</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <div className="mapa-tela" style={{ aspectRatio: `${mapa.largura} / ${mapa.altura}` }}>
          <canvas ref={tela} width={mapa.largura * ESCALA} height={mapa.altura * ESCALA} role="img" aria-label={`Você está em ${lugar ?? "lugar sem nome"}`} />
          {mapa.zonas.map((z) => (
            <span key={z.nome} data-aqui={z.nome === lugar} style={{ left: `${((z.x + z.largura / 2) / largura) * 100}%`, top: `${((z.y + z.altura / 2) / altura) * 100}%` }}>
              {z.nome}
            </span>
          ))}
        </div>
        <ul className="legenda">
          <li data-cor="eu">Você</li>
          <li style={{ "--cor": COR_DO_MORADOR.calmo } as CSSProperties}>Moradores</li>
          <li style={{ "--cor": COR_DO_MORADOR.pede } as CSSProperties}>Objetivo</li>
          {GRUPOS.map(({ tipo, nome, niveis }) => (
            <li key={nome} style={{ "--cor": COR_DO_BICHO[tipo] } as CSSProperties}>
              {nome}, {niveis}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
