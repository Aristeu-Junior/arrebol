import { useState } from "react";
import {
  type Aparencia, limparAparencia, MAXIMO_DE_PERSONAGENS, type MinhaConta, type PersonagemDaConta, RACAS, sortearAparencia, TAMANHO_DO_NOME,
} from "@arrebol/shared";
import { conta } from "../rede/conta.ts";
import { EditorDeAparencia } from "./EditorDeAparencia.tsx";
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
  const { id, nome, nivel, aparencia, lugar } = personagem;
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
          {RACAS[aparencia.raca].nome} · Nível {nivel}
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

export function NovoPersonagem({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: () => void }) {
  const [nome, setNome] = useState("");
  const [aparencia, setAparencia] = useState<Aparencia>(() => sortearAparencia());
  const { enviando, erro, enviar } = useEnvio(async () => {
    await conta.criarPersonagem(nome, aparencia);
    aoCriar();
  });
  return (
    <Porta titulo="Novo personagem" aoFechar={aoFechar}>
      <form className="formulario" onSubmit={enviar}>
        <div className="criacao">
          <Retrato aparencia={aparencia} />
          <button type="button" className="simples" onClick={() => setAparencia(sortearAparencia())}>
            Sortear
          </button>
        </div>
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
          <small>É assim que os outros vão ver você. Não dá para mudar depois.</small>
        </label>
        <EditorDeAparencia aparencia={aparencia} comPecas={false} aoMudar={(m) => setAparencia((a) => limparAparencia({ ...a, ...m }))} />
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
