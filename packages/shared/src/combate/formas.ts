import type { Ponto } from "../mundo/movimento.ts";

/** Área no chão que um golpe atinge. As medidas são em pixels, e a abertura, em graus. */
export type Forma =
  | { tipo: "cone"; alcance: number; abertura: number }
  | { tipo: "circulo"; raio: number }
  | { tipo: "linha"; comprimento: number; largura: number };

/** Direção com tamanho 1. Sem direção, aponta para baixo. */
export function rumo({ x, y }: Ponto): Ponto {
  const tamanho = Math.sqrt(x * x + y * y);
  return tamanho > 0 ? { x: x / tamanho, y: y / tamanho } : { x: 0, y: 1 };
}

/** O alvo conta como um disco de raio `corpo` em volta dos pés. */
export function dentro(forma: Forma, origem: Ponto, mira: Ponto, alvo: Ponto, corpo: number): boolean {
  const [dx, dy] = [alvo.x - origem.x, alvo.y - origem.y];
  const distancia = Math.sqrt(dx * dx + dy * dy);
  if (forma.tipo === "circulo") return distancia <= forma.raio + corpo;
  const { x, y } = rumo(mira);
  const frente = dx * x + dy * y;
  const lado = Math.abs(dy * x - dx * y);
  if (forma.tipo === "linha") {
    return frente >= -corpo && frente <= forma.comprimento + corpo && lado <= forma.largura / 2 + corpo;
  }
  if (distancia > forma.alcance + corpo) return false;
  if (distancia <= corpo) return true;
  // A borda do corpo pode entrar no cone mesmo com o meio fora dele.
  const folga = Math.asin(Math.min(1, corpo / distancia));
  return Math.atan2(lado, frente) <= (forma.abertura * Math.PI) / 360 + folga;
}
