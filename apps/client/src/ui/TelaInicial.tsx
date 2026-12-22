import { useSyncExternalStore } from "react";
import { FASE_ATUAL, NOME_DO_JOGO, TOTAL_DE_FASES } from "@arrebol/shared";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { descreverConexao } from "./textos.ts";

export function TelaInicial({ portal, carregando, erro, aoEntrar }: {
  portal: ConexaoDoPortal;
  carregando: boolean;
  erro: string | null;
  aoEntrar: () => void;
}) {
  const conexao = useSyncExternalStore(portal.ouvir, portal.ler);
  const { titulo, detalhe } = descreverConexao(conexao);

  return (
    <main className="tela">
      <h1 className="so-leitor">{NOME_DO_JOGO}</h1>
      {erro && (
        <p className="aviso" role="alert">
          {erro}
        </p>
      )}
      <button type="button" className="entrar" onClick={aoEntrar} disabled={carregando}>
        {carregando ? "Abrindo o vale" : "Entrar no vale"}
      </button>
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
        Fase {FASE_ATUAL} de {TOTAL_DE_FASES} · Por enquanto cada um anda sozinho
      </p>
    </main>
  );
}
