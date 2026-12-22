import { CELULA, celulaBloqueada, type Mapa } from "./mapa.ts";
import { cabe, PE, type Ponto } from "./movimento.ts";

const DIAGONAL = Math.SQRT2;
const VIZINHOS = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, DIAGONAL],
  [1, -1, DIAGONAL],
  [-1, 1, DIAGONAL],
  [-1, -1, DIAGONAL],
] as const;

/** Onde os pés ficam quando alguém está no meio da célula. */
const meio = (cx: number, cy: number): Ponto => ({
  x: cx * CELULA + CELULA / 2,
  y: cy * CELULA + CELULA / 2 + PE.altura / 2,
});
const celulaDe = (p: Ponto) => [Math.floor(p.x / CELULA), Math.floor((p.y - PE.altura / 2) / CELULA)] as const;

/** Fila que sempre entrega o item de menor custo. */
class Fila {
  private readonly itens: { custo: number; valor: number }[] = [];
  get vazia() {
    return this.itens.length === 0;
  }
  entrar(valor: number, custo: number) {
    const itens = this.itens;
    let i = itens.push({ custo, valor }) - 1;
    while (i > 0) {
      const pai = (i - 1) >> 1;
      const [a, b] = [itens[pai], itens[i]];
      if (!a || !b || a.custo <= b.custo) break;
      itens[pai] = b;
      itens[i] = a;
      i = pai;
    }
  }
  sair(): number {
    const itens = this.itens;
    const primeiro = itens[0];
    const ultimo = itens.pop();
    if (!primeiro || !ultimo) return -1;
    if (itens.length > 0) {
      itens[0] = ultimo;
      for (let i = 0; ; ) {
        let menor = i;
        for (const filho of [i * 2 + 1, i * 2 + 2]) {
          if ((itens[filho]?.custo ?? Infinity) < (itens[menor]?.custo ?? Infinity)) menor = filho;
        }
        if (menor === i) break;
        const [a, b] = [itens[i], itens[menor]];
        if (!a || !b) break;
        itens[i] = b;
        itens[menor] = a;
        i = menor;
      }
    }
    return primeiro.valor;
  }
}

/** A célula livre mais próxima, para o clique numa árvore ou no meio do rio ainda levar até perto. */
function livreMaisPerto(mapa: Mapa, cx: number, cy: number, alcance = 8): readonly [number, number] | null {
  let melhor: readonly [number, number] | null = null;
  let menor = Infinity;
  for (let dy = -alcance; dy <= alcance; dy++) {
    for (let dx = -alcance; dx <= alcance; dx++) {
      const distancia = dx * dx + dy * dy;
      if (distancia < menor && !celulaBloqueada(mapa, cx + dx, cy + dy)) {
        menor = distancia;
        melhor = [cx + dx, cy + dy];
      }
    }
  }
  return melhor;
}

function linhaLivre(mapa: Mapa, de: Ponto, ate: Ponto): boolean {
  const passos = Math.ceil(Math.hypot(ate.x - de.x, ate.y - de.y) / 4);
  for (let i = 1; i <= passos; i++) {
    const t = i / passos;
    if (!cabe(mapa, de.x + (ate.x - de.x) * t, de.y + (ate.y - de.y) * t)) return false;
  }
  return true;
}

/**
 * Menor caminho entre dois pontos (A*). Devolve só as esquinas, ou null se não der para chegar.
 * `limite` é quantas células podem ser examinadas: protege o servidor de pedidos caros.
 */
export function acharCaminho(mapa: Mapa, de: Ponto, ate: Ponto, limite = 20_000): Ponto[] | null {
  const colunas = mapa.largura * 2;
  const [dx, dy] = celulaDe(de);
  const [ax, ay] = celulaDe(ate);
  const partida = livreMaisPerto(mapa, dx, dy, 2);
  const chegada = livreMaisPerto(mapa, ax, ay);
  if (!partida || !chegada) return null;

  const inicio = partida[1] * colunas + partida[0];
  const fim = chegada[1] * colunas + chegada[0];
  const estimar = (celula: number) => {
    const x = Math.abs((celula % colunas) - chegada[0]);
    const y = Math.abs(Math.floor(celula / colunas) - chegada[1]);
    return Math.max(x, y) + (DIAGONAL - 1) * Math.min(x, y);
  };

  const custo = new Map([[inicio, 0]]);
  const veioDe = new Map<number, number>();
  const fechadas = new Set<number>();
  const fila = new Fila();
  fila.entrar(inicio, estimar(inicio));

  while (!fila.vazia) {
    const atual = fila.sair();
    if (atual === fim) break;
    if (fechadas.has(atual)) continue;
    fechadas.add(atual);
    if (fechadas.size > limite) return null;
    const cx = atual % colunas;
    const cy = Math.floor(atual / colunas);
    for (const [vx, vy, preco] of VIZINHOS) {
      if (celulaBloqueada(mapa, cx + vx, cy + vy)) continue;
      // Na diagonal, os dois lados precisam estar livres: ninguém passa pela quina.
      if (vx !== 0 && vy !== 0 && (celulaBloqueada(mapa, cx + vx, cy) || celulaBloqueada(mapa, cx, cy + vy))) continue;
      const vizinho = (cy + vy) * colunas + cx + vx;
      const novo = (custo.get(atual) ?? 0) + preco;
      if (novo < (custo.get(vizinho) ?? Infinity)) {
        custo.set(vizinho, novo);
        veioDe.set(vizinho, atual);
        fila.entrar(vizinho, novo + estimar(vizinho));
      }
    }
  }
  if (inicio !== fim && !veioDe.has(fim)) return null;

  const pontos: Ponto[] = [];
  for (let celula: number | undefined = fim; celula !== undefined && celula !== inicio; celula = veioDe.get(celula)) {
    pontos.unshift(meio(celula % colunas, Math.floor(celula / colunas)));
  }
  const exato = ax === chegada[0] && ay === chegada[1] && cabe(mapa, ate.x, ate.y);
  if (exato) pontos[Math.max(0, pontos.length - 1)] = { x: ate.x, y: ate.y };

  // Estica o fio: troca o vaivém entre células por retas, sempre que a reta estiver livre.
  const esquinas: Ponto[] = [];
  let origem = de;
  for (let i = 0; i < pontos.length; ) {
    let alcance = i;
    for (let j = i + 1; j < Math.min(pontos.length, i + 40); j++) {
      const alvo = pontos[j];
      if (alvo && linhaLivre(mapa, origem, alvo)) alcance = j;
    }
    const escolhido = pontos[alcance];
    if (!escolhido) break;
    esquinas.push(escolhido);
    origem = escolhido;
    i = alcance + 1;
  }
  return esquinas;
}
