// Busca as artes livres numa versão fixa. Nada aqui muda sozinho: para atualizar, troque o `commit`.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";

const PASTA = path.resolve(import.meta.dirname, "../../.arte-fonte");

export const FONTES = {
  gente: {
    url: "https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator",
    commit: "5062450da9533a28e24c80fb5da959af3c225b82",
  },
  cenario: { url: "https://github.com/ElizaWy/LPC", commit: "f07f7f5892e67c932c68f70bb04472f2c64e46bc" },
};

const git = (pasta, ...args) =>
  execFileSync("git", ["-C", pasta, ...args], { maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });

export function preparar() {
  mkdirSync(PASTA, { recursive: true });
  for (const [nome, { url, commit }] of Object.entries(FONTES)) {
    const pasta = path.join(PASTA, nome);
    if (!existsSync(pasta)) {
      mkdirSync(pasta);
      git(pasta, "init", "-q");
      git(pasta, "remote", "add", "origin", url);
      git(pasta, "config", "remote.origin.promisor", "true");
      git(pasta, "config", "remote.origin.partialclonefilter", "blob:none");
    }
    try {
      git(pasta, "cat-file", "-e", `${commit}^{tree}`);
    } catch {
      console.log(`Buscando ${url}`);
      git(pasta, "fetch", "-q", "--depth", "1", "--filter=blob:none", "origin", commit);
    }
  }
}

export function lerTexto(fonte, arquivo) {
  return git(path.join(PASTA, fonte), "show", `${FONTES[fonte].commit}:${arquivo}`).toString("utf8");
}

export function lerImagem(fonte, arquivo) {
  try {
    return PNG.sync.read(git(path.join(PASTA, fonte), "show", `${FONTES[fonte].commit}:${arquivo}`));
  } catch {
    throw new Error(`Não encontrei a imagem ${arquivo} em ${FONTES[fonte].url}`);
  }
}

const listas = new Map();
export function existe(fonte, arquivo) {
  if (!listas.has(fonte)) {
    const lista = git(path.join(PASTA, fonte), "ls-tree", "-r", "--name-only", "-z", FONTES[fonte].commit).toString("utf8").split("\0");
    listas.set(fonte, new Set(lista));
  }
  return listas.get(fonte).has(arquivo);
}
