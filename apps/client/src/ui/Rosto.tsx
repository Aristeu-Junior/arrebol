import { useEffect, useRef } from "react";
import type { Aparencia } from "@arrebol/shared";
import { montarBoneco } from "../arte/boneco.ts";

/** Pixels de arte de cada lado: cabe a cabeça, o chapéu e os ombros. */
const LADO = 36;
/** De frente, parado. O topo da janela fica um pouco acima da cabeça. */
const PARADO = { coluna: 9, linha: 2, topo: 6 };

/** O rosto de alguém, dentro de uma moldura. */
export function Rosto({ aparencia, grande = false }: { aparencia: Aparencia; grande?: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const chave = JSON.stringify(aparencia);
  useEffect(() => {
    let vale = true;
    montarBoneco(JSON.parse(chave) as Aparencia).then(
      ({ canvas, celula }) => {
        const ctx = tela.current?.getContext("2d");
        if (!vale || !ctx) return;
        // O corpo tem 64 pixels e fica no meio de uma célula que pode ser maior, por causa das armas.
        const sobra = (celula - 64) / 2;
        ctx.clearRect(0, 0, LADO, LADO);
        ctx.drawImage(canvas, PARADO.coluna * celula + celula / 2 - LADO / 2, PARADO.linha * celula + sobra + PARADO.topo, LADO, LADO, 0, 0, LADO, LADO);
      },
      () => undefined, // Sem a figura, o nome ao lado ainda diz quem é.
    );
    return () => {
      vale = false;
    };
  }, [chave]);
  return <canvas ref={tela} className="rosto" data-grande={grande} width={LADO} height={LADO} aria-hidden="true" />;
}
