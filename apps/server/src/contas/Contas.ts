import {
  type Aparencia, type Bolsa, limparBolsa, chaveDoNome, type Classe, DIRECOES, type Direcao, ehClasse, enxugarBolsa, type Ficha, limparAparencia, limparFicha, limparNome, limparUsuario, MAXIMO_DE_PERSONAGENS, nomeReservado,
  problemaNaSenha, TAMANHO_DO_NOME, TAMANHO_DO_USUARIO, vestirClasse,
} from "@arrebol/shared";
import { type Banco, type Consultas, ehRepetido } from "../banco/Banco.ts";
import { conferirSenha, embaralharSegredo, embaralharSenha, limparCodigo, sortearCodigo, sortearSessao } from "./senhas.ts";

export const DIAS_DA_SESSAO = 60;

/** Recusa que pode ser mostrada à pessoa como está. */
export class ErroDeConta extends Error {}

export interface Lugar {
  mapa: string;
  x: number;
  y: number;
  direcao: Direcao;
}

export interface PersonagemSalvo {
  id: string;
  nome: string;
  ficha: Ficha;
  bolsa: Bolsa;
  aparencia: Aparencia;
  /** null para quem nunca entrou no mundo. */
  lugar: Lugar | null;
}

export interface PersonagemAberto extends PersonagemSalvo {
  /** Sobe a cada entrada no mundo; só a entrada mais nova consegue gravar. */
  versao: number;
}

export interface ParaGuardar extends Lugar {
  id: string;
  versao: number;
  aparencia: Aparencia;
  ficha: Ficha;
  bolsa: Bolsa;
}

interface LinhaDePersonagem extends Record<string, unknown> {
  id: string;
  nome: string;
  nivel: number;
  classe: string;
  experiencia: number;
  maestria: number;
  pontos: unknown;
  caminhos: unknown;
  barra: unknown;
  bolsa: unknown;
  aparencia: unknown;
  mapa: string | null;
  x: number | null;
  y: number | null;
  direcao: string | null;
  versao: number;
}

const COLUNAS = "id::text as id, nome, nivel, classe, experiencia, maestria, pontos, caminhos, barra, bolsa, aparencia, mapa, x, y, direcao, versao";

function lerPersonagem(linha: LinhaDePersonagem): PersonagemAberto {
  const { id, nome, mapa, x, y, direcao, versao } = linha;
  const aparencia = limparAparencia(linha.aparencia);
  const ficha = limparFicha(linha, aparencia.raca);
  const lugar =
    mapa !== null && x !== null && y !== null ? { mapa, x, y, direcao: DIRECOES.find((d) => d === direcao) ?? "baixo" } : null;
  return { id, nome, ficha, bolsa: limparBolsa(linha.bolsa), aparencia: vestirClasse(aparencia, ficha.classe), lugar, versao };
}

/** Números de id vêm do navegador: só passa o que cabe num bigint. */
const ehId = (id: unknown): id is string => typeof id === "string" && /^[1-9]\d{0,17}$/.test(id);

const NAO_CONFERE = "Usuário ou senha não conferem.";

/** Contas e personagens. Não sabe nada de rede: recebe valores crus e confere todos. */
export class Contas {
  constructor(private readonly banco: Banco) {}

  async criar(usuarioBruto: unknown, senha: unknown): Promise<{ id: string; sessao: string; codigo: string }> {
    const usuario = limparUsuario(usuarioBruto);
    if (!usuario) {
      const { minimo, maximo } = TAMANHO_DO_USUARIO;
      throw new ErroDeConta(`O usuário precisa de ${minimo} a ${maximo} letras sem acento, números, ponto, traço ou sublinhado.`);
    }
    const problema = problemaNaSenha(senha, usuario);
    if (problema) throw new ErroDeConta(problema);
    const codigo = sortearCodigo();
    const embaralhada = await embaralharSenha(senha as string);
    try {
      return await this.banco.transacao(async (t) => {
        const [conta] = await t.consultar<{ id: string }>(
          "insert into arrebol.contas (usuario, senha, resgate) values ($1, $2, $3) returning id::text as id",
          [usuario, embaralhada, embaralharSegredo(limparCodigo(codigo))],
        );
        const id = conta?.id ?? "";
        return { id, codigo, sessao: await this.abrirSessao(t, id) };
      });
    } catch (erro) {
      if (ehRepetido(erro)) throw new ErroDeConta("Esse usuário já existe. Escolha outro.");
      throw erro;
    }
  }

  async entrar(usuarioBruto: unknown, senha: unknown): Promise<{ sessao: string }> {
    const usuario = limparUsuario(usuarioBruto);
    if (typeof senha !== "string" || senha.length > 1000) throw new ErroDeConta(NAO_CONFERE);
    const [conta] = await this.banco.consultar<{ id: string; senha: string }>(
      "select id::text as id, senha from arrebol.contas where usuario = $1",
      [usuario ?? ""],
    );
    if (!(await conferirSenha(senha, conta?.senha)) || !conta) throw new ErroDeConta(NAO_CONFERE);
    return { sessao: await this.abrirSessao(this.banco, conta.id) };
  }

  async sair(sessao: string | undefined): Promise<void> {
    if (sessao) await this.banco.consultar("delete from arrebol.sessoes where chave = $1", [embaralharSegredo(sessao)]);
  }

  /** De quem é a sessão, ou null. `renovar` avisa que ela já passou da metade da vida. */
  async quem(sessao: string | undefined): Promise<{ id: string; usuario: string; renovar: boolean } | null> {
    if (!sessao) return null;
    const [linha] = await this.banco.consultar<{ id: string; usuario: string; renovar: boolean }>(
      `select c.id::text as id, c.usuario, s.expira_em < now() + $2 * interval '1 day' as renovar
       from arrebol.sessoes s join arrebol.contas c on c.id = s.conta_id
       where s.chave = $1 and s.expira_em > now()`,
      [embaralharSegredo(sessao), DIAS_DA_SESSAO / 2],
    );
    return linha ?? null;
  }

  async renovar(sessao: string): Promise<void> {
    await this.banco.consultar("update arrebol.sessoes set expira_em = now() + $2 * interval '1 day' where chave = $1", [
      embaralharSegredo(sessao),
      DIAS_DA_SESSAO,
    ]);
  }

  /** Senha nova com o código guardado. O código gasto é trocado por outro, e os outros aparelhos saem. */
  async resgatar(usuarioBruto: unknown, codigoBruto: unknown, senha: unknown): Promise<{ sessao: string; codigo: string }> {
    const usuario = limparUsuario(usuarioBruto) ?? "";
    const problema = problemaNaSenha(senha, usuario);
    if (problema) throw new ErroDeConta(problema);
    const codigo = sortearCodigo();
    const embaralhada = await embaralharSenha(senha as string);
    return this.banco.transacao(async (t) => {
      const [conta] = await t.consultar<{ id: string }>(
        "update arrebol.contas set senha = $3, resgate = $4 where usuario = $1 and resgate = $2 returning id::text as id",
        [usuario, embaralharSegredo(limparCodigo(codigoBruto)), embaralhada, embaralharSegredo(limparCodigo(codigo))],
      );
      if (!conta) throw new ErroDeConta("Usuário ou código não conferem.");
      await t.consultar("delete from arrebol.sessoes where conta_id = $1", [conta.id]);
      return { codigo, sessao: await this.abrirSessao(t, conta.id) };
    });
  }

  async apagar(contaId: string, senha: unknown): Promise<void> {
    const [conta] = await this.banco.consultar<{ senha: string }>("select senha from arrebol.contas where id = $1", [contaId]);
    if (typeof senha !== "string" || senha.length > 1000 || !(await conferirSenha(senha, conta?.senha))) {
      throw new ErroDeConta("A senha não confere.");
    }
    await this.banco.consultar("delete from arrebol.contas where id = $1", [contaId]);
  }

  async personagens(contaId: string): Promise<PersonagemSalvo[]> {
    const linhas = await this.banco.consultar<LinhaDePersonagem>(
      `select ${COLUNAS} from arrebol.personagens where conta_id = $1 order by jogado_em desc nulls last, id`,
      [contaId],
    );
    return linhas.map(lerPersonagem);
  }

  async criarPersonagem(contaId: string, nomeBruto: unknown, aparencia: unknown, classeBruta: unknown): Promise<PersonagemSalvo> {
    const nome = limparNome(nomeBruto);
    if (!nome) {
      throw new ErroDeConta(`O nome precisa de ${TAMANHO_DO_NOME.minimo} a ${TAMANHO_DO_NOME.maximo} caracteres e pelo menos uma letra.`);
    }
    if (!ehClasse(classeBruta)) throw new ErroDeConta("Escolha uma classe.");
    const classe: Classe = classeBruta;
    if (nomeReservado(nome)) throw new ErroDeConta("Esse nome é reservado. Escolha outro.");
    try {
      return await this.banco.transacao(async (t) => {
        // Tranca a conta: dois pedidos juntos não passam do limite.
        await t.consultar("select 1 from arrebol.contas where id = $1 for update", [contaId]);
        const [conta] = await t.consultar<{ quantos: number }>(
          "select count(*)::int as quantos from arrebol.personagens where conta_id = $1",
          [contaId],
        );
        if ((conta?.quantos ?? 0) >= MAXIMO_DE_PERSONAGENS) {
          throw new ErroDeConta(`Cada conta tem até ${MAXIMO_DE_PERSONAGENS} personagens. Apague um para criar outro.`);
        }
        const [linha] = await t.consultar<LinhaDePersonagem>(
          `insert into arrebol.personagens (conta_id, nome, chave, aparencia, classe) values ($1, $2, $3, $4::jsonb, $5) returning ${COLUNAS}`,
          [contaId, nome, chaveDoNome(nome), JSON.stringify(vestirClasse(limparAparencia(aparencia), classe)), classe],
        );
        if (!linha) throw new Error("O banco não devolveu o personagem criado.");
        return lerPersonagem(linha);
      });
    } catch (erro) {
      if (ehRepetido(erro)) throw new ErroDeConta("Já existe alguém com esse nome. Escolha outro.");
      throw erro;
    }
  }

  /** Pede o nome de novo, porque não tem volta. */
  async apagarPersonagem(contaId: string, id: unknown, nome: unknown): Promise<void> {
    const apagados = ehId(id)
      ? await this.banco.consultar("delete from arrebol.personagens where id = $1 and conta_id = $2 and chave = $3 returning 1", [
          id,
          contaId,
          chaveDoNome(typeof nome === "string" ? nome.slice(0, 100) : ""),
        ])
      : [];
    if (apagados.length === 0) throw new ErroDeConta("O nome digitado não é o deste personagem.");
  }

  /** Marca a entrada no mundo e devolve tudo o que estava guardado. */
  async abrirPersonagem(contaId: string, id: unknown): Promise<PersonagemAberto | null> {
    if (!ehId(id)) return null;
    const [linha] = await this.banco.consultar<LinhaDePersonagem>(
      `update arrebol.personagens set versao = versao + 1, jogado_em = now() where id = $1 and conta_id = $2 returning ${COLUNAS}`,
      [id, contaId],
    );
    return linha ? lerPersonagem(linha) : null;
  }

  /** Devolve falso se o personagem foi apagado ou já entrou no mundo por outro lugar. */
  async guardar({ id, versao, aparencia, ficha, bolsa, mapa, x, y, direcao }: ParaGuardar): Promise<boolean> {
    const mudou = await this.banco.consultar(
      `update arrebol.personagens set aparencia = $3::jsonb, mapa = $4, x = $5, y = $6, direcao = $7,
         nivel = $8, experiencia = $9, pontos = $10::jsonb, caminhos = $11::jsonb, barra = $12::jsonb, bolsa = $13::jsonb, maestria = $14
       where id = $1 and versao = $2 returning 1`,
      [id, versao, JSON.stringify(aparencia), mapa, x, y, direcao, ficha.nivel, ficha.experiencia, JSON.stringify(ficha.pontos), JSON.stringify(ficha.caminhos), JSON.stringify(ficha.barra), JSON.stringify(enxugarBolsa(bolsa)), ficha.maestria],
    );
    return mudou.length > 0;
  }

  private async abrirSessao(onde: Consultas, contaId: string): Promise<string> {
    const sessao = sortearSessao();
    // Aproveita a visita para varrer as vencidas desta conta.
    await onde.consultar("delete from arrebol.sessoes where conta_id = $1 and expira_em < now()", [contaId]);
    await onde.consultar("insert into arrebol.sessoes (chave, conta_id, expira_em) values ($1, $2, now() + $3 * interval '1 day')", [
      embaralharSegredo(sessao),
      contaId,
      DIAS_DA_SESSAO,
    ]);
    return sessao;
  }
}
