import { useEffect, useSyncExternalStore } from "react";
import { jogo } from "../jogo/estado.ts";
import { atualizarConta } from "../rede/conta.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import type { Ingresso } from "../rede/vale.ts";
import { NoMundo } from "./NoMundo.tsx";
import { TelaInicial } from "./TelaInicial.tsx";

export function Interface({ portal, aoEntrar, aoSair, aoFalar, aoAgir }: {
  portal: ConexaoDoPortal;
  aoEntrar: (ingresso: Ingresso) => void;
  aoSair: () => void;
  aoFalar: (texto: string) => void;
  aoAgir: (qual: number) => void;
}) {
  const estado = useSyncExternalStore(jogo.ouvir, jogo.ler);
  useEffect(() => portal.iniciar(), [portal]);
  // Pergunta quem é a pessoa assim que o servidor acorda, e de novo se ele voltar com o banco ligado.
  const noAr = useSyncExternalStore(portal.ouvir, portal.ler).situacao === "online";
  useEffect(() => {
    if (noAr && !jogo.ler().conta?.disponivel) void atualizarConta();
  }, [noAr]);
  if (estado.tela === "mundo") return <NoMundo estado={estado} portal={portal} aoSair={aoSair} aoFalar={aoFalar} aoAgir={aoAgir} />;
  return (
    <TelaInicial
      portal={portal}
      resposta={estado.conta}
      codigo={estado.codigo}
      carregando={estado.tela === "carregando"}
      erro={estado.erro}
      aoEntrar={aoEntrar}
    />
  );
}
