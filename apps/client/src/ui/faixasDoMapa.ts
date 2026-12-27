/** Peso extra no eixo horizontal para preferir pequenos ajustes na vertical. */
const PESO_HORIZONTAL = 2;

export interface Faixa {
  id: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
}

interface Limites {
  largura: number;
  altura: number;
}

interface Posicao {
  x: number;
  y: number;
}

interface AvaliacaoConflito {
  areaSobreposta: number;
  areaConflito: number;
}

function normalizarZero(valor: number): number {
  return valor === 0 ? 0 : valor;
}

function arredondar(valor: number): number {
  return normalizarZero(Math.round(valor));
}

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.max(minimo, Math.min(maximo, valor));
}

function vaoHorizontal(ax: number, aLargura: number, bx: number, bLargura: number): number {
  return Math.max(ax - (bx + bLargura), bx - (ax + aLargura));
}

function vaoVertical(ay: number, aAltura: number, by: number, bAltura: number): number {
  return Math.max(ay - (by + bAltura), by - (ay + aAltura));
}

function conflitaCom(
  x: number,
  y: number,
  largura: number,
  altura: number,
  outra: Faixa,
  folga: number,
): boolean {
  return (
    vaoHorizontal(x, largura, outra.x, outra.largura) < folga &&
    vaoVertical(y, altura, outra.y, outra.altura) < folga
  );
}

function dentroDosLimites(
  x: number,
  y: number,
  largura: number,
  altura: number,
  limites: Limites,
): boolean {
  return x >= 0 && y >= 0 && x + largura <= limites.largura && y + altura <= limites.altura;
}

/** Maior coordenada inteira que ainda mantém a faixa dentro do limite. */
function limiteMaximo(total: number, tamanho: number): number {
  let maximo = Math.floor(total - tamanho);
  if (maximo >= 0 && maximo + tamanho > total) maximo -= 1;
  return Math.max(0, normalizarZero(maximo));
}

function temConflitoComAlguma(
  x: number,
  y: number,
  largura: number,
  altura: number,
  colocadas: readonly Faixa[],
  folga: number,
): boolean {
  for (const colocada of colocadas) {
    if (conflitaCom(x, y, largura, altura, colocada, folga)) return true;
  }
  return false;
}

function temConflitoNaEntrada(faixas: readonly Faixa[], indice: number, folga: number): boolean {
  const atual = faixas[indice];
  if (atual === undefined) return false;

  for (let j = 0; j < faixas.length; j += 1) {
    if (j === indice) continue;
    const outra = faixas[j];
    if (outra !== undefined && conflitaCom(atual.x, atual.y, atual.largura, atual.altura, outra, folga)) {
      return true;
    }
  }
  return false;
}

function adicionarNoIntervalo(conjunto: Set<number>, valor: number, maximo: number): void {
  if (valor >= 0 && valor <= maximo) {
    conjunto.add(normalizarZero(valor));
  }
}

function ehPosicaoMelhor(
  custo: number,
  dx: number,
  dy: number,
  x: number,
  y: number,
  melhorCusto: number,
  melhorDx: number,
  melhorDy: number,
  melhorX: number,
  melhorY: number,
): boolean {
  if (custo !== melhorCusto) return custo < melhorCusto;
  if (dx !== melhorDx) return dx < melhorDx;
  if (dy !== melhorDy) return dy < melhorDy;
  if (y !== melhorY) return y < melhorY;
  return x < melhorX;
}

function avaliarConflito(
  x: number,
  y: number,
  largura: number,
  altura: number,
  colocadas: readonly Faixa[],
  folga: number,
): AvaliacaoConflito {
  let areaSobreposta = 0;
  let areaConflito = 0;

  for (const colocada of colocadas) {
    const vaoX = vaoHorizontal(x, largura, colocada.x, colocada.largura);
    const vaoY = vaoVertical(y, altura, colocada.y, colocada.altura);
    if (vaoX < folga && vaoY < folga) {
      const sobreX = Math.min(x + largura, colocada.x + colocada.largura) - Math.max(x, colocada.x);
      const sobreY = Math.min(y + altura, colocada.y + colocada.altura) - Math.max(y, colocada.y);

      const defX = Math.max(0, sobreX + folga);
      const defY = Math.max(0, sobreY + folga);
      areaConflito += defX * defY;

      if (sobreX > 0 && sobreY > 0) {
        areaSobreposta += sobreX * sobreY;
      }
    }
  }

  return { areaSobreposta, areaConflito };
}

function ehFallbackMelhor(
  conflito: AvaliacaoConflito,
  custo: number,
  dx: number,
  dy: number,
  x: number,
  y: number,
  melhorConflito: AvaliacaoConflito,
  melhorCusto: number,
  melhorDx: number,
  melhorDy: number,
  melhorX: number,
  melhorY: number,
): boolean {
  if (conflito.areaSobreposta !== melhorConflito.areaSobreposta) {
    return conflito.areaSobreposta < melhorConflito.areaSobreposta;
  }
  if (conflito.areaConflito !== melhorConflito.areaConflito) {
    return conflito.areaConflito < melhorConflito.areaConflito;
  }
  return ehPosicaoMelhor(custo, dx, dy, x, y, melhorCusto, melhorDx, melhorDy, melhorX, melhorY);
}

function escolherPosicao(
  faixa: Faixa,
  colocadas: readonly Faixa[],
  limites: Limites,
  folga: number,
): Posicao {
  const maxX = limiteMaximo(limites.largura, faixa.largura);
  const maxY = limiteMaximo(limites.altura, faixa.altura);

  const xs = new Set<number>([
    0,
    maxX,
    normalizarZero(limitar(Math.floor(faixa.x), 0, maxX)),
    normalizarZero(limitar(Math.ceil(faixa.x), 0, maxX)),
  ]);
  const ys = new Set<number>([
    0,
    maxY,
    normalizarZero(limitar(Math.floor(faixa.y), 0, maxY)),
    normalizarZero(limitar(Math.ceil(faixa.y), 0, maxY)),
  ]);

  for (const colocada of colocadas) {
    let xEsq = Math.floor(colocada.x - faixa.largura - folga);
    if (colocada.x - (xEsq + faixa.largura) < folga) xEsq -= 1;
    adicionarNoIntervalo(xs, xEsq, maxX);

    let xDir = Math.ceil(colocada.x + colocada.largura + folga);
    if (xDir - (colocada.x + colocada.largura) < folga) xDir += 1;
    adicionarNoIntervalo(xs, xDir, maxX);

    let yCima = Math.floor(colocada.y - faixa.altura - folga);
    if (colocada.y - (yCima + faixa.altura) < folga) yCima -= 1;
    adicionarNoIntervalo(ys, yCima, maxY);

    let yBaixo = Math.ceil(colocada.y + colocada.altura + folga);
    if (yBaixo - (colocada.y + colocada.altura) < folga) yBaixo += 1;
    adicionarNoIntervalo(ys, yBaixo, maxY);
  }

  const ordenarPorProximidade = (origem: number) => (a: number, b: number): number => {
    const diff = Math.abs(a - origem) - Math.abs(b - origem);
    return diff !== 0 ? diff : a - b;
  };

  const listaX = [...xs].sort(ordenarPorProximidade(faixa.x));
  const listaY = [...ys].sort(ordenarPorProximidade(faixa.y));

  let melhorLivre: Posicao | null = null;
  let melhorCusto = Number.POSITIVE_INFINITY;
  let melhorDx = Number.POSITIVE_INFINITY;
  let melhorDy = Number.POSITIVE_INFINITY;

  for (const x of listaX) {
    const dx = Math.abs(x - faixa.x);
    const dxPonderado = dx * PESO_HORIZONTAL;
    const custoX = dxPonderado * dxPonderado;
    if (custoX > melhorCusto) break;

    for (const y of listaY) {
      const dy = Math.abs(y - faixa.y);
      const custo = custoX + dy * dy;
      if (custo > melhorCusto) break;

      if (
        melhorLivre !== null &&
        !ehPosicaoMelhor(custo, dx, dy, x, y, melhorCusto, melhorDx, melhorDy, melhorLivre.x, melhorLivre.y)
      ) {
        continue;
      }

      if (!temConflitoComAlguma(x, y, faixa.largura, faixa.altura, colocadas, folga)) {
        melhorLivre = { x, y };
        melhorCusto = custo;
        melhorDx = dx;
        melhorDy = dy;
      }
    }
  }

  if (melhorLivre !== null) return melhorLivre;

  // Quando não cabe sem conflito, inclui posições encostadas sem folga para minimizar sobreposição.
  for (const colocada of colocadas) {
    adicionarNoIntervalo(xs, Math.floor(colocada.x - faixa.largura), maxX);
    adicionarNoIntervalo(xs, Math.ceil(colocada.x + colocada.largura), maxX);
    adicionarNoIntervalo(ys, Math.floor(colocada.y - faixa.altura), maxY);
    adicionarNoIntervalo(ys, Math.ceil(colocada.y + colocada.altura), maxY);
  }

  const fallbackX = [...xs].sort(ordenarPorProximidade(faixa.x));
  const fallbackY = [...ys].sort(ordenarPorProximidade(faixa.y));

  const xInicial = normalizarZero(limitar(arredondar(faixa.x), 0, maxX));
  const yInicial = normalizarZero(limitar(arredondar(faixa.y), 0, maxY));
  let melhorFallback: Posicao = { x: xInicial, y: yInicial };
  let melhorConflito = avaliarConflito(xInicial, yInicial, faixa.largura, faixa.altura, colocadas, folga);
  let fallbackDx = Math.abs(xInicial - faixa.x);
  let fallbackDy = Math.abs(yInicial - faixa.y);
  let fallbackCusto = (fallbackDx * PESO_HORIZONTAL) ** 2 + fallbackDy * fallbackDy;

  for (const x of fallbackX) {
    const dx = Math.abs(x - faixa.x);
    const custoX = (dx * PESO_HORIZONTAL) ** 2;

    for (const y of fallbackY) {
      const dy = Math.abs(y - faixa.y);
      const custo = custoX + dy * dy;
      const conflito = avaliarConflito(x, y, faixa.largura, faixa.altura, colocadas, folga);

      if (
        ehFallbackMelhor(
          conflito,
          custo,
          dx,
          dy,
          x,
          y,
          melhorConflito,
          fallbackCusto,
          fallbackDx,
          fallbackDy,
          melhorFallback.x,
          melhorFallback.y,
        )
      ) {
        melhorFallback = { x, y };
        melhorConflito = conflito;
        fallbackCusto = custo;
        fallbackDx = dx;
        fallbackDy = dy;
      }
    }
  }

  return melhorFallback;
}

/** Acomoda as faixas dos nomes dentro dos limites do mapa sem sobreposição nem folga menor que a pedida. */
export function acomodarFaixas(
  faixas: readonly Faixa[],
  limites: { largura: number; altura: number },
  folga = 2,
): Faixa[] {
  const total = faixas.length;
  if (total === 0) return [];

  const resultado: (Faixa | undefined)[] = new Array<Faixa | undefined>(total);
  const colocadas: Faixa[] = [];
  const pendentes: number[] = [];

  // Fixa primeiro quem já está dentro dos limites e sem conflito com ninguém.
  for (let i = 0; i < total; i += 1) {
    const faixa = faixas[i];
    if (faixa === undefined) continue;

    const livreNaEntrada =
      dentroDosLimites(faixa.x, faixa.y, faixa.largura, faixa.altura, limites) &&
      !temConflitoNaEntrada(faixas, i, folga);

    if (livreNaEntrada) {
      const x = arredondar(faixa.x);
      const y = arredondar(faixa.y);
      if (
        dentroDosLimites(x, y, faixa.largura, faixa.altura, limites) &&
        !temConflitoComAlguma(x, y, faixa.largura, faixa.altura, colocadas, folga)
      ) {
        const fixada: Faixa = {
          id: faixa.id,
          x,
          y,
          largura: faixa.largura,
          altura: faixa.altura,
        };
        resultado[i] = fixada;
        colocadas.push(fixada);
        continue;
      }
    }

    pendentes.push(i);
  }

  // Ordena de forma determinística, priorizando quem já começou dentro dos limites.
  pendentes.sort((ia, ib) => {
    const a = faixas[ia];
    const b = faixas[ib];
    if (a === undefined || b === undefined) return ia - ib;

    const aFora = dentroDosLimites(a.x, a.y, a.largura, a.altura, limites) ? 0 : 1;
    const bFora = dentroDosLimites(b.x, b.y, b.largura, b.altura, limites) ? 0 : 1;
    if (aFora !== bFora) return aFora - bFora;
    if (a.y !== b.y) return a.y - b.y;
    if (a.x !== b.x) return a.x - b.x;
    return ia - ib;
  });

  for (const indice of pendentes) {
    const faixa = faixas[indice];
    if (faixa === undefined) continue;

    const posicao = escolherPosicao(faixa, colocadas, limites, folga);
    const acomodada: Faixa = {
      id: faixa.id,
      x: posicao.x,
      y: posicao.y,
      largura: faixa.largura,
      altura: faixa.altura,
    };
    resultado[indice] = acomodada;
    colocadas.push(acomodada);
  }

  return faixas.map(
    (faixa, i) =>
      resultado[i] ?? {
        id: faixa.id,
        x: arredondar(faixa.x),
        y: arredondar(faixa.y),
        largura: faixa.largura,
        altura: faixa.altura,
      },
  );
}
