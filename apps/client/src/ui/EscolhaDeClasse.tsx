import { type Classe, CLASSES, FICHAS, habilidade, kitDaClasse, NOME_DO_ATRIBUTO } from "@arrebol/shared";
import { COR_DA_CLASSE } from "../arte/elementos.ts";
import { Icone } from "./Icone.tsx";

/** As seis classes, com o jeito e as habilidades da escolhida logo abaixo. */
export function EscolhaDeClasse({ classe, aoEscolher }: { classe: Classe; aoEscolher: (classe: Classe) => void }) {
  const { jeito, principal } = FICHAS[classe];
  return (
    <div className="classes">
      <div className="classes-lista" role="group" aria-label="Classe">
        {CLASSES.map((c) => (
          <button key={c} type="button" aria-pressed={c === classe} onClick={() => aoEscolher(c)}>
            <strong style={{ color: COR_DA_CLASSE[c] }}>{FICHAS[c].nome}</strong>
            <span>{FICHAS[c].papel}</span>
          </button>
        ))}
      </div>
      <p className="classes-jeito">
        {jeito} Atributo principal: {NOME_DO_ATRIBUTO[principal]}.
      </p>
      <ul className="classes-kit">
        {kitDaClasse(classe)
          .slice(1)
          .map((nome) => (
            <li key={nome}>
              <Icone nome={nome} />
              <span>{habilidade(nome).nome}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}
