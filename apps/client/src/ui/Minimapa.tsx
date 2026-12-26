import { useEffect, useRef } from "react";
import { BLOCO, type Bolsa, destinoDe, disponiveis, entregaveis, morador, type NomeDeObjetivo, NOMES_DE_MORADOR, type Ponto } from "@arrebol/shared";
import { desenharMundo, ESCALA } from "./Mapa.tsx";
import { dentroDoCirculo, posicaoNoMinimapa, RAIO, recorteDoMundo, setaNaBorda, TAMANHO } from "./minimapa.ts";

const FUNDO = "#17112b";
const COR_DO_MORADOR = { calmo: "#9fe8c8", pede: "#ffd24a" } as const;

/** Minimapa redondo no canto da tela, centrado na pessoa. */
export function Minimapa({ bloco, bolsa, nivel, seguindo, aoAbrir }: {
  bloco: Ponto;
  bolsa: Bolsa;
  nivel: number;
  seguindo: NomeDeObjetivo | null;
  aoAbrir: () => void;
}) {
  const tela = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, TAMANHO, TAMANHO);
    ctx.save();
    ctx.beginPath();
    ctx.arc(RAIO, RAIO, RAIO, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = FUNDO;
    ctx.fillRect(0, 0, TAMANHO, TAMANHO);

    ctx.imageSmoothingEnabled = false;
    const mundo = desenharMundo(true);
    const { sx, sy, sw, sh, dx, dy, dw, dh } = recorteDoMundo(bloco, { largura: mundo.width, altura: mundo.height }, ESCALA);
    if (sw > 0 && sh > 0) ctx.drawImage(mundo, sx, sy, sw, sh, dx, dy, dw, dh);

    for (const quem of NOMES_DE_MORADOR) {
      const { onde } = morador(quem);
      const ponto = posicaoNoMinimapa(bloco, { x: onde.x / BLOCO, y: onde.y / BLOCO });
      if (!dentroDoCirculo(ponto)) continue;
      const chama = entregaveis(bolsa, quem).length + disponiveis(bolsa, nivel, quem).length > 0;
      const lado = chama ? 4 : 3;
      const [px, py] = [Math.round(ponto.x - lado / 2), Math.round(ponto.y - lado / 2)];
      ctx.fillStyle = FUNDO;
      ctx.fillRect(px - 1, py - 1, lado + 2, lado + 2);
      ctx.fillStyle = chama ? COR_DO_MORADOR.pede : COR_DO_MORADOR.calmo;
      ctx.fillRect(px, py, lado, lado);
    }

    if (seguindo) {
      const { onde } = destinoDe(bolsa, seguindo);
      const alvo = posicaoNoMinimapa(bloco, { x: onde.x / BLOCO, y: onde.y / BLOCO });
      if (dentroDoCirculo(alvo)) {
        const [px, py] = [Math.round(alvo.x), Math.round(alvo.y)];
        for (const [raio, grosso, cor] of [[8, 4, FUNDO], [8, 2, COR_DO_MORADOR.pede]] as const) {
          ctx.strokeStyle = cor;
          ctx.lineWidth = grosso;
          ctx.strokeRect(px - raio, py - raio, raio * 2, raio * 2);
        }
      } else {
        const seta = setaNaBorda(alvo);
        ctx.save();
        ctx.translate(seta.x, seta.y);
        ctx.rotate(seta.angulo);
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -5);
        ctx.lineTo(-4, 5);
        ctx.closePath();
        ctx.lineJoin = "round";
        ctx.lineWidth = 3;
        ctx.strokeStyle = FUNDO;
        ctx.stroke();
        ctx.fillStyle = COR_DO_MORADOR.pede;
        ctx.fill();
        ctx.restore();
      }
    }

    for (const [raio, cor] of [[4, FUNDO], [3, "#ffffff"], [2, "#4fd06a"]] as const) {
      ctx.fillStyle = cor;
      ctx.fillRect(RAIO - raio, RAIO - raio, raio * 2, raio * 2);
    }

    ctx.restore();
  }, [bloco, bolsa, nivel, seguindo]);

  return (
    <button type="button" className="minimapa" aria-label="Abrir o minimapa" onClick={aoAbrir}>
      <canvas ref={tela} width={TAMANHO} height={TAMANHO} aria-hidden="true" />
    </button>
  );
}
