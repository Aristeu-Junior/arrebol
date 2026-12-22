import { existsSync } from "node:fs";
import path from "node:path";
import { defineRoom, defineServer, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import express, { type Application } from "express";
import { NOME_DO_JOGO, type RespostaDeStatus, SALA_PORTAL, SALA_VALE, VERSAO_DO_PROTOCOLO } from "@arrebol/shared";
import { Portal } from "./salas/Portal.ts";
import { Vale } from "./salas/Vale.ts";

export interface OpcoesDoServidor {
  /** Pasta com o cliente já compilado. Sem ela, o servidor atende só o jogo. */
  pastaDoCliente?: string;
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

export function configurarRotas(app: Application, opcoes: OpcoesDoServidor) {
  app.disable("x-powered-by");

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

  const pasta = opcoes.pastaDoCliente;
  if (pasta && existsSync(path.join(pasta, "index.html"))) {
    // Arquivos com hash no nome nunca mudam; o index.html precisa ser sempre novo.
    app.use("/assets", express.static(path.join(pasta, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(pasta, { setHeaders: (res) => res.setHeader("Cache-Control", "no-cache") }));
  }
}

export function criarServidor(opcoes: OpcoesDoServidor = {}) {
  return defineServer({
    greet: false,
    transport: new WebSocketTransport({ pingInterval: 5000, pingMaxRetries: 3 }),
    rooms: { [SALA_PORTAL]: defineRoom(Portal), [SALA_VALE]: defineRoom(Vale) },
    express: (app) => configurarRotas(app, opcoes),
  });
}
