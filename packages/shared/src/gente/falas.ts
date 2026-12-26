import type { Classe, Raca } from "../aparencia.ts";
import type { Bolsa } from "./bolsa.ts";
import type { NomeDeItem } from "./itens.ts";
import { type NomeDeMorador, NOMES_DE_MORADOR } from "./moradores.ts";
import type { NomeDeObjetivo } from "./objetivos.ts";

/**
 * O que os moradores dizem quando se puxa conversa.
 *
 * Cada fala pode pedir alguma coisa para ser dita: um lugar visitado, um objetivo cumprido, a raça de
 * quem ouve, a hora. Entre as que cabem agora, vem primeiro a mais particular que a pessoa ainda não
 * ouviu. Só depois de esgotar todas é que alguma volta, e nunca a última dita.
 */
export type Hora = "madrugada" | "manha" | "tarde" | "noite";

/** Como está quem puxa a conversa. */
export interface Ouvinte {
  nivel: number;
  classe: Classe;
  raca: Raca;
  bolsa: Bolsa;
  hora: Hora;
}

interface Pede {
  /** Já cumpriu este objetivo. */
  feito?: NomeDeObjetivo;
  /** Está no meio deste. */
  fazendo?: NomeDeObjetivo;
  /** Já pisou nesta região. */
  marco?: string;
  classe?: Classe;
  raca?: Raca;
  tem?: NomeDeItem;
  hora?: Hora;
  ouroMinimo?: number;
  ouroMaximo?: number;
  nivelMinimo?: number;
  nivelMaximo?: number;
}
/** Quanto cada condição torna a fala particular: a notícia mais fresca vem antes do assunto de sempre. */
const PESO: Record<keyof Pede, number> = { fazendo: 9, feito: 8, marco: 6, tem: 5, raca: 4, classe: 4, ouroMinimo: 3, ouroMaximo: 3, hora: 2, nivelMinimo: 2, nivelMaximo: 2 };

export interface FalaDoMorador {
  /** Não muda enquanto a fala não sair do lugar: novas entram no fim da lista. */
  id: string;
  texto: string;
  pede: Pede;
  peso: number;
}

type Linha = string | readonly [texto: string, pede: Pede];

const LINHAS: Readonly<Record<NomeDeMorador, readonly Linha[]>> = {
  marta: [
    "Do arco para fora, cada um responde pela própria pele.",
    "A gruta ao norte abriu no inverno passado. Desde então os mortos não ficam deitados.",
    "Se o chão ficar vermelho, saia dele. Já enterrei gente que parou para pensar.",
    "Minha lança tem nome. Não digo qual. Ela é tímida.",
    "Guarda boa é a que ninguém lembra que existe. Eu durmo pouco para isso.",
    "Quando eu era recruta, me mandaram vigiar uma pedra. Vigiei três dias. No quarto, a pedra tinha saído.",
    "Se ouvir o sino, corra para a praça. Se o sino estiver correndo, corra mais.",
    ["Você ainda segura a arma como quem segura um guarda-chuva. Vai passar.", { nivelMaximo: 4 }],
    ["Já anda com o peso no pé certo. Alguém ensinou, ou foi o susto?", { nivelMinimo: 8, nivelMaximo: 15 }],
    ["Os recrutas me perguntaram de você. Eu disse que era exagero. Não era.", { nivelMinimo: 16 }],
    ["Outro Guardião. Bom. Escudo a gente nunca tem de sobra.", { classe: "guardiao" }],
    ["Lâmina, é? Então faça o favor de aparecer pela frente quando falar comigo.", { classe: "lamina" }],
    ["Orc na guarda eu já tive dois. Um virou capitão em outra vila. O outro virou lenda.", { raca: "orc" }],
    ["Goblin, vou contar as moedas do meu bolso agora e de novo quando você sair. Sem ofensa.", { raca: "goblin" }],
    ["A estrada está limpa. Hoje passaram três carroças e um padre perdido.", { feito: "javalis" }],
    ["Pus seu nome no quadro de avisos. Do lado bom do quadro.", { feito: "pedagio" }],
    ["Dormi a noite toda, pela primeira vez desde o inverno. A gruta ficou quieta.", { feito: "vigilia" }],
    ["O remador entrou no salão. Às vezes ainda penso nele. Trezentos anos numa cadeira.", { feito: "remador-sentado" }],
    ["Você foi ao cemitério? Meu pai está lá. Ele não levanta. Eu pedi com jeito.", { marco: "cemiterio" }],
    ["Tem neve do Passo na sua capa. Lá em cima, frio é o menor dos problemas.", { marco: "jarl" }],
    ["Boca do Vulcão. Você foi e voltou. Sente-se um pouco, isso é uma ordem.", { marco: "vulcao" }],
    ["Ainda faltam javalis. Eles investem em linha reta. Você, não.", { fazendo: "javalis" }],
    ["A esta hora só tem de pé guarda, padeiro e gente com problema. Você não faz pão.", { hora: "madrugada" }],
  ],
  tobias: [
    "Pão de ontem é metade do preço. Mentira, é o mesmo preço.",
    "Acendo o forno antes do sol. O sol é que devia me agradecer.",
    "Quem luta de barriga vazia volta carregado.",
    "O segredo da casca é a paciência. O segredo do miolo é não contar o segredo da casca.",
    "Uma vez fiz um pão tão bom que não quis vender. Casei com ele. Durou uma semana.",
    "A Lívia diz que fruta é mais saudável. Fruta nunca segurou uma porta de castelo. Pão velho já.",
    "Meu avô forjava machado. Eu forjo pão. A família nunca mais passou fome nem ganhou guerra.",
    ["Bom dia! O primeiro da fornada é sempre meu. O segundo pode ser seu.", { hora: "manha" }],
    ["Ainda acordado? Então me ajude a decidir: isto está dourado ou está queimado?", { hora: "madrugada" }],
    ["De tarde o cheiro vai até o açude. O Nilo diz que os peixes choram.", { hora: "tarde" }],
    ["Você já tem pão na mochila! Estou emocionado. Compre outro.", { tem: "pao" }],
    ["Nem para um pão? Olhe, javali deixa moeda. Não me pergunte por que javali anda com moeda.", { ouroMaximo: 5 }],
    ["Com esse ouro todo dava para comprar o forno. Não vendo o forno.", { ouroMinimo: 500 }],
    ["Um anão! Finalmente alguém que mastiga direito.", { raca: "anao" }],
    ["Elfo come pão pela beiradinha. Eu respeito, mas dói de ver.", { raca: "elfo" }],
    ["Bardo, faça uma música sobre pão. Uma triste. Pão merece.", { classe: "bardo" }],
    ["O Nilo mandou dizer que o pão chegou quente. Foi o elogio mais comprido que ele já fez.", { feito: "fornada" }],
    ["A farinha chegou hoje, e quem trouxe tinha rosto. Você não sabe a paz que isso dá.", { feito: "farinha-com-susto" }],
    ["O menino comeu três pães e pediu desculpa. Em Avalon não ensinam a pedir desculpa. Ele voltou mesmo.", { feito: "nada-de-comer" }],
    ["Você andou no moinho. Tem palha na sua bota. Palha comum, não é? Diga que é comum.", { marco: "moinho" }],
    ["A fornada do Nilo está esfriando na sua mão. Eu sinto daqui.", { fazendo: "fornada" }],
    ["Foi ao pântano? E o caldeirão da bruxa, usava sal? Curiosidade de profissional.", { marco: "pantano" }],
  ],
  livia: [
    "As maçãs vêm de uma muda antiga. Minha avó dizia que os deuses do norte brigavam por elas.",
    "Não aperte as mangas.",
    "Troco receita por história. Dinheiro também serve.",
    "Fruta boa se escolhe pelo som. Bata na melancia e escute. Se ela responder, não compre.",
    "Eu converso com as mudas toda manhã. Hoje a pereira estava de mau humor.",
    "Tem uma maçã na banca que nunca estraga. Eu não mexo nela. Ela não mexe comigo.",
    "O Tobias diz que pão é comida de verdade. Pergunte a ele quem faz a geleia.",
    ["O sereno ainda está na casca. Esta é a melhor hora da fruta.", { hora: "manha" }],
    ["De noite as maçãs brilham um pouquinho. Só um pouquinho. Não conte.", { hora: "noite" }],
    ["Você também acorda a esta hora por causa das estrelas, ou foi só fome?", { hora: "madrugada" }],
    ["Elfo da mata ou da cidade? Deixe, eu vejo pela mão. Você já subiu em árvore.", { raca: "elfo" }],
    ["Dracônico, por favor, não suspire perto dos figos. Da última vez viraram doce.", { raca: "draconico" }],
    ["Um sacerdote na feira! Benza os pêssegos. Eles andam caindo antes da hora.", { classe: "sacerdote" }],
    ["Já tem maçã da minha banca na sua mochila. Guarde para a hora feia. Ela sabe quando é.", { tem: "maca" }],
    ["Está sem moeda, não é? Sente aqui, pelo menos cheire. Cheirar é de graça.", { ouroMaximo: 5 }],
    ["Nunca mais recebi bilhete da mansão. A letra era linda. Queimei todos assim mesmo.", { feito: "mesa-posta" }],
    ["A estrela com o seu nome apareceu cedo hoje. Bem em cima da padaria.", { feito: "a-que-le-o-ceu" }],
    ["Você contou as janelas da mansão? Por dentro também? Então não volte lá de noite.", { marco: "vesper" }],
    ["Avalon! Diga que não comeu nada. Nem uma amora? Mostre a língua.", { marco: "avalon" }],
    ["Trouxe uma folha da selva no ombro. Posso ficar? Nunca vi esse verde.", { marco: "selva" }],
    ["O observatório ainda está de pé? Minha avó namorou lá. Não com um astrônomo.", { marco: "observatorio" }],
    ["Tenha cuidado com os criados. Eles servem tudo. Tudo.", { fazendo: "mesa-posta" }],
  ],
  amina: [
    "Presa, osso, brasa fria: compro tudo o que a mata devolver.",
    "Este fio saiu de um labirinto. Quem o segura sempre acha a saída.",
    "Vim de três desertos daqui. Fiquei pela luz do fim da tarde.",
    "Nunca digo de quem comprei nem para quem vendi. Por isso todo mundo me conta.",
    "Um pano bom tem direito e avesso. Gente também. Eu olho o avesso primeiro.",
    "Já troquei um camelo por um mapa. O mapa levava a outro camelo.",
    "O preço é justo. Se não fosse, eu estaria sorrindo mais.",
    ["Que barulho bonito faz a sua mochila. Isso é presa de javali?", { tem: "presa" }],
    ["Tem osso antigo aí, eu sinto o frio. A Ingrid paga com aço. Eu pago com moeda.", { tem: "osso" }],
    ["Brasa fria! Segure com cuidado, ela gosta de ser olhada.", { tem: "brasa" }],
    ["Já leva um fio com você. Esperteza. Os ossos que eu compro são de quem não levou.", { tem: "fio" }],
    ["Bolsa cheia, passo leve. Cuidado, eu notei. Outros também notam.", { ouroMinimo: 400 }],
    ["Hoje eu não vendo nada para você. Hoje você precisa é me trazer alguma coisa.", { ouroMaximo: 8 }],
    ["Goblin, vamos poupar tempo: diga o seu preço, eu finjo um susto, e a gente fecha na metade.", { raca: "goblin" }],
    ["Humano daqui mesmo? Vocês andam pouco e contam muito. Eu gosto.", { raca: "humano" }],
    ["Caçador, a pele inteira vale o dobro. Flecha no olho, não na barriga.", { classe: "cacador" }],
    ["A noiva usou o colar no casamento. O noivo desmaiou. Dizem que foi de amor.", { feito: "presas" }],
    ["Um dos carroceiros de pedra já fala. Só reclama. Estou tão feliz.", { feito: "nao-olhe" }],
    ["Pendurei um fio na porta em nome de Astérion. Achei que alguém devia.", { feito: "fio-comprido" }],
    ["Pisou na minha areia! E então, a noite de lá é ou não é maior que a daqui?", { marco: "deserto" }],
    ["Bambuzal, é? Se uma mulher bonita ofereceu troca, confira se a moeda não virou folha.", { marco: "bambuzal" }],
    ["Trouxe sal da costa na barra da calça. Aqui isso é tempero. Vire, vire.", { marco: "costa" }],
    ["Faltam presas? Não se apresse. A noiva se apressa por nós duas.", { fazendo: "presas" }],
  ],
  ingrid: [
    "Aço bom canta. O seu está resmungando.",
    "Traga a arma, traga o ouro, não traga pressa.",
    "Meu mestre era cego. Martelava melhor que eu.",
    "Metal tem memória. Espada de covarde sempre puxa para trás.",
    "Três marteladas para a forma, uma para a sorte. A da sorte é a mais forte.",
    "Quebrei quatro bigornas na vida. A quinta me respeita.",
    "Não faço arma bonita. Faço arma que volta. Se ficar bonita, foi sem querer.",
    ["Antes do sol o fogo é mais azul. Hora boa. Fale baixo, o aço está dormindo.", { hora: "madrugada" }],
    ["Um orc! Sente. Não naquele banco, aquele é para quem não é orc. Ele quebra.", { raca: "orc" }],
    ["Barba bonita, anão. Prenda antes de chegar perto da forja. Já vi acontecer.", { raca: "anao" }],
    ["Mago, não aponte isso para o meu fogo. Ele é ciumento.", { classe: "mago" }],
    ["Guardião gasta escudo como o Tobias gasta farinha. Eu não reclamo.", { classe: "guardiao" }],
    ["Lâmina fina pede mão fina. Mostre a mão. Serve.", { classe: "lamina" }],
    ["Isso que você carrega já foi colher, não foi? Olhe o que tenho no balcão.", { nivelMaximo: 5 }],
    ["Seu nome já chegou à forja vizinha. Lá eles amolam pior. Não vá.", { nivelMinimo: 15 }],
    ["O osso ficou bom na liga. À noite a espada estala. Está se lembrando.", { feito: "ossos" }],
    ["Meu aço voltou para casa. Derreti tudo e fiz uma panela. Ele precisava descansar.", { feito: "aco-roubado" }],
    ["O minério do norte ainda canta. Agora são duas vozes. Não perguntei de quem é a outra.", { feito: "ponte-com-dono" }],
    ["Vulcão. Você esteve na maior forja que existe, e não me trouxe nem uma brasa.", { marco: "vulcao" }],
    ["Os gigantes ainda batem ferro nos picos? Bom ritmo o deles. Um golpe por semana.", { marco: "gigantes" }],
    ["Traga os ossos quando der. O fogo espera. Eu também, mas com menos educação.", { fazendo: "ossos" }],
    ["Com esse ouro eu paro de amolar e começo a inventar.", { ouroMinimo: 600 }],
  ],
  nilo: [
    "Fale baixo. O peixe não liga, mas as luzes ouvem.",
    "O açude é fundo como poço. Já perdi quatro anzóis e um cunhado lá dentro. O cunhado voltou.",
    "De tarde a água fica da cor do céu. Aí não sei para onde jogar a linha.",
    "Pescar é esperar com um pretexto na mão.",
    "Tem um peixe velho aqui que me conhece. Todo dia ele olha a isca, olha para mim, e vai embora.",
    "Barco eu não tenho mais. Tenho o nó de um barco. Está ali, na estaca.",
    "O silêncio também tem corrente. Fique parado que você sente.",
    ["Chegou cedo. Os peixes ainda estão sonhando. Fisgo os que sonham alto.", { hora: "manha" }],
    ["De noite o açude olha para a gente. Não é ruim. É só olhar.", { hora: "noite" }],
    ["Vigília da madrugada. No mar era a pior. Aqui é a melhor.", { hora: "madrugada" }],
    ["Esse cheiro na sua mochila é do pão do Tobias. O peixe virou a cabeça.", { tem: "pao" }],
    ["Bardo, toque uma coisa lenta. As rápidas espantam a tainha.", { classe: "bardo" }],
    ["Caçador entende. É a mesma coisa, só que a minha flecha tem linha.", { classe: "cacador" }],
    ["Elfo ouve longe, dizem. Escute a água e me conte o que ela falou de mim.", { raca: "elfo" }],
    ["Dormi. Escuro inteiro, sem uma luz. Acordei com saudade delas. Só um pouco.", { feito: "luzes" }],
    ["A casa de pé de galinha passou por aqui de novo. Acenei. Ela acenou. Com o quê, não sei.", { feito: "casa-que-anda" }],
    ["O farol ainda acende. Mas agora parece que é por gentileza.", { feito: "farol-sozinho" }],
    ["Areia da costa no seu sapato. Pise ali na tábua. Quero ouvir o barulho.", { marco: "costa" }],
    ["Cheiro de brejo. Lave a bota rio abaixo, por favor. Rio abaixo de mim.", { marco: "pantano" }],
    ["Subiu até a neve? Água dura, é o que aquilo é. Água teimosa.", { marco: "jarl" }],
    ["Ainda vejo as luzes. Elas também estão vendo você. Vá com calma.", { fazendo: "luzes" }],
    ["Você chegou aqui sem saber nadar. Agora até os sapos abrem caminho.", { nivelMinimo: 12 }],
  ],
  anselmo: [
    "O espantalho espanta corvo. Javali acha graça.",
    "Couve não pergunta de que raça você é.",
    "Se ouvir um uivo ao entardecer, entre em casa. Se não tiver casa, corra.",
    "Plantei cenoura e nasceu nabo. Fui reclamar com a terra. Ela não quis conversa.",
    "O segredo da horta é conversar. O segredo da conversa é não esperar resposta.",
    "Tenho uma abóbora do tamanho de um barril. Dei o nome de Prefeita. Ela manda mais que eu.",
    "Chuva boa cai de lado. Chuva ruim cai em cima de mim.",
    ["Bom dia! A couve também disse. Você não ouviu porque ela fala baixo.", { hora: "manha" }],
    ["Já é de noite e você andando por aí. Eu só vim ver se a Prefeita está coberta.", { hora: "noite" }],
    ["Acordado agora? Lagarta também. Pense nisso.", { hora: "madrugada" }],
    ["Primo! Não somos primos? Todo goblin é primo até provar que não. Deve cinco moedas a alguém?", { raca: "goblin" }],
    ["Dracônico, vire o rosto para lá, isso, para as ervas daninhas. Agora respire fundo.", { raca: "draconico" }],
    ["Mago, você faz chover? Pouquinho. Só naquele canteiro. Sem raio, por favor!", { classe: "mago" }],
    ["Guardião! Fique parado ali no meio da horta. Isso. Os corvos já foram embora.", { classe: "guardiao" }],
    ["Tem maçã da Lívia aí? Não me dê a semente. Da última vez nasceu uma discussão.", { tem: "maca" }],
    ["A pedra ainda uiva, mas agora eu sei que é pedra. Uivo de pedra eu aguento.", { feito: "uivos" }],
    ["O moinho roda que é uma beleza. Range em fá. O bardo é que me disse.", { feito: "moinho-parado" }],
    ["Sem rei, os ratos fizeram eleição. Ganhou o mais gordo. Democracia é isso.", { feito: "coroa-de-queijo" }],
    ["Avalon! E a terra de lá, é boa? Trouxe um punhado? Não? Ninguém pensa na terra.", { marco: "avalon" }],
    ["Selva, é? E lá as plantas é que comem a gente. A minha couve soube e ficou cheia de ideia.", { marco: "selva" }],
    ["E os ratos? Contou quantos? Eu contei daqui. Parei no doze porque acabou o dedo.", { fazendo: "moinho-parado" }],
    ["Com o seu ouro eu comprava um boi. Não, uma vaca. Não, um muro! Um muro bem alto.", { ouroMinimo: 300 }],
  ],
  veska: [
    "Dizem que vendemos a alma aos dragões. Foi um empréstimo.",
    "O sol se põe devagar aqui. Já reparou? Alguém está segurando.",
    "Seu fogo é pequeno. Fogo pequeno é o que se espalha.",
    "Leio cinza, não leio mão. Mão mente. Cinza já não tem por quê.",
    "Toda porta trancada quer duas coisas: ser aberta e ser lembrada.",
    "Meu dragão dorme. Quando ele sonha, eu acordo com cheiro de fumaça.",
    "Pergunte menos sobre o fim do mundo. Ele fica se achando importante.",
    ["A noite aqui é só o sol de olhos fechados.", { hora: "noite" }],
    ["Três da manhã é a hora em que as correntes esfriam. Ouça. Não ouviu? Ótimo.", { hora: "madrugada" }],
    ["De manhã não prevejo nada. Tenho meus limites.", { hora: "manha" }],
    ["Sangue de dragão. O seu fala mais alto que o meu. Não deixe que ele fale por você.", { raca: "draconico" }],
    ["Humano. Vida curta, passo rápido. Os dragões sempre apostam em vocês, sabia?", { raca: "humano" }],
    ["Sacerdote, a sua luz e a minha chama tiveram a mesma mãe. Elas não se falam desde então.", { classe: "sacerdote" }],
    ["Você apaga incêndio com incêndio, mago. Um dia eu mostro como se apaga com silêncio.", { classe: "mago" }],
    ["Trouxe uma brasa fria. Não a venda hoje. Hoje ela está ouvindo.", { tem: "brasa" }],
    ["O elo que cedeu parou de ranger. Outro começou. São muitos elos. Temos tempo. Pouco.", { feito: "pacto" }],
    ["Ninguém mais cava no cemitério. As velas apagam sozinhas agora, quando estão prontas.", { feito: "ultima-cova" }],
    ["Mil portais. Conto toda noite antes de dormir. É melhor que carneiro.", { feito: "mil-e-um" }],
    ["O rei dos oni ainda ri nos meus sonhos. Mas ri baixinho, com medo de você acordar.", { feito: "ultimo-gole" }],
    ["Você pisou no cemitério e não apagou nenhuma vela. Reparei. Eles também.", { marco: "cemiterio" }],
    ["Areia nas suas dobras. No deserto há um rei perguntando o próprio nome. Não responda por ele.", { marco: "deserto" }],
    ["O fogo do vulcão reconheceu você. Fogo não esquece. Isso pode ser bom.", { marco: "vulcao" }],
    ["Você ainda não foi olhar os túmulos. Não é medo. Medo tem outro cheiro.", { fazendo: "pacto" }],
  ],
};

const montar = (quem: NomeDeMorador): readonly FalaDoMorador[] =>
  LINHAS[quem].map((linha, i) => {
    const [texto, pede] = typeof linha === "string" ? [linha, {}] : linha;
    return { id: `${quem}-${i}`, texto, pede, peso: (Object.keys(pede) as (keyof Pede)[]).reduce((t, k) => t + PESO[k], 0) };
  });
export const FALAS = Object.fromEntries(NOMES_DE_MORADOR.map((m) => [m, montar(m)])) as Readonly<Record<NomeDeMorador, readonly FalaDoMorador[]>>;

/** Esta fala cabe para quem está ouvindo agora? */
export function cabeDizer({ pede: p }: Pick<FalaDoMorador, "pede">, { nivel, classe, raca, bolsa, hora }: Ouvinte): boolean {
  return (
    (p.feito === undefined || bolsa.feitos.includes(p.feito)) &&
    (p.fazendo === undefined || bolsa.ativos[p.fazendo] !== undefined) &&
    (p.marco === undefined || bolsa.marcos.includes(p.marco)) &&
    (p.classe === undefined || p.classe === classe) &&
    (p.raca === undefined || p.raca === raca) &&
    (p.tem === undefined || (bolsa.itens[p.tem] ?? 0) > 0) &&
    (p.hora === undefined || p.hora === hora) &&
    bolsa.ouro >= (p.ouroMinimo ?? 0) && bolsa.ouro <= (p.ouroMaximo ?? Infinity) &&
    nivel >= (p.nivelMinimo ?? 0) && nivel <= (p.nivelMaximo ?? Infinity)
  );
}

/** A próxima fala deste morador. `ouvidas` traz os ids já ditos, do mais antigo ao mais novo. */
export function escolherFala(quem: NomeDeMorador, ouvinte: Ouvinte, ouvidas: readonly string[], acaso: () => number = Math.random): FalaDoMorador {
  const cabem = FALAS[quem].filter((f) => cabeDizer(f, ouvinte));
  const ineditas = cabem.filter((f) => !ouvidas.includes(f.id));
  if (ineditas.length > 0) {
    const maior = Math.max(...ineditas.map((f) => f.peso));
    const melhores = ineditas.filter((f) => f.peso === maior);
    const escolhida = melhores[Math.floor(acaso() * melhores.length)];
    if (escolhida) return escolhida;
  }
  // Já ouviu tudo o que cabe: volta uma das que ouviu há mais tempo.
  const antigas = [...cabem].sort((a, b) => ouvidas.lastIndexOf(a.id) - ouvidas.lastIndexOf(b.id));
  const metade = antigas.slice(0, Math.max(1, Math.floor(antigas.length / 2)));
  return metade[Math.floor(acaso() * metade.length)] ?? (FALAS[quem][0] as FalaDoMorador);
}

export const horaDe = (relogio: number): Hora => (relogio < 5 ? "madrugada" : relogio < 12 ? "manha" : relogio < 18 ? "tarde" : "noite");

// ------------------------------------------------------------------ no balcão

export type MomentoDoBalcao = "abre" | "comprou" | "vendeu" | "semOuro" | "nada";
/** O que quem vende comenta enquanto se negocia. */
const BALCAO: Partial<Record<NomeDeMorador, Readonly<Partial<Record<MomentoDoBalcao, readonly string[]>>>>> = {
  tobias: {
    abre: ["Saiu agora. Cuidado, queima.", "Escolha com o nariz.", "Este aqui está com cara de herói."],
    comprou: ["Coma quente. Frio também serve, mas me ofende.", "Bom gosto você tem.", "Leve outro, que este já está com saudade."],
    semOuro: ["Fiado só para quem já morreu e voltou.", "Moeda primeiro, casca depois."],
  },
  livia: {
    abre: ["Colhidas hoje, na sombra certa.", "Sem apertar, por favor.", "Leve as que caíram sozinhas. São as mais doces."],
    comprou: ["Guarde para quando doer.", "Boa escolha. Ela também achou.", "Devolva as sementes à terra, sim?"],
    semOuro: ["Traga uma boa história da estrada e a gente conversa. Mas traga moeda também."],
  },
  amina: {
    abre: ["Abra a mochila e feche a boca. Eu faço a conta.", "Tudo tem preço. Até o silêncio, mas esse eu dou.", "Mostre o melhor primeiro. Eu vou fingir que não gostei."],
    comprou: ["Amarre bem. Um fio frouxo só leva até a metade.", "Negócio fechado é negócio esquecido."],
    vendeu: ["Isso já tem dono, só que ele ainda não sabe.", "Pago o justo e fico com a história.", "Trouxe sujo, eu vendo limpo. É essa a diferença."],
    semOuro: ["Moeda não brota. Presa de javali, quase."],
    nada: ["Nada aí me interessa hoje. Mate um javali e volte.", "Mochila honesta, a sua. Que pena."],
  },
  ingrid: {
    abre: ["Pegue pelo cabo. Parece óbvio. Não é.", "Olhe à vontade. Pergunte pouco.", "Tudo aqui já apanhou mais que você."],
    comprou: ["Não devolva quebrada. Não devolva.", "Agora ela é sua. Dê um nome, ajuda."],
    vendeu: ["Vai para o fogo e volta outra coisa. Como todos nós.", "Aço cansado. Eu cuido dele."],
    semOuro: ["Aço eu fio. Fiado, não."],
    nada: ["Mochila vazia. Então as mãos estão livres. Vá usá-las."],
  },
};
/** Um comentário de balcão, diferente do último que se ouviu, ou null se este morador não comenta isso. */
export function comentarNoBalcao(quem: NomeDeMorador, momento: MomentoDoBalcao, ultimo: string | null, acaso: () => number = Math.random): string | null {
  const todos = BALCAO[quem]?.[momento] ?? [];
  const outros = todos.filter((t) => t !== ultimo);
  const lista = outros.length > 0 ? outros : todos;
  return lista[Math.floor(acaso() * lista.length)] ?? null;
}
