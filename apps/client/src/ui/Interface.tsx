import { useEffect, useSyncExternalStore } from "react";
import { jogo } from "../jogo/estado.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { NoMundo } from "./NoMundo.tsx";
import { TelaInicial } from "./TelaInicial.tsx";

export function Interface({ portal, aoEntrar, aoSair, aoFalar }: {
  portal: ConexaoDoPortal;
  aoEntrar: () => void;
  aoSair: () => void;
  aoFalar: (texto: string) => void;
}) {
  const estado = useSyncExternalStore(jogo.ouvir, jogo.ler);
  useEffect(() => portal.iniciar(), [portal]);
  if (estado.tela === "mundo") return <NoMundo estado={estado} portal={portal} aoSair={aoSair} aoFalar={aoFalar} />;
  return (
    <TelaInicial
      portal={portal}
      nomeGuardado={estado.nome}
      carregando={estado.tela === "carregando"}
      erro={estado.erro}
      aoEntrar={aoEntrar}
    />
  );
}
