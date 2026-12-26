import { useState, useSyncExternalStore } from "react";
import { FASE_ATUAL, NOME_DO_JOGO, type RespostaDaConta, TOTAL_DE_FASES } from "@arrebol/shared";
import { jogo } from "../jogo/estado.ts";
import { conta } from "../rede/conta.ts";
import type { ConexaoDoPortal } from "../rede/portal.ts";
import type { Ingresso } from "../rede/vale.ts";
import { CodigoDeResgate, PainelDaConta } from "./PainelDaConta.tsx";
import { NovoPersonagem, NovoVisitante, Personagens } from "./Personagens.tsx";
import { descreverConexao } from "./textos.ts";

export function TelaInicial({ portal, resposta, codigo, carregando, erro, aoEntrar }: {
  portal: ConexaoDoPortal;
  resposta: RespostaDaConta | null;
  codigo: string | null;
  carregando: boolean;
  erro: string | null;
  aoEntrar: (ingresso: Ingresso) => void;
}) {
  const conexao = useSyncExternalStore(portal.ouvir, portal.ler);
  const { titulo, detalhe } = descreverConexao(conexao);
  const [porta, setPorta] = useState<"nenhuma" | "conta" | "personagens" | "novo" | "visitante">("nenhuma");
  const fechar = () => setPorta("nenhuma");

  const minha = resposta?.conta ?? null;
  const ultimo = minha?.personagens[0];
  const jogar = (id: string) => {
    fechar();
    jogo.mudar({ nome: minha?.personagens.find((p) => p.id === id)?.nome ?? null });
    aoEntrar({ tipo: "personagem", pedirPasse: () => conta.pedirPasse(id) });
  };
  const visitar = () => setPorta("visitante");

  const principal = carregando
    ? { texto: "Abrindo o vale", fazer: () => undefined }
    : !resposta
      ? { texto: "Um instante", fazer: () => undefined }
      : !resposta.disponivel
        ? { texto: "Jogar como visitante", fazer: visitar }
        : !minha
          ? { texto: "Entrar ou criar conta", fazer: () => setPorta("conta") }
          : ultimo
            ? { texto: `Jogar com ${ultimo.nome}`, fazer: () => jogar(ultimo.id) }
            : { texto: "Criar personagem", fazer: () => setPorta("novo") };

  return (
    <main className="tela">
      <h1 className="so-leitor">{NOME_DO_JOGO}</h1>
      {erro && (
        <p className="aviso" role="alert">
          {erro}
        </p>
      )}
      <div className="chegada">
        <button type="button" className="entrar" onClick={principal.fazer} disabled={carregando || !resposta}>
          {principal.texto}
        </button>
        {!carregando && resposta?.disponivel && (
          <button type="button" className="simples" onClick={minha ? () => setPorta("personagens") : visitar}>
            {minha ? "Personagens" : "Jogar sem conta"}
          </button>
        )}
      </div>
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
        Fase {FASE_ATUAL} de {TOTAL_DE_FASES} · {minha ? "Seu lugar fica guardado" : "Sem conta, nada fica guardado"}
      </p>
      {codigo ? (
        <CodigoDeResgate
          codigo={codigo}
          aoGuardar={() => {
            jogo.mudar({ codigo: null });
            setPorta(ultimo ? "personagens" : "novo");
          }}
        />
      ) : (
        <>
          {porta === "conta" && !minha && <PainelDaConta aoFechar={fechar} />}
          {porta === "personagens" && minha && (
            <Personagens minha={minha} aoFechar={fechar} aoCriar={() => setPorta("novo")} aoJogar={jogar} />
          )}
          {porta === "visitante" && (
            <NovoVisitante
              aoFechar={fechar}
              aoJogar={(aparencia, classe) => {
                fechar();
                jogo.mudar({ nome: null });
                aoEntrar({ tipo: "visitante", aparencia, classe });
              }}
            />
          )}
          {porta === "novo" && minha && <NovoPersonagem aoFechar={fechar} aoCriar={() => setPorta("personagens")} />}
        </>
      )}
    </main>
  );
}
