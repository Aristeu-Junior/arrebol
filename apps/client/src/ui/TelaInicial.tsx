import { type FormEvent, useState, useSyncExternalStore } from "react";
import { FASE_ATUAL, limparNome, NOME_DO_JOGO, TAMANHO_DO_NOME, TOTAL_DE_FASES } from "@arrebol/shared";
import { chamarSe, jogo } from "../jogo/estado.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import { descreverConexao } from "./textos.ts";

export function TelaInicial({ portal, nomeGuardado, carregando, erro, aoEntrar }: {
  portal: ConexaoDoPortal;
  nomeGuardado: string;
  carregando: boolean;
  erro: string | null;
  aoEntrar: () => void;
}) {
  const conexao = useSyncExternalStore(portal.ouvir, portal.ler);
  const { titulo, detalhe } = descreverConexao(conexao);

  const [nome, setNome] = useState(nomeGuardado);

  const entrar = (evento: FormEvent) => {
    evento.preventDefault();
    const limpo = limparNome(nome);
    if (nome.trim() && !limpo) {
      jogo.mudar({ erro: `O nome precisa de ${TAMANHO_DO_NOME.minimo} a ${TAMANHO_DO_NOME.maximo} caracteres e pelo menos uma letra.` });
      return;
    }
    chamarSe(limpo ?? "");
    setNome(limpo ?? "");
    aoEntrar();
  };

  return (
    <main className="tela">
      <h1 className="so-leitor">{NOME_DO_JOGO}</h1>
      {erro && (
        <p className="aviso" role="alert">
          {erro}
        </p>
      )}
      <form className="chegada" onSubmit={entrar}>
        <input
          value={nome}
          maxLength={TAMANHO_DO_NOME.maximo}
          placeholder="Seu nome"
          aria-label="Seu nome"
          autoComplete="off"
          spellCheck={false}
          disabled={carregando}
          onChange={(e) => setNome(e.target.value)}
        />
        <button type="submit" className="entrar" disabled={carregando}>
          {carregando ? "Abrindo o vale" : "Entrar no vale"}
        </button>
      </form>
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
        Fase {FASE_ATUAL} de {TOTAL_DE_FASES} · Agora dá para jogar junto
      </p>
    </main>
  );
}
