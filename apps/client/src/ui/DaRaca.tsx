import { habilidade, NIVEL_DA_RACA, RACA, type Raca } from "@arrebol/shared";
import { Icone } from "./Icone.tsx";

/** O que a raça tem de próprio: dom, fraqueza e a habilidade ativa. */
export function DaRaca({ raca, nivel = 1 }: { raca: Raca; nivel?: number }) {
  const { dom, fraqueza, ativa } = RACA[raca];
  const { nome, descricao } = habilidade(ativa);
  return (
    <div className="dom">
      <p>
        <span>
          <strong>{dom.nome}</strong> {dom.descricao} <span className="fraco">{fraqueza}</span>
        </span>
      </p>
      <p>
        <Icone nome={ativa} />
        <span>
          <strong>{nome}</strong> {descricao} {nivel < NIVEL_DA_RACA && `Abre no nível ${NIVEL_DA_RACA}.`}
        </span>
      </p>
    </div>
  );
}
