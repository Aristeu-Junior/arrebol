import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { APARENCIA_PADRAO, limparAparencia, MAXIMO_DE_PERSONAGENS } from "@arrebol/shared";
import type { Banco } from "../src/banco/Banco.ts";
import { migrar } from "../src/banco/migracoes.ts";
import { Contas, ErroDeConta } from "../src/contas/Contas.ts";
import { bancoDeTeste } from "./ajuda.ts";

let banco: Banco;
let contas: Contas;
const SENHA = "um dragão na ponte";
let numero = 0;
const novoUsuario = () => `pessoa${++numero}`;

beforeAll(async () => {
  banco = await bancoDeTeste();
  contas = new Contas(banco);
}, 30_000);
afterAll(() => banco.fechar());

const recusa = (promessa: Promise<unknown>) => expect(promessa).rejects.toBeInstanceOf(ErroDeConta);

describe("contas", () => {
  it("rodar as migrações de novo não muda nada", async () => {
    await migrar(banco);
    await Promise.all([migrar(banco), migrar(banco)]);
  });

  it("cria, reconhece pela sessão e sai", async () => {
    const usuario = novoUsuario();
    const { sessao, codigo } = await contas.criar(usuario, SENHA);
    expect(codigo).toMatch(/^[A-Z2-9]{5}(-[A-Z2-9]{5}){3}$/);
    const quem = await contas.quem(sessao);
    expect(quem?.usuario).toBe(usuario);
    await contas.sair(sessao);
    expect(await contas.quem(sessao)).toBeNull();
    expect(await contas.quem("inventada")).toBeNull();
    expect(await contas.quem(undefined)).toBeNull();
  });

  it("entra com a senha certa em mais de um aparelho e recusa a errada sem dizer o motivo", async () => {
    const usuario = novoUsuario();
    const { sessao } = await contas.criar(usuario, SENHA);
    const outra = await contas.entrar(usuario.toUpperCase(), SENHA);
    expect((await contas.quem(outra.sessao))?.id).toBe((await contas.quem(sessao))?.id);
    const erros = await Promise.all(
      [[usuario, "outra senha"], ["ninguem", SENHA], [usuario, null], [{}, SENHA]].map(([u, s]) => contas.entrar(u, s).catch((e: Error) => e.message)),
    );
    expect(new Set(erros).size).toBe(1);
  });

  it("não guarda nada que sirva para entrar no lugar da pessoa", async () => {
    const usuario = novoUsuario();
    const { sessao, codigo } = await contas.criar(usuario, SENHA);
    const tudo = JSON.stringify([await banco.consultar("select * from arrebol.contas"), await banco.consultar("select * from arrebol.sessoes")]);
    for (const segredo of [SENHA, sessao, codigo, codigo.replaceAll("-", "")]) expect(tudo).not.toContain(segredo);
  });

  it("não cria usuário repetido, nem com dois pedidos ao mesmo tempo", async () => {
    const usuario = novoUsuario();
    const pedidos = await Promise.allSettled([contas.criar(usuario, SENHA), contas.criar(usuario, SENHA)]);
    expect(pedidos.filter((p) => p.status === "fulfilled")).toHaveLength(1);
    await recusa(contas.criar(usuario, SENHA));
  });

  it("o código de resgate troca a senha uma vez, e derruba os outros aparelhos", async () => {
    const usuario = novoUsuario();
    const { sessao, codigo } = await contas.criar(usuario, SENHA);
    await recusa(contas.resgatar(usuario, "AAAAA-AAAAA-AAAAA-AAAAA", "senha nova boa"));
    const volta = await contas.resgatar(usuario, codigo.toLowerCase().replaceAll("-", " "), "senha nova boa");
    expect(await contas.quem(sessao)).toBeNull();
    expect((await contas.quem(volta.sessao))?.usuario).toBe(usuario);
    await recusa(contas.entrar(usuario, SENHA));
    await contas.entrar(usuario, "senha nova boa");
    await recusa(contas.resgatar(usuario, codigo, "outra senha boa"));
    expect(volta.codigo).not.toBe(codigo);
  });

  it("sessão vencida não vale", async () => {
    const { sessao } = await contas.criar(novoUsuario(), SENHA);
    const { id } = (await contas.quem(sessao)) ?? { id: "" };
    await banco.consultar("update arrebol.sessoes set expira_em = now() - interval '1 second' where conta_id = $1", [id]);
    expect(await contas.quem(sessao)).toBeNull();
  });

  it("apagar a conta exige a senha e leva tudo junto", async () => {
    const usuario = novoUsuario();
    const { sessao, id } = await contas.criar(usuario, SENHA);
    await contas.criarPersonagem(id, "Some Junto", APARENCIA_PADRAO);
    await recusa(contas.apagar(id, "errada demais"));
    await contas.apagar(id, SENHA);
    expect(await contas.quem(sessao)).toBeNull();
    const outra = await contas.criar(usuario, SENHA);
    await contas.criarPersonagem(outra.id, "Some Junto", APARENCIA_PADRAO);
  });
});

describe("personagens", () => {
  const conta = async () => (await contas.criar(novoUsuario(), SENHA)).id;

  it("cria com aparência conferida, no nível 1", async () => {
    const id = await conta();
    await contas.criarPersonagem(id, " Zé  d'Água ", { raca: "draconico", cabelo: "longo", tronco: "ouro maciço" });
    expect(await contas.personagens(id)).toEqual([
      expect.objectContaining({ nome: "Zé d'Água", nivel: 1, aparencia: limparAparencia({ raca: "draconico" }) }),
    ]);
  });

  it("o nome é único no jogo inteiro, mesmo com acento ou espaço diferente", async () => {
    await contas.criarPersonagem(await conta(), "Tainá", {});
    await recusa(contas.criarPersonagem(await conta(), "taina", {}));
    await recusa(contas.criarPersonagem(await conta(), "Visitante 7", {}));
    await recusa(contas.criarPersonagem(await conta(), "7", {}));
  });

  it("para em quatro, mesmo pedindo todos de uma vez", async () => {
    const id = await conta();
    const nomes = ["Um", "Dois", "Tres", "Quatro", "Cinco", "Seis"];
    const pedidos = await Promise.allSettled(nomes.map((n) => contas.criarPersonagem(id, `Lote ${n}`, {})));
    expect(pedidos.filter((p) => p.status === "fulfilled")).toHaveLength(MAXIMO_DE_PERSONAGENS);
    expect(await contas.personagens(id)).toHaveLength(MAXIMO_DE_PERSONAGENS);
  });

  it("guarda posição e aparência, e só o dono abre ou apaga", async () => {
    const [dono, outro] = [await conta(), await conta()];
    const criado = await contas.criarPersonagem(dono, "Odara", {});
    expect(await contas.abrirPersonagem(outro, criado.id)).toBeNull();
    const aberto = await contas.abrirPersonagem(dono, criado.id);
    expect(aberto?.lugar).toBeNull();
    const elfa = limparAparencia({ raca: "elfo", corpo: "f" });
    const novo = { id: criado.id, versao: aberto?.versao ?? 0, aparencia: elfa, mapa: "pouso-alto", x: 700.0625, y: 800.123456789, direcao: "cima" as const };
    expect(await contas.guardar(novo)).toBe(true);
    const depois = await contas.abrirPersonagem(dono, criado.id);
    expect(depois).toMatchObject({ nome: "Odara", aparencia: elfa, lugar: { mapa: "pouso-alto", x: 700.0625, y: 800.123456789, direcao: "cima" } });
    // Quem abriu antes não pode mais escrever por cima de quem abriu depois.
    expect(await contas.guardar({ ...novo, x: 1 })).toBe(false);
    await recusa(contas.apagarPersonagem(outro, criado.id, "Odara"));
    await recusa(contas.apagarPersonagem(dono, criado.id, "Outra"));
    await contas.apagarPersonagem(dono, criado.id, "odara");
    expect(await contas.personagens(dono)).toEqual([]);
  });

  it.each([["abc"], ["-1"], ["99999999999999999999999"], [null], [{}], ["1; drop table arrebol.contas"]])("id estranho %j não abre nada nem quebra", async (id) => {
    expect(await contas.abrirPersonagem(await conta(), id)).toBeNull();
  });
});
