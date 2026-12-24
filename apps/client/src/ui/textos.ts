import type { Conexao } from "../rede/portal.ts";

const LADOS = ["a leste", "a sudeste", "ao sul", "a sudoeste", "a oeste", "a noroeste", "ao norte", "a nordeste"] as const;

/** Para que lado e a quantos passos fica um lugar, em blocos do mapa. */
export function emPalavras(de: { x: number; y: number }, ate: { x: number; y: number }, nome: string): string {
  const [dx, dy] = [ate.x - de.x - 0.5, ate.y - de.y - 0.5];
  const passos = Math.round(Math.hypot(dx, dy));
  if (passos < 4) return `${nome}, bem aqui`;
  const lado = LADOS[(Math.round((Math.atan2(dy, dx) / (Math.PI * 2)) * 8) + 8) % 8];
  return `${nome}, a ${passos} passos, ${lado}`;
}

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
