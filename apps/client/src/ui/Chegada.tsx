import { useEffect, useState } from "react";
import { criarPousoAlto, type Ponto, BLOCO, type Zona } from "@arrebol/shared";

const DURA_MS = 4600;
const regioes = criarPousoAlto().zonas.filter((z) => z.chegada);

/** A região grande em que o bloco cai. Null é o vale. */
export function regiaoDo(bloco: Ponto): Zona | null {
  const [x, y] = [(bloco.x + 0.5) * BLOCO, (bloco.y + 0.5) * BLOCO];
  return regioes.find((z) => x >= z.x && y >= z.y && x < z.x + z.largura && y < z.y + z.altura) ?? null;
}

/** O nome do lugar, grande, quando se chega a uma região nova. */
export function Chegada({ bloco, nivel }: { bloco: Ponto; nivel: number }) {
  const regiao = regiaoDo(bloco);
  const [mostra, mudar] = useState<Zona | null>(null);
  useEffect(() => {
    if (!regiao) return;
    // Quem só pisa na divisa e volta não precisa do letreiro.
    const chega = setTimeout(() => mudar(regiao), 350);
    return () => clearTimeout(chega);
  }, [regiao]);
  useEffect(() => {
    if (!mostra) return;
    const some = setTimeout(() => mudar(null), DURA_MS);
    return () => clearTimeout(some);
  }, [mostra]);
  if (!mostra?.niveis) return null;
  const [de, ate] = mostra.niveis;
  return (
    <div className="letreiro-da-regiao" role="status" key={mostra.nome} data-perigo={de - nivel >= 4 ? "muito" : de > nivel ? "algum" : "nenhum"}>
      <strong>{mostra.nome}</strong>
      <p>{mostra.chegada}</p>
      <small>
        Níveis {de} a {ate}
        {de - nivel >= 4 ? " · perigoso demais para você agora" : ""}
      </small>
    </div>
  );
}
