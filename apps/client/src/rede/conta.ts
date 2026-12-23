import type { Aparencia, Classe, RespostaDaConta } from "@arrebol/shared";
import { jogo } from "../jogo/estado.ts";

const SEM_CONTATO = "Não consegui falar com o servidor. Confira a internet e tente de novo.";

/** Recusa com um motivo que pode ser mostrado como está. */
export class ErroDoPedido extends Error {
  /** Insistir não adianta: a sessão acabou ou o personagem não existe mais. */
  readonly definitivo: boolean;
  constructor(
    mensagem: string,
    readonly status: number,
  ) {
    super(mensagem);
    this.definitivo = status === 401 || status === 404;
  }
}

async function pedir<T>(caminho: string, corpo?: object): Promise<T> {
  let resposta: Response;
  let dados: unknown;
  try {
    resposta = await fetch(`/api${caminho}`, {
      method: corpo ? "POST" : "GET",
      ...(corpo ? { headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) } : {}),
    });
    dados = await resposta.json();
  } catch {
    throw new ErroDoPedido(SEM_CONTATO, 0);
  }
  if (!resposta.ok) throw new ErroDoPedido((dados as { erro?: string }).erro ?? SEM_CONTATO, resposta.status);
  return dados as T;
}

function guardar({ codigo, ...conta }: RespostaDaConta) {
  jogo.mudar({ conta, ...(codigo ? { codigo } : {}) });
}

/** Pede e já mostra a conta como ficou. Se a sessão acabou, a tela volta para a porta. */
async function mexer(caminho: string, corpo: object) {
  try {
    guardar(await pedir<RespostaDaConta>(caminho, corpo));
  } catch (erro) {
    if ((erro as ErroDoPedido).status === 401) await atualizarConta();
    throw erro;
  }
}

/** Silenciosa: se falhar, fica como estava e tenta na próxima vez. */
export async function atualizarConta(): Promise<void> {
  try {
    guardar(await pedir<RespostaDaConta>("/conta"));
  } catch (erro) {
    console.warn("Não consegui ver a conta.", erro);
  }
}

export const conta = {
  criar: (usuario: string, senha: string) => mexer("/conta/criar", { usuario, senha }),
  entrar: (usuario: string, senha: string) => mexer("/conta/entrar", { usuario, senha }),
  resgatar: (usuario: string, codigo: string, senha: string) => mexer("/conta/resgatar", { usuario, codigo, senha }),
  sair: () => mexer("/conta/sair", {}),
  apagar: (senha: string) => mexer("/conta/apagar", { senha }),
  criarPersonagem: (nome: string, aparencia: Aparencia, classe: Classe) => mexer("/personagens", { nome, aparencia, classe }),
  apagarPersonagem: (id: string, nome: string) => mexer(`/personagens/${id}/apagar`, { nome }),
  pedirPasse: async (id: string) => (await pedir<{ passe: string }>(`/personagens/${id}/passe`, {})).passe,
};
