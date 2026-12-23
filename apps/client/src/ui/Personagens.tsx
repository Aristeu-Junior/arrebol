import { useState } from "react";
import {
  type Aparencia, type Classe, CLASSES, FICHAS, limparAparencia, MAXIMO_DE_PERSONAGENS, type MinhaConta, type PersonagemDaConta, RACAS, sortearAparencia, TAMANHO_DO_NOME, TRAJES,
} from "@arrebol/shared";
import { conta } from "../rede/conta.ts";
import { classeDeVisitante, guardarVisitante, roupaDeVisitante } from "../jogo/estado.ts";
import { EditorDeAparencia } from "./EditorDeAparencia.tsx";
import { EscolhaDeClasse } from "./EscolhaDeClasse.tsx";
import { Miniatura } from "./Miniatura.tsx";
import { Falha, Porta, useEnvio } from "./Porta.tsx";
import { Retrato } from "./Retrato.tsx";

/** Pede para digitar algo antes de apagar, porque não tem volta. */
function Confirmar({ pergunta, rotulo, tipo, aoApagar, aoDesistir }: {
  pergunta: string;
  rotulo: string;
  tipo: "text" | "password";
  aoApagar: (digitado: string) => Promise<void>;
  aoDesistir: () => void;
}) {
  const [digitado, setDigitado] = useState("");
  const { enviando, erro, enviar } = useEnvio(() => aoApagar(digitado));
  return (
    <form className="formulario confirmar" onSubmit={enviar}>
      <p>{pergunta}</p>
      <label>
        {rotulo}
        <input
          type={tipo}
          value={digitado}
          autoComplete={tipo === "password" ? "current-password" : "off"}
          autoFocus
          required
          onChange={(e) => setDigitado(e.target.value)}
        />
      </label>
      <Falha erro={erro} />
      <div className="lado-a-lado">
        <button type="button" className="simples" onClick={aoDesistir}>
          Desistir
        </button>
        <button type="submit" className="perigo" disabled={enviando}>
          Apagar de vez
        </button>
      </div>
    </form>
  );
}

function Cartao({ personagem, aoJogar }: { personagem: PersonagemDaConta; aoJogar: () => void }) {
  const [apagando, setApagando] = useState(false);
  const { id, nome, nivel, classe, aparencia, lugar } = personagem;
  if (apagando) {
    return (
      <li>
        <Confirmar
          pergunta={`${nome} some para sempre, com tudo o que tem.`}
          rotulo={`Digite ${nome} para confirmar`}
          tipo="text"
          aoApagar={(digitado) => conta.apagarPersonagem(id, digitado)}
          aoDesistir={() => setApagando(false)}
        />
      </li>
    );
  }
  return (
    <li className="cartao">
      <Miniatura aparencia={aparencia} />
      <div>
        <strong>{nome}</strong>
        <span>
          {FICHAS[classe].nome} {RACAS[aparencia.raca].nome.toLowerCase()} · Nível {nivel}
        </span>
        <span>{lugar ?? "Ainda não entrou no vale"}</span>
      </div>
      <div className="cartao-botoes">
        <button type="button" className="entrar" onClick={aoJogar} aria-label={`Jogar com ${nome}`}>
          Jogar
        </button>
        <button type="button" className="discreto" onClick={() => setApagando(true)} aria-label={`Apagar ${nome}`}>
          Apagar
        </button>
      </div>
    </li>
  );
}

export function Personagens({ minha, aoFechar, aoCriar, aoJogar }: {
  minha: MinhaConta;
  aoFechar: () => void;
  aoCriar: () => void;
  aoJogar: (id: string) => void;
}) {
  const [apagandoConta, setApagandoConta] = useState(false);
  const saida = useEnvio(conta.sair);
  const vagas = MAXIMO_DE_PERSONAGENS - minha.personagens.length;
  return (
    <Porta titulo="Seus personagens" aoFechar={aoFechar}>
      <ul className="cartoes">
        {minha.personagens.map((p) => (
          <Cartao key={p.id} personagem={p} aoJogar={() => aoJogar(p.id)} />
        ))}
      </ul>
      {vagas > 0 ? (
        <button type="button" className="simples" onClick={aoCriar}>
          Novo personagem ({vagas === 1 ? "resta 1 vaga" : `restam ${vagas} vagas`})
        </button>
      ) : (
        <p className="nota">Os {MAXIMO_DE_PERSONAGENS} lugares estão ocupados. Apague um para criar outro.</p>
      )}
      <hr />
      {apagandoConta ? (
        <Confirmar
          pergunta="A conta e todos os personagens somem para sempre."
          rotulo="Sua senha"
          tipo="password"
          aoApagar={conta.apagar}
          aoDesistir={() => setApagandoConta(false)}
        />
      ) : (
        <div className="da-conta">
          <span>Conta: {minha.usuario}</span>
          <button type="button" className="discreto" onClick={() => void saida.enviar()} disabled={saida.enviando}>
            Sair da conta
          </button>
          <button type="button" className="discreto" onClick={() => setApagandoConta(true)}>
            Apagar conta
          </button>
        </div>
      )}
      <Falha erro={saida.erro} />
    </Porta>
  );
}

/** Classe e aparência escolhidas juntas: trocar de classe troca o traje. */
function useCriacao(inicial: () => { classe: Classe; aparencia: Aparencia }) {
  const [{ classe, aparencia }, setEscolha] = useState(inicial);
  return {
    classe,
    aparencia,
    trocarClasse: (nova: Classe) => setEscolha((e) => ({ classe: nova, aparencia: limparAparencia({ ...e.aparencia, ...TRAJES[nova].traje }) })),
    mudar: (m: Partial<Aparencia>) => setEscolha((e) => ({ ...e, aparencia: limparAparencia({ ...e.aparencia, ...m }) })),
    sortear: () => setEscolha((e) => ({ ...e, aparencia: sortearAparencia(Math.random, e.classe) })),
  };
}
type Criacao = ReturnType<typeof useCriacao>;

function Escolhas({ criacao }: { criacao: Criacao }) {
  const { classe, aparencia, trocarClasse, mudar, sortear } = criacao;
  return (
    <>
      <div className="criacao">
        <Retrato aparencia={aparencia} />
        <button type="button" className="simples" onClick={sortear}>
          Sortear
        </button>
      </div>
      <EscolhaDeClasse classe={classe} aoEscolher={trocarClasse} />
      <EditorDeAparencia aparencia={aparencia} comPecas={false} aoMudar={mudar} />
    </>
  );
}

const umaClasse = (): Classe => CLASSES[Math.floor(Math.random() * CLASSES.length)] ?? "guardiao";

export function NovoPersonagem({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: () => void }) {
  const [nome, setNome] = useState("");
  const criacao = useCriacao(() => {
    const classe = umaClasse();
    return { classe, aparencia: sortearAparencia(Math.random, classe) };
  });
  const { enviando, erro, enviar } = useEnvio(async () => {
    await conta.criarPersonagem(nome, criacao.aparencia, criacao.classe);
    aoCriar();
  });
  return (
    <Porta titulo="Novo personagem" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={enviar}>
        <label>
          Nome
          <input
            value={nome}
            maxLength={TAMANHO_DO_NOME.maximo}
            autoComplete="off"
            spellCheck={false}
            required
            onChange={(e) => setNome(e.target.value)}
          />
          <small>É assim que os outros vão ver você. Nome, classe e raça não mudam depois.</small>
        </label>
        <Escolhas criacao={criacao} />
        <div className="pe-fixo">
          <Falha erro={erro} />
          <button type="submit" className="entrar" disabled={enviando}>
            {enviando ? "Um instante" : "Criar"}
          </button>
        </div>
      </form>
    </Porta>
  );
}

/** Quem joga sem conta também escolhe classe e raça antes de entrar. */
export function NovoVisitante({ aoFechar, aoJogar }: { aoFechar: () => void; aoJogar: (aparencia: Aparencia, classe: Classe) => void }) {
  const criacao = useCriacao(() => {
    const classe = classeDeVisitante();
    return classe ? { classe, aparencia: roupaDeVisitante() } : { classe: "guardiao", aparencia: limparAparencia({ ...roupaDeVisitante(), ...TRAJES.guardiao.traje }) };
  });
  return (
    <Porta titulo="Quem é você?" aoFechar={aoFechar}>
      <div className="formulario">
        <Escolhas criacao={criacao} />
        <div className="pe-fixo">
          <button
            type="button"
            className="entrar"
            onClick={() => {
              guardarVisitante(criacao.aparencia, criacao.classe);
              aoJogar(criacao.aparencia, criacao.classe);
            }}
          >
            Entrar no vale
          </button>
        </div>
      </div>
    </Porta>
  );
}
