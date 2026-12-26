import type { Aparencia, Classe } from "./aparencia.ts";

export const MAXIMO_DE_PERSONAGENS = 4;
export const TAMANHO_DO_USUARIO = { minimo: 3, maximo: 20 } as const;
export const TAMANHO_DA_SENHA = { minimo: 8, maximo: 200 } as const;

export interface PersonagemDaConta {
  id: string;
  nome: string;
  nivel: number;
  classe: Classe;
  aparencia: Aparencia;
  /** Nome do lugar em que ficou, ou null se nunca entrou no mundo. */
  lugar: string | null;
}

export interface MinhaConta {
  usuario: string;
  personagens: PersonagemDaConta[];
}

export interface RespostaDaConta {
  /** Falso quando o servidor está sem banco: só dá para jogar como visitante. */
  disponivel: boolean;
  conta: MinhaConta | null;
  /** Só aparece uma vez, ao criar a conta ou trocar a senha. */
  codigo?: string;
}

/** Nome de acesso, em minúsculas, ou null. Ninguém além do dono o vê. */
export function limparUsuario(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const usuario = bruto.trim().toLowerCase();
  const { minimo, maximo } = TAMANHO_DO_USUARIO;
  return usuario.length >= minimo && usuario.length <= maximo && /^[a-z0-9._-]+$/.test(usuario) ? usuario : null;
}

/** As mais tentadas por quem invade contas, em português e em inglês. */
const MANJADAS = new Set([
  "password", "password1", "qwertyui", "qwerty123", "qwertyuiop", "iloveyou", "princess", "football", "baseball", "sunshine", "superman",
  "senha123", "senha1234", "senha12345", "minhasenha", "mudar123", "brasil123", "flamengo", "corinthians", "palmeiras", "saopaulo",
  "teamo123", "felicidade", "familia1", "dragon123", "arrebol1", "arrebol123", "abcd1234", "abc12345", "1q2w3e4r", "1qaz2wsx", "a1b2c3d4",
]);

/** O que há de errado com a senha, em palavras para a pessoa, ou null se servir. */
export function problemaNaSenha(senha: unknown, usuario: string): string | null {
  if (typeof senha !== "string" || senha.length < TAMANHO_DA_SENHA.minimo) {
    return `A senha precisa de pelo menos ${TAMANHO_DA_SENHA.minimo} caracteres. Uma frase curta funciona bem.`;
  }
  if (senha.length > TAMANHO_DA_SENHA.maximo) return "Essa senha é comprida demais.";
  const simples = senha.toLowerCase();
  const sequencia = "01234567890123456789".includes(simples) || "98765432109876543210".includes(simples);
  if (MANJADAS.has(simples) || sequencia || new Set(simples).size < 3) return "Essa senha é fácil de adivinhar. Tente uma frase curta.";
  if (simples === usuario.toLowerCase()) return "A senha não pode ser igual ao usuário.";
  return null;
}

const semAcento = (texto: string) => texto.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** Dois nomes com a mesma chave seriam confundidos na tela, então só um pode existir. */
export const chaveDoNome = (nome: string): string => semAcento(nome).replace(/[^\p{L}\p{N}]/gu, "");

const RESERVADOS = new Set([
  "visitante", "arrebol", "admin", "administrador", "administradora", "moderador", "moderadora", "mod", "gm", "suporte", "sistema", "servidor",
  "oficial", "equipe",
]);

/** Nomes que fariam alguém passar por visitante ou por alguém do jogo. */
export const nomeReservado = (nome: string): boolean =>
  semAcento(nome)
    .split(/[^\p{L}\p{N}]+/u)
    .some((palavra) => RESERVADOS.has(palavra.replace(/\d+$/, "")));
