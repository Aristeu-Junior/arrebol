// Grava PNG com paleta quando cabem 256 cores: as folhas de pixel art ficam com menos da metade do tamanho.
import { deflateSync } from "node:zlib";
import { PNG } from "pngjs";

const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (dados) => (dados.reduce((c, b) => TABELA[(c ^ b) & 255] ^ (c >>> 8), 0xffffffff) ^ 0xffffffff) >>> 0;

function pedaco(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, "latin1"), dados]);
  const saida = Buffer.alloc(corpo.length + 8);
  saida.writeUInt32BE(dados.length, 0);
  corpo.copy(saida, 4);
  saida.writeUInt32BE(crc(corpo), corpo.length + 4);
  return saida;
}

export function gravarEnxuto(png) {
  const { width, height, data } = png;
  const indices = new Map();
  const pixels = Buffer.alloc((width + 1) * height);
  for (let i = 0, y = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i += 4) {
      // Todo transparente é o mesmo, qualquer que seja a cor escondida nele.
      const cor = data[i + 3] === 0 ? 0 : data.readUInt32BE(i);
      let n = indices.get(cor);
      if (n === undefined) {
        if (indices.size === 256) return PNG.sync.write(png, { deflateLevel: 9 });
        indices.set(cor, (n = indices.size));
      }
      pixels[y * (width + 1) + 1 + x] = n;
    }
  }
  const cores = [...indices.keys()];
  const paleta = Buffer.from(cores.flatMap((c) => [(c >>> 24) & 255, (c >>> 16) & 255, (c >>> 8) & 255]));
  const cabeca = Buffer.alloc(13);
  cabeca.writeUInt32BE(width, 0);
  cabeca.writeUInt32BE(height, 4);
  cabeca.set([8, 3, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco("IHDR", cabeca), pedaco("PLTE", paleta), pedaco("tRNS", Buffer.from(cores.map((c) => c & 255))),
    pedaco("IDAT", deflateSync(pixels, { level: 9 })), pedaco("IEND", Buffer.alloc(0)),
  ]);
}
