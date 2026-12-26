import { useState } from "react";
import { TAMANHO_DA_SENHA, TAMANHO_DO_USUARIO } from "@arrebol/shared";
import { conta } from "../rede/conta.ts";
import { Falha, Porta, useEnvio } from "./Porta.tsx";

type Modo = "entrar" | "criar" | "resgatar";

const TITULO: Record<Modo, string> = { entrar: "Entrar", criar: "Criar conta", resgatar: "Trocar a senha" };
const BOTAO: Record<Modo, string> = { entrar: "Entrar", criar: "Criar conta", resgatar: "Trocar e entrar" };

export function PainelDaConta({ aoFechar }: { aoFechar: () => void }) {
  const [modo, setModo] = useState<Modo>("entrar");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [visivel, setVisivel] = useState(false);
  const { enviando, erro, enviar, limparErro } = useEnvio(async () => {
    if (modo === "entrar") await conta.entrar(usuario, senha);
    if (modo === "criar") await conta.criar(usuario, senha);
    if (modo === "resgatar") await conta.resgatar(usuario, codigo, senha);
  });
  const trocar = (novo: Modo) => {
    setModo(novo);
    setSenha("");
    limparErro();
  };

  return (
    <Porta titulo={TITULO[modo]} aoFechar={aoFechar}>
      {modo !== "resgatar" && (
        <div className="abas" role="group" aria-label="O que fazer">
          {(["entrar", "criar"] as const).map((qual) => (
            <button key={qual} type="button" aria-pressed={modo === qual} onClick={() => trocar(qual)}>
              {qual === "entrar" ? "Já tenho conta" : "Conta nova"}
            </button>
          ))}
        </div>
      )}
      <form className="formulario" onSubmit={enviar}>
        <label>
          Usuário
          <input
            name="username"
            value={usuario}
            maxLength={TAMANHO_DO_USUARIO.maximo}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            onChange={(e) => setUsuario(e.target.value)}
          />
          {modo === "criar" && <small>Só para entrar. Ninguém mais vê, e não pedimos e-mail.</small>}
        </label>
        {modo === "resgatar" && (
          <label>
            Código de resgate
            <input value={codigo} autoComplete="off" autoCapitalize="characters" spellCheck={false} required onChange={(e) => setCodigo(e.target.value)} />
            <small>Aquele que apareceu quando a conta foi criada.</small>
          </label>
        )}
        <label>
          {modo === "resgatar" ? "Senha nova" : "Senha"}
          <input
            name="password"
            type={visivel ? "text" : "password"}
            value={senha}
            maxLength={TAMANHO_DA_SENHA.maximo}
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            required
            onChange={(e) => setSenha(e.target.value)}
          />
          {modo !== "entrar" && <small>Pelo menos {TAMANHO_DA_SENHA.minimo} caracteres. Uma frase curta é boa e fácil de lembrar.</small>}
        </label>
        <label className="marcar">
          <input type="checkbox" checked={visivel} onChange={(e) => setVisivel(e.target.checked)} />
          Mostrar a senha
        </label>
        <Falha erro={erro} />
        <button type="submit" className="entrar" disabled={enviando}>
          {enviando ? "Um instante" : BOTAO[modo]}
        </button>
      </form>
      <button type="button" className="discreto" onClick={() => trocar(modo === "resgatar" ? "entrar" : "resgatar")}>
        {modo === "resgatar" ? "Voltar" : "Esqueci a senha"}
      </button>
    </Porta>
  );
}

/** Mostrado uma vez só. Sem e-mail na conta, este código é o único caminho de volta. */
export function CodigoDeResgate({ codigo, aoGuardar }: { codigo: string; aoGuardar: () => void }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Porta titulo="Guarde este código">
      <p>Se você esquecer a senha, só ele abre sua conta de novo. Anote ou tire uma foto: ele não aparece outra vez.</p>
      <output className="codigo">{codigo}</output>
      <div className="lado-a-lado">
        <button
          type="button"
          className="simples"
          onClick={() => navigator.clipboard.writeText(codigo).then(() => setCopiado(true), () => setCopiado(false))}
        >
          {copiado ? "Copiado" : "Copiar"}
        </button>
        <button type="button" className="entrar" onClick={aoGuardar}>
          Já guardei
        </button>
      </div>
    </Porta>
  );
}
