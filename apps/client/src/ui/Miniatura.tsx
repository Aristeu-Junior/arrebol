import { useEffect, useRef } from "react";
import type { Aparencia } from "@arrebol/shared";
import { montarBoneco } from "../arte/boneco.ts";

const LADO = 64;
/** Quadro parado, de frente. */
const PARADO = { coluna: 9, linha: 2 };

/** O personagem parado, para listas. */
export function Miniatura({ aparencia }: { aparencia: Aparencia }) {
  const tela = useRef<HTMLCanvasElement>(null);
  // A lista chega de novo do servidor a cada mudança; só redesenha se a roupa for outra.
  const chave = JSON.stringify(aparencia);
  useEffect(() => {
    let vale = true;
    montarBoneco(JSON.parse(chave) as Aparencia).then(
      ({ canvas, celula }) => {
        const ctx = tela.current?.getContext("2d");
        if (!vale || !ctx) return;
        const sobra = (celula - LADO) / 2;
        ctx.clearRect(0, 0, LADO, LADO);
        ctx.drawImage(canvas, PARADO.coluna * celula + sobra, PARADO.linha * celula + sobra, LADO, LADO, 0, 0, LADO, LADO);
      },
      () => undefined, // Sem a figura, o cartão ainda diz quem é.
    );
    return () => {
      vale = false;
    };
  }, [chave]);
  return <canvas ref={tela} className="miniatura" width={LADO} height={LADO} aria-hidden="true" />;
}
