import { useEffect, useRef, useState } from "react";
import type { Aparencia } from "@arrebol/shared";
import { type Boneco, COLUNAS, montarBoneco } from "../arte/boneco.ts";

const VISTAS = [
  { linha: 2, nome: "de frente" },
  { linha: 3, nome: "de lado" },
  { linha: 0, nome: "de costas" },
  { linha: 1, nome: "do outro lado" },
] as const;
const LARGURA = 72;
const ALTURA = 72;

export function Retrato({ aparencia }: { aparencia: Aparencia }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [boneco, setBoneco] = useState<Boneco | null>(null);
  const [vista, setVista] = useState(0);

  // Chega um objeto novo a cada mudança do jogo; só remonta se a roupa for outra.
  const chave = JSON.stringify(aparencia);
  useEffect(() => {
    let vale = true;
    montarBoneco(JSON.parse(chave) as Aparencia).then(
      (novo) => vale && setBoneco(novo),
      () => undefined, // O mundo já avisa o jogador quando uma peça não carrega.
    );
    return () => {
      vale = false;
    };
  }, [chave]);

  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    const { linha } = VISTAS[vista] ?? VISTAS[0];
    if (!ctx || !boneco) return;
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let quadro = 0;
    const desenhar = () => {
      const coluna = parado ? 0 : 1 + (quadro++ % 8);
      const { celula, canvas } = boneco;
      const sobra = (celula - LARGURA) / 2;
      ctx.clearRect(0, 0, LARGURA, ALTURA);
      ctx.drawImage(canvas, (coluna % COLUNAS) * celula, linha * celula, celula, celula, -sobra, -sobra, celula, celula);
    };
    desenhar();
    const relogio = setInterval(desenhar, 110);
    return () => clearInterval(relogio);
  }, [boneco, vista]);

  return (
    <button type="button" className="retrato" onClick={() => setVista((v) => (v + 1) % VISTAS.length)} title="Virar o personagem">
      <canvas ref={tela} width={LARGURA} height={ALTURA} role="img" aria-label={`Seu personagem ${VISTAS[vista]?.nome ?? ""}`} />
      <span>Virar</span>
    </button>
  );
}
