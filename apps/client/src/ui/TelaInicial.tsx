import { useEffect, useSyncExternalStore } from "react";
import { FASE_ATUAL, NOME_DO_JOGO, TOTAL_DE_FASES } from "@arrebol/shared";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { descreverConexao } from "./textos.ts";

export function TelaInicial({ portal }: { portal: ConexaoDoPortal }) {
  const conexao = useSyncExternalStore(portal.ouvir, portal.ler);
  useEffect(() => portal.iniciar(), [portal]);
  const { titulo, detalhe } = descreverConexao(conexao);

  return (
    <main className="tela">
      <h1 className="so-leitor">{NOME_DO_JOGO}</h1>
      <section className="placa" data-situacao={conexao.situacao}>
        <span className="brasa" aria-hidden="true" />
        <div>
          <p className="placa-titulo" role="status">
            {titulo}
          </p>
          <p className="placa-detalhe">{detalhe}</p>
        </div>
        {conexao.situacao === "desatualizado" && (
          <button type="button" onClick={() => window.location.reload()}>
            Recarregar
          </button>
        )}
      </section>
      <p className="andamento">
        Fase {FASE_ATUAL} de {TOTAL_DE_FASES} · O mundo abre na próxima fase
      </p>
    </main>
  );
}
