import type { Conexao } from "../rede/portal.ts";

export interface TextoDaConexao {
  titulo: string;
  detalhe: string;
}

export function descreverConexao(conexao: Conexao): TextoDaConexao {
  switch (conexao.situacao) {
    case "conectando":
      return conexao.demorando
        ? { titulo: "Acordando o servidor", detalhe: "Ele estava dormindo. Pode levar um minuto." }
        : { titulo: "Chamando o servidor", detalhe: "Só um instante." };
    case "online": {
      const gente = conexao.pessoas === 1 ? "Só você por aqui" : `${conexao.pessoas} pessoas aqui agora`;
      const tempo = conexao.latencia === null ? "" : ` · ${conexao.latencia} ms`;
      return { titulo: "Servidor respondeu", detalhe: gente + tempo };
    }
    case "fora":
      return {
        titulo: "Sem contato com o servidor",
        detalhe: `Tentando de novo em ${conexao.tentaDeNovoEm} s.`,
      };
    case "desatualizado":
      return { titulo: "Há uma versão nova do jogo", detalhe: "Recarregue a página para continuar." };
  }
}
