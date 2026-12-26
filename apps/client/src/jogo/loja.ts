/** Estado compartilhado entre o mundo (Phaser) e os menus (React). */
export interface Loja<T extends object> {
  ler: () => T;
  mudar: (parte: Partial<T>) => void;
  ouvir: (ouvinte: () => void) => () => void;
}

export function criarLoja<T extends object>(inicial: T): Loja<T> {
  let atual = inicial;
  const ouvintes = new Set<() => void>();
  return {
    ler: () => atual,
    mudar(parte) {
      const chaves = Object.keys(parte) as (keyof T)[];
      if (chaves.every((chave) => Object.is(atual[chave], parte[chave]))) return;
      atual = { ...atual, ...parte };
      for (const ouvinte of ouvintes) ouvinte();
    },
    ouvir(ouvinte) {
      ouvintes.add(ouvinte);
      return () => ouvintes.delete(ouvinte);
    },
  };
}
