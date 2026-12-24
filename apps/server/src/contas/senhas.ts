import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";

/** Custo do scrypt recomendado pela OWASP para 32 MB de memória. */
const CUSTO = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const TAMANHO = 32;
/** Cada conta gasta 32 MB por uma fração de segundo; o servidor gratuito tem 512 MB. */
const AO_MESMO_TEMPO = 2;

let ocupados = 0;
const fila: (() => void)[] = [];

async function derivar(senha: string, sal: Buffer): Promise<Buffer> {
  if (ocupados >= AO_MESMO_TEMPO) await new Promise<void>((ok) => fila.push(ok));
  else ocupados += 1;
  try {
    return await new Promise((ok, falhou) =>
      scrypt(senha.normalize("NFKC"), sal, TAMANHO, CUSTO, (erro, chave) => (erro ? falhou(erro) : ok(chave))),
    );
  } finally {
    // Passa a vaga adiante sem soltá-la, para ninguém furar a fila.
    const proximo = fila.shift();
    if (proximo) proximo();
    else ocupados -= 1;
  }
}

export async function embaralharSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `scrypt.${sal.toString("base64url")}.${(await derivar(senha, sal)).toString("base64url")}`;
}

/** Usada quando a conta não existe, para a resposta demorar o mesmo tanto. */
const DE_MENTIRA = `scrypt.${randomBytes(16).toString("base64url")}.${randomBytes(TAMANHO).toString("base64url")}`;

export async function conferirSenha(senha: string, guardada: string | undefined): Promise<boolean> {
  const [, sal = "", esperada = ""] = (guardada ?? DE_MENTIRA).split(".");
  const chave = await derivar(senha, Buffer.from(sal, "base64url"));
  const certa = Buffer.from(esperada, "base64url");
  return certa.length === chave.length && timingSafeEqual(certa, chave) && guardada !== undefined;
}

/** Sessões e códigos já são sorteados e compridos: um embaralho rápido basta para não guardá-los às claras. */
export const embaralharSegredo = (segredo: string) => createHash("sha256").update(segredo).digest("hex");

export const sortearSessao = () => randomBytes(32).toString("base64url");

/** Sem 0, 1, I e O, que se confundem no papel. */
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function sortearCodigo(): string {
  const grupo = () => Array.from({ length: 5 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
  return Array.from({ length: 4 }, grupo).join("-");
}

/** Aceita o código como a pessoa digitar: minúsculas, espaços ou sem traços. */
export const limparCodigo = (bruto: unknown) => (typeof bruto === "string" ? bruto.slice(0, 100).toUpperCase().replace(/[^A-Z0-9]/g, "") : "");
