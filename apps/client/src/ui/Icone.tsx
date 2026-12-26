import type { Aparencia, Peca } from "@arrebol/shared";
import { useEffect, useRef } from "react";
import type { Gravura } from "../arte/gravura.ts";
import { gravarMenu, type IconeDeMenu, LADO_DO_MENU } from "../arte/iconesDeMenu.ts";
import { gravarPeca } from "../arte/iconesDePeca.ts";
import { gravarArma, gravarCoisa, gravarIcone, gravarReforco, LADO_DA_COISA, LADO_DO_ICONE, type NomeDeCoisa, type NomeDeIcone } from "../arte/icones.ts";

function Quadro({ chave, gravar, lado = LADO_DO_ICONE, classe = "icone" }: { chave: string; gravar: () => Gravura; lado?: number; classe?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: `chave` já diz qual é o desenho.
  useEffect(() => {
    tela.current?.getContext("2d")?.putImageData(new ImageData(new Uint8ClampedArray(gravar().pixels), lado), 0, 0);
  }, [chave]);
  return <canvas ref={tela} className={classe} width={lado} height={lado} aria-hidden="true" />;
}

export const IconeDoMenu = ({ nome }: { nome: IconeDeMenu }) => <Quadro chave={nome} classe="icone-de-menu" lado={LADO_DO_MENU} gravar={() => gravarMenu(nome)} />;
export const Icone = ({ nome }: { nome: NomeDeIcone }) => <Quadro chave={nome} gravar={() => gravarIcone(nome)} />;
export const IconeDeNo = ({ nome }: { nome: string }) => <Quadro chave={nome} classe="coisa" lado={LADO_DA_COISA} gravar={() => gravarReforco(nome)} />;
export const IconeDeArma = ({ arma }: { arma: Aparencia["arma"] }) => <Quadro chave={arma} gravar={() => gravarArma(arma)} />;
export const IconeDeItem = ({ item }: { item: Exclude<NomeDeCoisa, "moeda"> }) => <Quadro chave={item} classe="coisa" lado={LADO_DA_COISA} gravar={() => gravarCoisa(item)} />;
export const IconeDeMoeda = () => <Quadro chave="moeda" classe="moeda" lado={LADO_DA_COISA} gravar={() => gravarCoisa("moeda")} />;
export const IconeDePeca = ({ peca: { molde, raridade } }: { peca: Pick<Peca, "molde" | "raridade"> }) => <Quadro chave={`${molde}:${raridade}`} gravar={() => gravarPeca(molde, raridade)} />;
