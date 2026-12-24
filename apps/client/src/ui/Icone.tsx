import type { Aparencia } from "@arrebol/shared";
import { useEffect, useRef } from "react";
import type { Gravura } from "../arte/gravura.ts";
import { gravarArma, gravarIcone, LADO_DO_ICONE, type NomeDeIcone } from "../arte/icones.ts";

function Quadro({ chave, gravar }: { chave: string; gravar: () => Gravura }) {
  const tela = useRef<HTMLCanvasElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `chave` já diz qual é o desenho.
  useEffect(() => {
    tela.current?.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(gravar().pixels), LADO_DO_ICONE), 0, 0);
  }, [chave]);
  return <canvas ref={tela} className="icone" width={LADO_DO_ICONE} height={LADO_DO_ICONE} aria-hidden="true" />;
}

export const Icone = ({ nome }: { nome: NomeDeIcone }) => <Quadro chave={nome} gravar={() => gravarIcone(nome)} />;
export const IconeDeArma = ({ arma }: { arma: Aparencia["arma"] }) => <Quadro chave={arma} gravar={() => gravarArma(arma)} />;
