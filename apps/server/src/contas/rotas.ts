import express, { type NextFunction, type Request, type Response, Router } from "express";
import { criarPousoAlto, Limite, limparUsuario, type MinhaConta, type RespostaDaConta, zonaEm } from "@arrebol/shared";
import type { Presencas } from "../mundo/Presencas.ts";
import { type Contas, DIAS_DA_SESSAO, ErroDeConta } from "./Contas.ts";
import type { Passes } from "./Passes.ts";

const BISCOITO = "arrebol_sessao";

class Recusa extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
  ) {
    super(mensagem);
  }
}

/** Limites por endereço ou por conta, esquecendo os que já se encheram de novo. */
class Porteiro {
  private limites = new Map<string, Limite>();

  constructor(
    private readonly rajada: number,
    private readonly porMinuto: number,
  ) {}

  passar(quem: string) {
    if (this.limites.size > 10_000) this.limites = new Map();
    let limite = this.limites.get(quem);
    if (!limite) {
      limite = new Limite(this.rajada, this.porMinuto / 60);
      this.limites.set(quem, limite);
    }
    if (!limite.gastar(performance.now())) throw new Recusa(429, "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.");
  }
}

function lerSessao(req: Request): string | undefined {
  for (const parte of (req.headers.cookie ?? "").split(";")) {
    const [nome, valor] = parte.trim().split("=");
    if (nome === BISCOITO && valor) return valor;
  }
  return undefined;
}

function darSessao(req: Request, res: Response, sessao: string) {
  res.cookie(BISCOITO, sessao, {
    httpOnly: true, sameSite: "strict", secure: req.secure, path: "/", maxAge: DIAS_DA_SESSAO * 24 * 60 * 60 * 1000,
  });
}

/** Barra o que outro site tentar pedir em nome de quem está com a sessão aberta. */
function soDoProprioSite(req: Request, _res: Response, seguir: NextFunction) {
  if (req.method === "GET") return seguir();
  const { origin, host } = req.headers;
  if (origin && (!URL.canParse(origin) || new URL(origin).host !== host)) throw new Recusa(403, "Pedido vindo de outro site.");
  if (!req.is("application/json")) throw new Recusa(415, "O pedido precisa ser JSON.");
  seguir();
}

export interface ServicosDaConta {
  contas: Contas | null;
  passes: Passes;
  presencas: Presencas;
}

export function rotasDaConta(servicos: ServicosDaConta): Router {
  const { passes, presencas } = servicos;
  const rotas = Router();
  const mapa = criarPousoAlto();
  // Folgados por endereço, porque uma escola inteira pode sair pelo mesmo; apertados por conta.
  const porEndereco = new Porteiro(60, 20);
  const porConta = new Porteiro(10, 1);
  const cadastros = new Porteiro(40, 1);

  rotas.use((_req, res, seguir) => {
    res.setHeader("Cache-Control", "no-store");
    seguir();
  });
  rotas.use(soDoProprioSite, express.json({ limit: "8kb" }));

  const servico = (): Contas => {
    if (!servicos.contas) throw new Recusa(503, "As contas ainda não estão ligadas neste servidor. Dá para jogar como visitante.");
    return servicos.contas;
  };
  const dono = async (req: Request) => {
    const quem = await servico().quem(lerSessao(req));
    if (!quem) throw new Recusa(401, "Sua sessão terminou. Entre de novo.");
    return quem;
  };
  const mostrar = async (quem: { id: string; usuario: string }): Promise<MinhaConta> => ({
    usuario: quem.usuario,
    personagens: (await servico().personagens(quem.id)).map(({ id, nome, ficha, aparencia, lugar }) => ({
      id, nome, nivel: ficha.nivel, classe: ficha.classe, aparencia, lugar: lugar && (zonaEm(mapa, lugar.x, lugar.y)?.nome ?? mapa.nome),
    })),
  });
  /** Responde já com a sessão nova no lugar da antiga. */
  const abrir = async (req: Request, res: Response, sessao: string, codigo?: string) => {
    darSessao(req, res, sessao);
    const quem = await servico().quem(sessao);
    const resposta: RespostaDaConta = { disponivel: true, conta: quem && (await mostrar(quem)), ...(codigo ? { codigo } : {}) };
    res.json(resposta);
  };
  const tentativa = (req: Request) => {
    porEndereco.passar(req.ip ?? "");
    porConta.passar(limparUsuario(req.body?.usuario) ?? "");
  };

  rotas.get("/conta", async (req, res) => {
    const { contas } = servicos;
    if (!contas) return void res.json({ disponivel: false, conta: null } satisfies RespostaDaConta);
    const sessao = lerSessao(req);
    const quem = await contas.quem(sessao);
    if (quem?.renovar && sessao) {
      await contas.renovar(sessao);
      darSessao(req, res, sessao);
    }
    res.json({ disponivel: true, conta: quem && (await mostrar(quem)) } satisfies RespostaDaConta);
  });

  rotas.post("/conta/criar", async (req, res) => {
    porEndereco.passar(req.ip ?? "");
    const servindo = servico();
    // Só conta como cadastro o que tem chance de dar certo; errar a senha curta não gasta a cota.
    if (limparUsuario(req.body?.usuario)) cadastros.passar(req.ip ?? "");
    const { sessao, codigo } = await servindo.criar(req.body?.usuario, req.body?.senha);
    await abrir(req, res, sessao, codigo);
  });

  rotas.post("/conta/entrar", async (req, res) => {
    const servindo = servico();
    tentativa(req);
    await abrir(req, res, (await servindo.entrar(req.body?.usuario, req.body?.senha)).sessao);
  });

  rotas.post("/conta/resgatar", async (req, res) => {
    const servindo = servico();
    tentativa(req);
    const { sessao, codigo } = await servindo.resgatar(req.body?.usuario, req.body?.codigo, req.body?.senha);
    await abrir(req, res, sessao, codigo);
  });

  rotas.post("/conta/sair", async (req, res) => {
    await servicos.contas?.sair(lerSessao(req));
    res.clearCookie(BISCOITO, { path: "/" });
    res.json({ disponivel: servicos.contas !== null, conta: null } satisfies RespostaDaConta);
  });

  rotas.post("/conta/apagar", async (req, res) => {
    const quem = await dono(req);
    porConta.passar(quem.usuario);
    await presencas.naVez(quem.id, async () => {
      await servico().apagar(quem.id, req.body?.senha);
      await presencas.desocupar(quem.id);
    });
    res.clearCookie(BISCOITO, { path: "/" });
    res.json({ disponivel: true, conta: null } satisfies RespostaDaConta);
  });

  rotas.post("/personagens", async (req, res) => {
    const quem = await dono(req);
    porEndereco.passar(req.ip ?? "");
    await servico().criarPersonagem(quem.id, req.body?.nome, req.body?.aparencia, req.body?.classe);
    res.json({ disponivel: true, conta: await mostrar(quem) } satisfies RespostaDaConta);
  });

  rotas.post("/personagens/:id/apagar", async (req, res) => {
    const quem = await dono(req);
    await presencas.naVez(quem.id, async () => {
      await servico().apagarPersonagem(quem.id, req.params.id, req.body?.nome);
      await presencas.desocupar(quem.id);
    });
    res.json({ disponivel: true, conta: await mostrar(quem) } satisfies RespostaDaConta);
  });

  rotas.post("/personagens/:id/passe", async (req, res) => {
    const quem = await dono(req);
    const { id } = req.params;
    if (!(await servico().personagens(quem.id)).some((p) => p.id === id)) throw new Recusa(404, "Esse personagem não existe mais.");
    res.json({ passe: passes.emitir({ contaId: quem.id, personagemId: id }) });
  });

  rotas.use((_req, res) => void res.status(404).json({ erro: "Não existe." }));

  // O Express reconhece quem trata erros pelos quatro parâmetros.
  rotas.use((erro: unknown, _req: Request, res: Response, _seguir: NextFunction) => {
    if (erro instanceof Recusa) return void res.status(erro.status).json({ erro: erro.message });
    if (erro instanceof ErroDeConta) return void res.status(400).json({ erro: erro.message });
    const status = (erro as { status?: number }).status;
    if (status && status >= 400 && status < 500) return void res.status(status).json({ erro: "Pedido malformado." });
    console.error("Falha numa rota da conta.", erro);
    res.status(503).json({ erro: "Não consegui falar com o banco agora. Tente de novo em instantes." });
  });

  return rotas;
}
