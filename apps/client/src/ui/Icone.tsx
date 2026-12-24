import { useEffect, useRef } from "react";
import { desenharIcone, LADO_DO_ICONE, type NomeDeIcone } from "../arte/icones.ts";

export function Icone({ nome }: { nome: NomeDeIcone }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = tela.current?.getContext("2d");
    ctx?.clearRect(0, 0, LADO_DO_ICONE, LADO_DO_ICONE);
    ctx?.drawImage(desenharIcone(nome), 0, 0);
  }, [nome]);
  return <canvas ref={tela} className="icone" width={LADO_DO_ICONE} height={LADO_DO_ICONE} aria-hidden="true" />;
}
