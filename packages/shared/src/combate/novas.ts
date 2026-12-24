import type { Classe } from "../aparencia.ts";
import type { Alcance, Animacao, Habilidade } from "./habilidades.ts";
import type { Elemento } from "./elementos.ts";

/**
 * As sessenta habilidades das pontas do floco: dez por classe, três em cada caminho e uma no centro.
 * Cada linha diz o que muda; o resto vem do jeito de bater da classe.
 */
const s = (segundos: number) => Math.round(segundos * 60);
type Pedido = Pick<Habilidade, "nome" | "descricao" | "elemento" | "dano" | "recarga" | "alcance"> & Partial<Habilidade>;
const jeito = (animacao: Animacao) => (pedido: Pedido): Habilidade => ({ animacao, duracao: 30, acerto: 14, andando: 0.35, empurrao: 0, ...pedido });

const circulo = (raio: number): Alcance => ({ tipo: "area", forma: { tipo: "circulo", raio } });
const cone = (alcance: number, abertura: number): Alcance => ({ tipo: "area", forma: { tipo: "cone", alcance, abertura } });
const linha = (comprimento: number, largura: number): Alcance => ({ tipo: "area", forma: { tipo: "linha", comprimento, largura } });
const alvo = (raio: number, distancia: number, demora: number, chuva?: { quantas: number; espalha: number; cada: number }): Alcance => ({ tipo: "alvo", raio, distancia, demora, ...(chuva ? { chuva } : {}) });
const tiro = (velocidade: number, distancia: number, raio: number, mais: Partial<Extract<Alcance, { tipo: "projetil" }>> = {}): Alcance => ({ tipo: "projetil", velocidade, distancia, raio, ...mais });
/** Um tiro para cada lado, sem repetir o primeiro. */
const roda = (quantos: number) => ({ quantos, leque: 360 - 360 / quantos });
const campo = (raio: number, dura: number, cada: number, distancia?: number): Alcance => ({ tipo: "campo", raio, dura, cada, ...(distancia ? { distancia } : {}) });
const corrente = (distancia: number, salto: number, alvos: number): Alcance => ({ tipo: "corrente", distancia, salto, alvos });
const rastro = (largura: number): Alcance => ({ tipo: "rastro", largura });

const g = jeito("corte");
const c = jeito("disparo");
const m = jeito("estocada");
const marcaDe = (marca: Elemento, tambem?: Elemento) => ({ marca, ...(tambem ? { tambem } : {}) });

export const NOVAS = {
  // ---- Guardião
  bastiao: g({ nome: "Bastião", descricao: "Uma roda de escudos protege você e os amigos em volta.", elemento: "fisico", dano: 0, recarga: s(16), alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 170, escudo: 46 } }),
  "corrente-de-ferro": g({ nome: "Corrente de ferro", descricao: "Laça todos à frente e os arrasta até você.", elemento: "fisico", dano: 20, recarga: s(9), empurrao: -92, alcance: cone(170, 46), provoca: 170 }),
  cidadela: g({ nome: "Cidadela", descricao: "Ergue torres de pedra por 8 segundos: quem é amigo ali dentro sofre menos e se cura.", elemento: "fisico", dano: 10, recarga: s(26), duracao: 34, acerto: 17, semMarca: true, alcance: campo(120, 8, 1), efeito: { em: "aliados", raio: 120, cura: 7, bencao: "abrigo" } }),
  bigorna: g({ nome: "Bigorna", descricao: "Uma bigorna em brasa cai do céu e atordoa.", elemento: "fogo", dano: 40, recarga: s(9), alcance: alvo(46, 170, 0.45), marca: "raio" }),
  fenda: g({ nome: "Fenda", descricao: "Abre uma rachadura reta, que explode três vezes.", elemento: "fisico", dano: 19, recarga: s(11), duracao: 34, acerto: 16, andando: 0.1, empurrao: 6, semMarca: true, alcance: linha(210, 44), ecos: { vezes: 2, cada: 0.35 } }),
  cataclismo: g({ nome: "Cataclismo", descricao: "Salta e parte o chão inteiro em volta. O tremor bate de novo.", elemento: "fisico", dano: 46, recarga: s(22), duracao: 44, acerto: 26, andando: 0, empurrao: 30, marca: "raio", alcance: circulo(136), ecos: { vezes: 1, cada: 0.5 } }),
  "lanca-do-juramento": g({ nome: "Lança do juramento", descricao: "Arremessa uma lança de luz que atravessa todos e cura parte do dano.", elemento: "luz", dano: 34, recarga: s(8), rouba: 0.25, alcance: tiro(460, 320, 11, { atravessa: true }) }),
  "sangue-de-ferro": g({ nome: "Sangue de ferro", descricao: "Endurece o sangue: escudo forte, e cada golpe recebido volta para quem bateu.", elemento: "sombra", dano: 0, recarga: s(17), duracao: 18, acerto: 7, andando: 0.7, alcance: { tipo: "mim" }, efeito: { em: "mim", escudo: 40, bencao: "juramento" } }),
  "ira-dos-caidos": g({ nome: "Ira dos caídos", descricao: "Espadas de quem já caiu giram em volta. Quanto menos vida você tem, mais forte.", elemento: "luz", dano: 38, recarga: s(21), desespero: 1, rouba: 0.25, alcance: circulo(118), ecos: { vezes: 1, cada: 0.4 } }),
  colosso: g({ nome: "Colosso de bronze", descricao: "Talos desce sobre você: o chão some em volta, e os amigos ganham um escudo enorme.", elemento: "fogo", dano: 84, recarga: s(48), duracao: 50, acerto: 28, andando: 0, empurrao: 44, marca: "raio", alcance: circulo(160), provoca: 220, efeito: { em: "aliados", raio: 200, escudo: 70, bencao: "coragem" } }),

  // ---- Lâmina
  "beijo-da-vibora": g({ nome: "Beijo da víbora", descricao: "Passa pelo inimigo deixando um rastro de veneno.", elemento: "natureza", dano: 28, recarga: s(7), duracao: 18, acerto: 13, andando: 0, alcance: rastro(38), avanco: { passos: 12, velocidade: 540, protege: true } }),
  "chuva-de-agulhas": g({ nome: "Chuva de agulhas", descricao: "Sete leques de agulhas envenenadas caem onde você mira.", elemento: "natureza", dano: 13, recarga: s(11), alcance: alvo(36, 220, 0.4, { quantas: 7, espalha: 62, cada: 0.12 }) }),
  hidra: g({ nome: "Hidra", descricao: "Nove cabeças de veneno saem em volta e estouram no que tocarem.", elemento: "natureza", dano: 26, recarga: s(20), alcance: tiro(260, 200, 11, { ...roda(9), explode: 40 }) }),
  "roda-rubra": g({ nome: "Roda rubra", descricao: "Lança uma roda de lâminas que atravessa todos e devolve vida.", elemento: "fisico", dano: 30, recarga: s(8), rouba: 0.35, alcance: tiro(300, 260, 18, { atravessa: true }) }),
  "mil-cortes": g({ nome: "Mil cortes", descricao: "Seis cortes num piscar de olhos em tudo o que está à frente.", elemento: "fisico", dano: 11, recarga: s(11), duracao: 40, acerto: 8, andando: 0.2, alcance: cone(82, 120), ecos: { vezes: 5, cada: 0.11 } }),
  "eclipse-de-sangue": g({ nome: "Eclipse de sangue", descricao: "Uma lua vermelha se abre em volta e bebe a vida de todos.", elemento: "sombra", dano: 62, recarga: s(23), duracao: 38, acerto: 20, rouba: 0.4, alcance: circulo(124) }),
  "danca-das-sombras": g({ nome: "Dança das sombras", descricao: "Oito sombras suas correm para todos os lados.", elemento: "sombra", dano: 24, recarga: s(9), alcance: tiro(380, 180, 14, { ...roda(8), atravessa: true }) }),
  guilhotina: g({ nome: "Guilhotina", descricao: "Uma lâmina enorme cai onde você mira. Dobra em quem está com pouca vida.", elemento: "sombra", dano: 46, recarga: s(12), alcance: alvo(40, 200, 0.5), executa: { abaixo: 0.4, vezes: 2 } }),
  "meia-noite": g({ nome: "Meia-noite", descricao: "Apaga a luz em volta por 6 segundos: fere, enfraquece e deixa você oculto.", elemento: "sombra", dano: 15, recarga: s(24), alcance: campo(116, 6, 0.8), efeito: { em: "mim", raio: 116, bencao: "oculto" } }),
  "noite-sem-lua": g({ nome: "Noite sem lua", descricao: "O mundo para, e você corta todos os que estão em volta. Dobra em quem está pela metade.", elemento: "sombra", dano: 70, recarga: s(46), duracao: 46, acerto: 26, andando: 0, alcance: circulo(168), executa: { abaixo: 0.5, vezes: 2 }, efeito: { em: "mim", bencao: "oculto" } }),

  // ---- Caçador
  enxame: c({ nome: "Enxame", descricao: "Uma flecha cheia de vespas que pulam por até seis inimigos.", elemento: "natureza", dano: 24, recarga: s(9), alcance: corrente(280, 130, 6) }),
  "jardim-de-espinhos": c({ nome: "Jardim de espinhos", descricao: "Raízes crescem onde você mira por 6 segundos.", elemento: "natureza", dano: 13, recarga: s(13), alcance: campo(82, 6, 0.75, 250), tambem: "gelo" }),
  "mae-serpente": c({ nome: "Mãe-serpente", descricao: "Cinco serpentes gigantes brotam do chão, uma atrás da outra.", elemento: "natureza", dano: 32, recarga: s(21), alcance: alvo(50, 270, 0.5, { quantas: 5, espalha: 74, cada: 0.22 }) }),
  saraivada: c({ nome: "Saraivada", descricao: "Sete flechas juntas, quase em linha reta, que devolvem vida.", elemento: "fisico", dano: 11, recarga: s(8), rouba: 0.3, empurrao: 4, alcance: tiro(480, 300, 6, { quantos: 7, leque: 22 }) }),
  "estaca-de-prata": c({ nome: "Estaca de prata", descricao: "Um tiro pesado que explode em prata e luz.", elemento: "luz", dano: 48, recarga: s(11), duracao: 42, acerto: 25, andando: 0.15, empurrao: 16, alcance: tiro(560, 380, 9, { explode: 56 }) }),
  "cacada-selvagem": c({ nome: "Caçada selvagem", descricao: "Uma matilha de espíritos corre à sua frente e atravessa tudo.", elemento: "sombra", dano: 22, recarga: s(20), rouba: 0.2, alcance: tiro(330, 340, 15, { quantos: 9, leque: 74, atravessa: true }) }),
  arpao: c({ nome: "Arpão", descricao: "Fisga o primeiro que acertar e o puxa para perto.", elemento: "gelo", dano: 26, recarga: s(9), empurrao: -130, alcance: tiro(440, 300, 10) }),
  "campo-minado": c({ nome: "Campo minado", descricao: "Espalha seis bombas de gelo que estouram em seguida.", elemento: "gelo", dano: 24, recarga: s(12), empurrao: 10, alcance: alvo(42, 230, 0.7, { quantas: 6, espalha: 78, cada: 0.1 }) }),
  "inverno-subito": c({ nome: "Inverno súbito", descricao: "Uma nevasca prende todos em volta e os deixa lentos.", elemento: "gelo", dano: 46, recarga: s(22), alcance: circulo(134), ...marcaDe("raio", "gelo") }),
  "flechas-de-artemis": c({ nome: "Flechas de Ártemis", descricao: "O céu inteiro atira por você: dezesseis flechas de luar.", elemento: "luz", dano: 30, recarga: s(46), duracao: 48, acerto: 24, andando: 0.1, alcance: alvo(44, 300, 0.5, { quantas: 16, espalha: 130, cada: 0.11 }) }),

  // ---- Mago
  "serpente-de-fogo": m({ nome: "Serpente de fogo", descricao: "Uma cobra de chamas corre em linha reta e volta a queimar.", elemento: "fogo", dano: 24, recarga: s(8), alcance: linha(230, 46), ecos: { vezes: 1, cada: 0.4 } }),
  "anel-de-brasas": m({ nome: "Anel de brasas", descricao: "Um círculo de fogo queima em volta de você por 6 segundos.", elemento: "fogo", dano: 14, recarga: s(13), alcance: campo(88, 6, 0.7) }),
  "sol-caido": m({ nome: "Sol caído", descricao: "Um pedaço do sol desce devagar e engole tudo onde você mira.", elemento: "fogo", dano: 88, recarga: s(23), duracao: 44, acerto: 22, andando: 0.1, empurrao: 22, alcance: alvo(108, 280, 1.1) }),
  "espinhos-de-gelo": m({ nome: "Espinhos de gelo", descricao: "Cristais brotam do chão em linha, um depois do outro.", elemento: "gelo", dano: 34, recarga: s(8), empurrao: 8, alcance: linha(220, 50) }),
  "prisao-de-cristal": m({ nome: "Prisão de cristal", descricao: "Fecha quem estiver na mira dentro de um cristal.", elemento: "gelo", dano: 34, recarga: s(12), alcance: alvo(58, 260, 0.45), ...marcaDe("raio", "gelo") }),
  "zero-absoluto": m({ nome: "Zero absoluto", descricao: "O ar congela e estala três vezes em volta de você.", elemento: "gelo", dano: 27, recarga: s(22), duracao: 40, acerto: 20, andando: 0.1, alcance: circulo(138), ecos: { vezes: 2, cada: 0.4 } }),
  "orbe-de-raios": m({ nome: "Orbe de raios", descricao: "Uma esfera lenta que atravessa todos e estala no fim.", elemento: "raio", dano: 34, recarga: s(8), semMarca: true, alcance: tiro(170, 280, 24, { atravessa: true, explode: 60 }) }),
  "teia-eletrica": m({ nome: "Teia elétrica", descricao: "Liga até nove inimigos numa teia de raios.", elemento: "raio", dano: 32, recarga: s(12), alcance: corrente(280, 170, 9) }),
  "furia-de-indra": m({ nome: "Fúria de Indra", descricao: "Doze relâmpagos caem onde você mira.", elemento: "raio", dano: 26, recarga: s(22), semMarca: true, alcance: alvo(42, 280, 0.35, { quantas: 12, espalha: 100, cada: 0.13 }) }),
  "buraco-negro": m({ nome: "Buraco negro", descricao: "Rasga o céu e puxa todos para dentro por 5 segundos.", elemento: "sombra", dano: 25, recarga: s(48), duracao: 48, acerto: 24, andando: 0.1, empurrao: -46, alcance: campo(150, 5, 0.5, 270) }),

  // ---- Sacerdote
  "chuva-de-luz": g({ nome: "Chuva de luz", descricao: "Uma chuva morna cura muito você e os amigos em volta.", elemento: "luz", dano: 0, recarga: s(17), alcance: { tipo: "mim" }, efeito: { em: "aliados", raio: 190, cura: 58 } }),
  "asas-de-serafim": g({ nome: "Asas de serafim", descricao: "Voa por cima dos inimigos, sem ser atingido, e pousa curando.", elemento: "luz", dano: 22, recarga: s(11), duracao: 22, acerto: 16, andando: 0, alcance: rastro(44), avanco: { passos: 15, velocidade: 500, protege: true }, efeito: { em: "aliados", raio: 110, cura: 26 } }),
  "arvore-da-vida": g({ nome: "Árvore da vida", descricao: "Yggdrasil brota ali por 9 segundos e cura todos à sombra dela.", elemento: "natureza", dano: 0, recarga: s(26), alcance: campo(124, 9, 1), efeito: { em: "aliados", raio: 124, cura: 11, bencao: "aurora" } }),
  "cruz-sagrada": g({ nome: "Cruz sagrada", descricao: "Quatro ondas de luz, em cruz, atravessam tudo.", elemento: "luz", dano: 30, recarga: s(8), alcance: tiro(360, 210, 16, { ...roda(4), atravessa: true }) }),
  "espadas-do-ceu": g({ nome: "Espadas do céu", descricao: "Sete espadas de luz se cravam onde você mira.", elemento: "luz", dano: 19, recarga: s(12), alcance: alvo(36, 250, 0.4, { quantas: 7, espalha: 66, cada: 0.12 }) }),
  "trombeta-final": g({ nome: "Trombeta final", descricao: "Um sopro de luz que varre a frente inteira.", elemento: "luz", dano: 56, recarga: s(21), duracao: 38, acerto: 18, empurrao: 50, alcance: cone(200, 92) }),
  "correntes-do-abismo": g({ nome: "Correntes do abismo", descricao: "Um poço se abre onde você mira e puxa todos por 4 segundos.", elemento: "sombra", dano: 12, recarga: s(12), empurrao: -30, alcance: campo(88, 4, 0.6, 230) }),
  "olho-maldito": g({ nome: "Olho maldito", descricao: "Um olho flutua devagar, atravessa todos e estoura em praga.", elemento: "sombra", dano: 32, recarga: s(9), tambem: "natureza", alcance: tiro(180, 260, 20, { atravessa: true, explode: 56 }) }),
  "sete-pragas": g({ nome: "Sete pragas", descricao: "Gafanhotos cobrem tudo em volta: veneno, fraqueza e medo.", elemento: "natureza", dano: 46, recarga: s(22), tambem: "sombra", assusta: 1.2, alcance: circulo(134) }),
  "juizo-final": g({ nome: "Juízo final", descricao: "O céu se abre: fere todos na mira e cura todos os amigos em volta de você.", elemento: "luz", dano: 96, recarga: s(48), duracao: 50, acerto: 26, andando: 0.1, alcance: alvo(134, 270, 0.9), efeito: { em: "aliados", raio: 220, cura: 60 } }),

  // ---- Bardo
  "passo-de-cometa": m({ nome: "Passo de cometa", descricao: "Risca o chão com um rastro de estrelas e queima quem ficou no caminho.", elemento: "fogo", dano: 30, recarga: s(7), duracao: 18, acerto: 13, andando: 0, alcance: rastro(42), avanco: { passos: 13, velocidade: 560, protege: true } }),
  "ritmo-frenetico": m({ nome: "Ritmo frenético", descricao: "Cinco batidas seguidas em volta, cada uma mais rápida.", elemento: "raio", dano: 14, recarga: s(11), semMarca: true, duracao: 42, acerto: 9, andando: 0.6, alcance: circulo(84), ecos: { vezes: 4, cada: 0.17 } }),
  "estrela-cadente": m({ nome: "Estrela cadente", descricao: "Três estrelas caem na mira e se partem em faíscas.", elemento: "luz", dano: 38, recarga: s(20), empurrao: 12, alcance: alvo(58, 270, 0.55, { quantas: 3, espalha: 46, cada: 0.3 }) }),
  "canhao-de-som": m({ nome: "Canhão de som", descricao: "Um acorde grave em linha reta que joga todos para trás.", elemento: "raio", dano: 38, recarga: s(8), empurrao: 54, semMarca: true, alcance: linha(240, 54) }),
  "chuva-de-notas": m({ nome: "Chuva de notas", descricao: "Oito notas pesadas caem onde você mira.", elemento: "raio", dano: 17, recarga: s(12), semMarca: true, alcance: alvo(38, 240, 0.4, { quantas: 8, espalha: 72, cada: 0.13 }) }),
  orquestra: m({ nome: "Orquestra", descricao: "Instrumentos fantasmas tocam por 8 segundos: ferem os inimigos e animam os amigos.", elemento: "natureza", dano: 12, recarga: s(25), semMarca: true, andando: 0.6, alcance: campo(122, 8, 1), efeito: { em: "aliados", raio: 122, cura: 5, bencao: "balada" } }),
  "canto-de-sereia": m({ nome: "Canto de sereia", descricao: "Uma melodia que puxa todos em volta para perto, lentos.", elemento: "gelo", dano: 24, recarga: s(10), empurrao: -80, alcance: circulo(150) }),
  "eco-partido": m({ nome: "Eco partido", descricao: "Dez cacos de som saem em volta e enfraquecem.", elemento: "sombra", dano: 22, recarga: s(11), alcance: tiro(320, 200, 11, roda(10)) }),
  requiem: m({ nome: "Réquiem", descricao: "A última música: fere, assusta e enfraquece todos em volta, duas vezes.", elemento: "sombra", dano: 34, recarga: s(22), duracao: 40, acerto: 20, tambem: "gelo", assusta: 1, alcance: circulo(138), ecos: { vezes: 1, cada: 0.6 } }),
  "sinfonia-do-fim": m({ nome: "Sinfonia do fim", descricao: "Quatro movimentos, cada um estremecendo o vale inteiro em volta.", elemento: "raio", dano: 27, recarga: s(48), duracao: 60, acerto: 18, andando: 0.3, empurrao: 14, alcance: circulo(166), ecos: { vezes: 3, cada: 0.38 }, efeito: { em: "aliados", raio: 200, bencao: "balada" } }),
} as const satisfies Record<string, Habilidade>;

type Novas = keyof typeof NOVAS;
/** Três habilidades por caminho, da mais perto do centro à ponta. */
export const NOVAS_DO_CAMINHO: Readonly<Record<Classe, readonly (readonly [Novas, Novas, Novas])[]>> = {
  guardiao: [["corrente-de-ferro", "bastiao", "cidadela"], ["bigorna", "fenda", "cataclismo"], ["lanca-do-juramento", "sangue-de-ferro", "ira-dos-caidos"]],
  lamina: [["beijo-da-vibora", "chuva-de-agulhas", "hidra"], ["roda-rubra", "mil-cortes", "eclipse-de-sangue"], ["danca-das-sombras", "guilhotina", "meia-noite"]],
  cacador: [["enxame", "jardim-de-espinhos", "mae-serpente"], ["saraivada", "estaca-de-prata", "cacada-selvagem"], ["arpao", "campo-minado", "inverno-subito"]],
  mago: [["serpente-de-fogo", "anel-de-brasas", "sol-caido"], ["espinhos-de-gelo", "prisao-de-cristal", "zero-absoluto"], ["orbe-de-raios", "teia-eletrica", "furia-de-indra"]],
  sacerdote: [["asas-de-serafim", "chuva-de-luz", "arvore-da-vida"], ["cruz-sagrada", "espadas-do-ceu", "trombeta-final"], ["olho-maldito", "correntes-do-abismo", "sete-pragas"]],
  bardo: [["passo-de-cometa", "ritmo-frenetico", "estrela-cadente"], ["canhao-de-som", "chuva-de-notas", "orquestra"], ["canto-de-sereia", "eco-partido", "requiem"]],
};
export const SUPREMA: Readonly<Record<Classe, Novas>> = {
  guardiao: "colosso", lamina: "noite-sem-lua", cacador: "flechas-de-artemis", mago: "buraco-negro", sacerdote: "juizo-final", bardo: "sinfonia-do-fim",
};
