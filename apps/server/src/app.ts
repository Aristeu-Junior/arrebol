import { existsSync } from "node:fs";
import path from "node:path";
import { defineRoom, defineServer, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import express, { type Application } from "express";
import { NOME_DO_JOGO, type RespostaDeStatus, SALA_PORTAL, SALA_VALE, VERSAO_DO_PROTOCOLO } from "@arrebol/shared";
import type { Banco } from "./banco/Banco.ts";
import { Contas } from "./contas/Contas.ts";
import { Passes } from "./contas/Passes.ts";
import { rotasDaConta, type ServicosDaConta } from "./contas/rotas.ts";
import { Presencas } from "./mundo/Presencas.ts";
import { Portal } from "./salas/Portal.ts";
import { type ServicosDoVale, valeCom } from "./salas/Vale.ts";

export interface OpcoesDoServidor {
  /** Pasta com o cliente já compilado. Sem ela, o servidor atende só o jogo. */
  pastaDoCliente?: string;
  /** Já migrado. Sem ele, todo mundo joga como visitante. */
  banco?: Banco;
  guardarACadaMs?: number;
}

const SEGURANCA = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self' ws: wss: data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
].join("; ");

export function configurarRotas(app: Application, opcoes: OpcoesDoServidor, servicos: ServicosDaConta) {
  app.disable("x-powered-by");
  // Atrás da hospedagem, quem sabe se a conexão é segura e de quem ela é, é o intermediário.
  app.set("trust proxy", 1);

  app.use((_req, res, next) => {
    res.setHeader("Content-Security-Policy", SEGURANCA);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.get("/api/status", (_req, res) => {
    const resposta: RespostaDeStatus = {
      ok: true,
      jogo: NOME_DO_JOGO,
      protocolo: VERSAO_DO_PROTOCOLO,
      online: matchMaker.stats.local.ccu,
      ligadoHaSegundos: Math.round(process.uptime()),
    };
    res.setHeader("Cache-Control", "no-store");
    res.json(resposta);
  });

  app.use("/api", rotasDaConta(servicos));

  const pasta = opcoes.pastaDoCliente;
  if (pasta && existsSync(path.join(pasta, "index.html"))) {
    // Arquivos com hash no nome nunca mudam; o index.html precisa ser sempre novo.
    app.use("/assets", express.static(path.join(pasta, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(pasta, { setHeaders: (res) => res.setHeader("Cache-Control", "no-cache") }));
  }
}

export function criarServidor(opcoes: OpcoesDoServidor = {}) {
  const { guardarACadaMs = 10_000 } = opcoes;
  // Todos dividem este mesmo objeto, então ligar o banco depois vale para as salas e para as rotas.
  const servicos: ServicosDaConta & ServicosDoVale = { contas: null, passes: new Passes(), presencas: new Presencas(), guardarACadaMs };
  let aberto: Banco | null = null;
  const ligarBanco = (banco: Banco) => {
    aberto = banco;
    servicos.contas = new Contas(banco);
  };
  if (opcoes.banco) ligarBanco(opcoes.banco);
  const servidor = defineServer({
    greet: false,
    transport: new WebSocketTransport({ pingInterval: 5000, pingMaxRetries: 3 }),
    rooms: { [SALA_PORTAL]: defineRoom(Portal), [SALA_VALE]: defineRoom(valeCom(servicos)) },
    express: (app) => configurarRotas(app, opcoes, servicos),
  });
  // Só depois que as salas guardaram todo mundo.
  servidor.onShutdown(async () => aberto?.fechar());
  return Object.assign(servidor, { ligarBanco });
}
