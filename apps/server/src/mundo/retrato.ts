import {
  type BichoNaRede, caminhoPrincipal, CLASSES, codificarCorpo, codificarFicha, DIRECOES, ESCALA_DA_POSICAO, ESTADOS_DO_BICHO, type JogadorNaRede, TIPOS_DE_BICHO,
} from "@arrebol/shared";
import type { Bicho } from "./Bicho.ts";
import type { Heroi } from "./Luta.ts";

type DaLuta = Omit<Required<JogadorNaRede>, "nome" | "visitante" | "aparencia" | "ausente" | "bolsa">;

/** Uma pessoa e um bicho do jeito que viajam pela rede. */
export function retratarHeroi({ corpo, ficha, numeros, vida, escudo, marcas, bencaos }: Heroi): DaLuta {
  return {
    x: Math.round(corpo.posicao.x * ESCALA_DA_POSICAO),
    y: Math.round(corpo.posicao.y * ESCALA_DA_POSICAO),
    direcao: DIRECOES.indexOf(corpo.direcao),
    classe: CLASSES.indexOf(ficha.classe),
    nivel: ficha.nivel,
    vida: Math.ceil(vida),
    vidaMaxima: numeros.vida,
    escudo: Math.ceil(escudo),
    marcas: marcas.bits,
    bencaos: bencaos.bits,
    caminho: (caminhoPrincipal(ficha.classe, ficha.caminhos) ?? -1) + 1,
    ultimo: corpo.ultimo,
    corpo: codificarCorpo(corpo.corpo),
    ficha: codificarFicha(ficha),
  };
}

export function retratarBicho(bicho: Bicho, tempo: number): BichoNaRede {
  return {
    tipo: TIPOS_DE_BICHO.indexOf(bicho.tipo),
    nivel: bicho.nivel,
    x: Math.round(bicho.posicao.x * ESCALA_DA_POSICAO),
    y: Math.round(bicho.posicao.y * ESCALA_DA_POSICAO),
    direcao: DIRECOES.indexOf(bicho.direcao),
    vida: Math.ceil(bicho.vida),
    marcas: bicho.estados.bits,
    estado: ESTADOS_DO_BICHO.indexOf(bicho.estado(tempo)),
  };
}
