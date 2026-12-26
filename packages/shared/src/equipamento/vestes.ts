/**
 * O que se veste. Cada linha: nome | nível | quem deixa cair | dom | feitio | desenho | o que se conta.
 * O desenho é a peça do acervo, a cor do metal e a cor do tecido. Amuletos e anéis não aparecem no
 * corpo: o desenho deles é só o ícone.
 */
export const LUGARES = {
  arma: { nome: "Arma", vazio: "Mãos vazias" },
  elmo: { nome: "Cabeça", vazio: "Cabeça livre" },
  ombros: { nome: "Ombros", vazio: "Ombros livres" },
  armadura: { nome: "Corpo", vazio: "Roupa do dia a dia" },
  botas: { nome: "Pés", vazio: "Botas comuns" },
  capa: { nome: "Costas", vazio: "Costas livres" },
  amuleto: { nome: "Amuleto", vazio: "Pescoço livre" },
  anel: { nome: "Anel", vazio: "Dedos livres" },
} as const;
export type Lugar = keyof typeof LUGARES;
export const NOMES_DE_LUGAR = Object.keys(LUGARES) as Lugar[];
/** Os que aparecem no corpo. */
export const LUGARES_VISIVEIS = ["arma", "elmo", "ombros", "armadura", "botas", "capa"] as const satisfies readonly Lugar[];

export const FEITIOS = {
  metal: { nome: "Metal" },
  couro: { nome: "Couro" },
  tecido: { nome: "Tecido" },
} as const;
export type Feitio = keyof typeof FEITIOS;

export const GUARDA_ROUPA: Readonly<Record<Exclude<Lugar, "arma">, string>> = {
  elmo: `
Gorro de couro|1|vila,javali||couro|gorro steel leather
Lenço de feirante|2|rato,vila||tecido|lenco steel red
Saco com dois furos|5|espantalho,rei-rato||tecido|saco steel tan|Coça. Mas ninguém reconhece você.
Chapéu de ferro|4|goblin,orc||metal|chapeu-de-ferro iron leather
Elmo do salteador|6|orc,goblin||metal|barbaro iron leather
Coifa de malha|7|esqueleto,draugr||metal|coifa iron slate
Elmo coríntio|9|hoplita||metal|barbuta bronze maroon
Elmo de centurião|11|hoplita,minotauro|coragem|metal|centuriao gold red
Elmo do gladiador|12|minotauro,medusa|espinhos|metal|maximo brass red
Cartola torta do coveiro|9|coveiro|peste|tecido|bicorne gold black
Elmo da gárgula|12|gargula|muralha|metal|focinho ceramic slate
Máscara do baile|13|criado,vampiro|emboscada|tecido|mascara gold white
Elmo de olhos do norte|13|draugr||metal|spangen iron leather
Elmo do jarl|15|jarl|gigante|metal|elmo-de-chifres gold leather
Chapéu da bruxa do pântano|11|bruxa|sabio|tecido|chapeu-da-lua gold forest
Faixa do sétimo filho|14|kitsune,tengu|vento|tecido|faixa steel red
Tricórnio do capitão|18|holandes,pirata|sede|couro|tricornio gold navy
Bandana de corsário|16|pirata,caranguejo||tecido|bandana steel maroon
Turbante das areias|18|mumia,escaravelho||tecido|turbante gold white
Diadema do faraó|20|farao|sol|tecido|turbante-real gold blue
Elmo do autômato|20|automato||metal|fechado bronze maroon
Elmo de jade|22|jaguar,camazotz|falcao|metal|crista copper green
Elmo de geada|23|yeti,valquiria|geada|metal|pontudo silver sky
Elmo da valquíria|25|valquiria|vento|metal|elmo-alado silver white
Coroa de chifres|22|driade,cavaleiro-verde|bencao|tecido|chifres gold forest
Elmo de brasa|27|salamandra,diabrete|brasa|metal|pao-de-acucar copper red
*Elmo de Hades|24|medusa,farao|emboscada|metal|fechado iron black|Quem o veste some da vista. Não da cama dos outros.
*Tarnkappe|26|gigante,jarl|vento|tecido|capuz steel purple|Uma touca que um anão jurou que não estava com ele.
*Elmo do terror|29|fafnir|furia|metal|dragao gold black|O dragão dormia com ele. Sonhava alto.
*Gorro da noite mais longa|12|draugr,yeti|bencao|tecido|natal steel red|Só aparece quando o ano está acabando.`,
  ombros: `
Ombreira de couro|3|goblin,javali||couro|dragonas steel leather
Mantelete de viagem|2|vila,rato||tecido|manto steel brown
Ombreiras de ferro|6|orc,esqueleto||metal|placas iron charcoal
Ombreiras da legião|10|hoplita||metal|legiao bronze maroon
Manto do vigia|11|criado,alma||tecido|manto steel purple
Espaldeiras de pedra|13|gargula,troll|muralha|metal|bauldron ceramic slate
Dragonas do almirante|17|holandes|coragem|tecido|dragonas gold yellow
Peles do urso|14|jarl,lobo|gigante|couro|manto steel walnut
Ombreiras do sol|19|farao,anubita|sol|metal|legiao gold blue
Asas de pedra-jade|22|camazotz,serpente|vento|metal|bauldron copper teal
Ombreiras de gelo|24|gigante,yeti|geada|metal|placas silver sky
Ombreiras do autômato|20|automato|muralha|metal|bauldron bronze navy
Manto de folhas|21|driade|espinhos|tecido|manto steel forest
Espaldeiras de escama|28|fafnir,salamandra|brasa|metal|bauldron gold red
*Pele do leão de Nemeia|15|minotauro,medusa|muralha|couro|manto gold yellow|Nenhuma lâmina a corta. Foi tirada com as mãos.`,
  armadura: `
Gibão de couro|1|vila,javali||couro|couro+calca steel brown
Túnica remendada|2|rato,espantalho||tecido|camisa+calca steel tan
Colete do salteador|4|goblin||couro|couro+calca steel forest
Cota enferrujada|6|orc,esqueleto||metal|malha+calca iron slate
Mortalha|8|zumbi,coveiro||tecido|camisa+saia steel gray
Couraça de hoplita|10|hoplita||metal|legiao+saiote bronze red
Libré de Vesper|12|criado,vampiro|sede|tecido|fraque+calca gold maroon
Armadura de placas|13|gargula,draugr||metal|placas+grevas steel slate
Cota do jarl|15|jarl,draugr|gigante|metal|malha+calca gold navy
Manto do pântano|11|bruxa,limo|peste|tecido|camisa+saia steel forest
Quimono da raposa|15|kitsune|vento|tecido|quimono+calca gold red
Dō do oni|17|oni,shuten|furia|metal|placas+saia copper maroon
Casaca do náufrago|17|pirata,holandes||couro|fraque+calca gold navy
Faixas da múmia|18|mumia|espinhos|tecido|camisa+calca steel white
Peitoral do sol|20|farao,anubita|sol|metal|legiao+saiote gold blue
Couraça do autômato|21|automato,urania|muralha|metal|placas+saiote bronze navy
Traje do jaguar|21|jaguar|falcao|couro|couro+calca gold orange
Couraça de penas|22|serpente,camazotz|vento|couro|legiao+saiote copper teal
Vestes das fadas|21|driade|bencao|tecido|quimono+saia gold green
Placas de gelo|24|yeti,gigante|geada|metal|placas+grevas silver sky
Armadura da valquíria|25|valquiria|coragem|metal|placas+saia gold white
Couraça de cinza|27|salamandra,diabrete|brasa|metal|placas+grevas iron black
*Armadura de Aquiles|23|hoplita,medusa,minotauro|muralha|metal|placas+saiote gold red|Perfeita, a não ser por um detalhe no calcanhar.
*Veste de penas de Freya|26|valquiria,gigante|vento|tecido|quimono+saia silver white|Quem a usa quase não toca o chão.
*Escamas de Fafnir|29|fafnir|brasa|metal|placas+grevas gold maroon|Ainda estão quentes.`,
  botas: `
Sandálias de peregrino|1|vila,rato||couro|sandalias steel leather
Botas de estrada|3|goblin,javali||couro|botas steel leather
Botas do coveiro|8|coveiro,zumbi||couro|botas steel black
Grevas de bronze|9|hoplita||metal|placas bronze leather
Sapatos de salão|12|criado,vampiro|emboscada|tecido|sapatos steel black
Botas de pele|14|lobo,draugr||couro|botas-de-pele steel walnut
Tabi silenciosos|15|kitsune,tengu|vento|tecido|tabi steel white
Botas de convés|17|pirata,caranguejo||couro|botas steel navy
Sandálias do deserto|18|mumia,escaravelho||couro|sandalias gold yellow
Grevas de jade|22|jaguar,serpente|falcao|metal|placas copper leather
Botas de neve|23|yeti|geada|couro|botas-de-pele steel white
Grevas de magma|27|salamandra,diabrete|brasa|metal|placas iron leather
*Sandálias de Hermes|18|medusa,hoplita|andarilho|couro|sandalias gold yellow|Pequenas asas batem quando você corre.
*Botas de sete léguas|24|gigante,cavaleiro-verde|andarilho|couro|botas steel maroon|Um passo de cada vez, por favor.`,
  capa: `
Capa de viagem|1|vila||tecido|lisa steel brown
Capa rasgada|4|goblin,zumbi||tecido|rasgada steel charcoal
Capa do espantalho|6|espantalho||tecido|rasgada steel tan
Capa de caçador|5|orc,lobo||couro|lisa steel forest
Clâmide espartana|10|hoplita|coragem|tecido|lisa steel red
Mortalha da alma|10|alma,coveiro|sede|tecido|rasgada steel lavender
Capa de Vesper|13|vampiro,criado|sangria|tecido|debruada gold black
Asas de morcego|14|morcego,vampiro|vento|couro|asas-de-morcego steel charcoal
Capa do inverno longo|14|jarl,draugr|geada|tecido|debruada silver navy
Capa do tengu|16|tengu|vento|tecido|rasgada steel maroon
Bandeira negra|18|holandes,pirata|emboscada|tecido|rasgada steel black
Manto do rio|19|farao,anubita|sol|tecido|debruada gold blue
Manto do céu noturno|22|urania,estrela|sabio|tecido|debruada silver navy|Se olhar de perto, uma delas pisca.
Capa da floresta velha|21|driade,cavaleiro-verde|bencao|tecido|debruada gold green
Penas de Quetzal|22|serpente,camazotz|falcao|couro|asas-de-dragao steel teal
Capa da aurora boreal|25|valquiria,yeti|aurora|tecido|debruada silver teal
Asas de cinza|27|diabrete|brasa|couro|asas-de-dragao steel red
*Velo de ouro|20|minotauro,medusa|bencao|tecido|debruada gold yellow|Um navio inteiro foi buscá-lo.
*Asas de Ícaro|19|escaravelho,hoplita|andarilho|couro|asas-de-morcego gold yellow|Cuidado com a altura. E com o sol. E com o pai.
*Capa de Drácula|18|vampiro|sede|tecido|debruada gold maroon|O forro nunca seca.
*Asas de Fafnir|29|fafnir|furia|couro|asas-de-dragao gold black|O dragão não vai precisar mais delas.`,
  amuleto: `
Pata de coelho|1|vila,javali||couro|pata branco couro
Dente de rato|4|rato,rei-rato||couro|dente osso couro
Trevo prensado|6|espantalho,goblin||tecido|trevo jade cobre
Vela que não apaga|9|coveiro,alma|bencao|tecido|vela branco sol
Olho grego|10|hoplita,medusa|espinhos|metal|olho azul branco
Camafeu de Vesper|13|vampiro,criado|sede|metal|gota sangue ouro
Garra de lobo|13|lobo|furia|couro|dente prata couro
Runa Algiz|15|jarl,draugr|muralha|metal|runa gelo ferro
Frasco de luar|12|bruxa,limo|sabio|tecido|frasco lunar prata
Netsuke de raposa|15|kitsune|vento|tecido|raposa rosa vinho
Bússola sem norte|17|holandes,pirata|vento|metal|bussola mar ouro
Escaravelho de lápis|19|escaravelho,farao|sol|metal|escaravelho azul ouro
Coração de obsidiana|22|camazotz,jaguar|sangria|metal|coracao noite sangue
Estrela no fio|20|estrela,urania|aurora|metal|lua prata lunar
Semente do mundo|21|driade|bencao|tecido|semente jade madeira
Lágrima de gelo|24|yeti,gigante|geada|metal|gota gelo prata
Brasa presa|27|salamandra,diabrete|brasa|metal|frasco brasa ferro
*Brísingamen|26|valquiria|coragem|metal|colar ouro brasa|Custou quatro noites e valeu cada uma.
*Magatama de Susanoo|20|shuten|trovao|metal|magatama jade branco|Zumbe baixinho antes da chuva.
*Olho de Hórus|22|farao|falcao|metal|olho ouro azul|Vê também o que você preferia não ver.`,
  anel: `
Aro de cobre|1|vila,rato||metal|liso cobre cobre
Anel de osso|5|esqueleto,zumbi||metal|liso osso osso
Anel do mercador|6|goblin,orc|coletor|metal|pedra ouro jade
Anel de noivado antigo|10|alma,coveiro|bencao|metal|pedra prata branco
Sinete de Micenas|11|hoplita,minotauro||metal|sinete bronze ouro
Sinete de Vesper|14|vampiro|sangria|metal|sinete ouro sangue
Aro de ferro frio|14|draugr,troll||metal|liso ferro gelo
Anel de sapo|11|limo,bruxa|peste|metal|pedra jade veneno
Anel de nó de marinheiro|16|pirata,caranguejo|vento|couro|trancado areia mar
Anel do escriba|18|mumia,anubita|sabio|metal|sinete ouro azul
Anel de presa de jaguar|21|jaguar|carrasco|metal|espinho osso sangue
Anel de flor viva|21|driade|bencao|tecido|flor jade rosa
Aro do trovão|24|valquiria,gigante|trovao|metal|pedra azul raio
Anel de lava|27|salamandra,diabrete|brasa|metal|pedra ferro brasa
*Draupnir|25|gigante,jarl|coletor|metal|trancado ouro sol|A cada nove noites, pinga outro igual.
*Andvaranaut|28|fafnir|gume|metal|serpente ouro sangue|Traz ouro a quem o usa, e uma lista de donos mortos.
*Anel de Giges|23|farao,medusa|emboscada|metal|pedra ouro noite|Vire a pedra para dentro e seja quem você é.`,
};
