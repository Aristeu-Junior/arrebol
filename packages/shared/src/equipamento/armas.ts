/**
 * O arsenal. Cada linha é uma arma: nome | nível | quem deixa cair | dom | desenho | o que se conta dela.
 * Um asterisco antes do nome marca as armas únicas, que só existem lendárias ou míticas.
 * O desenho é lido por `arte/forja.ts`: lâmina ou cabeça, comprimento, largura, guarda, três cores e um efeito.
 */
export const TIPOS_DE_ARMA = {
  reta: { nome: "Espada", espada: true, pose: "lamina" },
  curva: { nome: "Sabre", espada: true, pose: "lamina" },
  katana: { nome: "Katana", espada: true, pose: "lamina" },
  adaga: { nome: "Adaga", espada: true, pose: "lamina" },
  fina: { nome: "Rapieira", espada: true, pose: "lamina" },
  machado: { nome: "Machado", pose: "lamina" },
  foice: { nome: "Foice", pose: "lamina" },
  lanca: { nome: "Lança", pose: "haste" },
  arco: { nome: "Arco", pose: "arco" },
  besta: { nome: "Besta", pose: "haste" },
  cajado: { nome: "Cajado", pose: "haste" },
  maca: { nome: "Maça", pose: "lamina" },
  martelo: { nome: "Martelo", pose: "lamina" },
  baculo: { nome: "Báculo", pose: "haste" },
  instrumento: { nome: "Instrumento", pose: "colo" },
} as const satisfies Record<string, { nome: string; espada?: true; pose: "lamina" | "haste" | "arco" | "colo" }>;
export type TipoDeArma = keyof typeof TIPOS_DE_ARMA;

export const ARSENAL: Readonly<Record<TipoDeArma, string>> = {
  reta: `
Espada de recruta|1|vila||reta 21 5 cruz aco cobre couro
Gládio de treino|2|javali||folha 17 6 bloco bronze madeira couro
Espada do salteador|4|goblin,orc||dentada 21 6 cruz ferro osso couro
Lâmina enferrujada|5|esqueleto,zumbi||quebrada 19 6 cruz ferrugem ferro couro
Xifos de Micenas|8|hoplita||folha 19 7 bloco bronze ouro vinho
Espada do coveiro|9|coveiro,zumbi|peste|larga 21 8 cruz noite osso preto|Abriu mais covas do que feridas.
Espada longa de Vesper|11|criado,gargula|sede|reta 25 5 asas prata sangue vinho gema:sangue
Ulfberht|13|draugr,jarl|gume|reta 23 7 bloco aco ouro couro runas:gelo|O nome gravado vale mais que o ferro.
Montante do jarl|15|jarl|gigante|larga 27 9 chifres aco cobre couro runas:gelo
Espada do capitão afogado|17|pirata,holandes|geada|dentada 24 7 cesto mar ouro azul gotas:mar
Lâmina do faraó|19|farao,anubita|sol|gancho 24 6 disco ouro azul azul gema:azul
Lâmina de meteoro|21|estrela,urania|aurora|chama 25 8 lua noite lunar noite estrelas:lunar|Ainda está morna.
Macuahuitl|21|jaguar,camazotz|sangria|obsidiana 23 9 nada madeira noite madeira|Madeira com dentes de vidro de vulcão.
Zweihänder glacial|24|gigante,valquiria|geada|chama 29 7 cruz gelo prata azul gelo:gelo
*Excalibur|22|cavaleiro-verde|aurora|reta 27 6 asas branco ouro azul brilho:sol|Voltou para o lago uma vez. Não promete voltar de novo.
*Gram, a que matou o dragão|28|fafnir|brasa|chama 28 8 dragao brasa ouro preto chama:brasa|Partida e forjada outra vez pelo filho.
*Kusanagi, a corta-relva|18|shuten|vento|folha 27 5 folhas jade ouro verde vento:jade|Saiu da cauda de uma serpente de oito cabeças.
*Dyrnwyn|30|fafnir,gigante|sol|energia 27 6 disco sol ouro branco chama:sol|Pega fogo na mão de quem merece.`,
  curva: `
Cimitarra de feira|1|vila||curva 21 6 cruz aco ouro couro
Facão de mato|2|javali,rato||cutelo 18 6 nada ferro madeira madeira
Sabre do contrabandista|6|goblin,pirata||curva 22 5 cesto aco cobre vinho
Alfanje do moinho|7|espantalho||cutelo 21 7 disco ferro palha couro
Khopesh de bronze|16|mumia,anubita||gancho 21 6 bloco bronze ouro azul
Presa de serpente|10|limo,bruxa|peste|curva 22 5 serpente jade ouro verde gotas:veneno
Sabre do capitão|18|holandes,pirata|sede|curva 25 6 cesto prata ouro sangue gema:sangue
Lua minguante|20|driade,estrela|emboscada|curva 24 7 lua lunar prata noite estrelas:lunar
Shamshir das areias|19|escaravelho,farao|vento|curva 25 4 cruz sol ouro areia
*Harpe de Perseu|14|medusa|carrasco|gancho 23 6 asas prata ouro branco brilho:sol|Só cortou um pescoço. Bastou.`,
  katana: `
Bokken|5|goblin||katana 22 3 nada madeira madeira couro
Uchigatana|9|criado||katana 23 3 disco aco ferro noite
Katana do pinheiro|14|kitsune,tengu||katana 24 3 disco prata jade verde
Lâmina da raposa|16|kitsune|brasa|katana 24 4 disco rosa ouro branco chama:rosa
Nodachi do oni|18|oni,shuten|furia|katana 29 5 disco sangue ferro preto
Katana da nevasca|23|yeti|geada|katana 25 3 disco gelo prata branco gelo:gelo
*Muramasa|18|shuten|sangria|katana 25 4 disco noite sangue sangue gotas:sangue|Dizem que não volta para a bainha com sede.
*Masamune|26|valquiria,gigante|aurora|katana 26 3 lua branco ouro azul brilho:lunar|A folha que toca o fio se parte. A que passa ao lado, não.`,
  adaga: `
Faca de cozinha|1|vila,rato||dente 12 5 nada aco madeira madeira
Punhal do rato rei|7|rei-rato|emboscada|dente 14 5 espinhos ferro osso couro
Adaga de sacrifício|12|criado,vampiro|sangria|onda 15 5 chifres noite sangue vinho gema:sangue
Espinho de rosa|20|driade|peste|fina 16 3 folhas jade rosa verde
Tecpatl|21|serpente,camazotz|carrasco|obsidiana 15 7 nada noite ouro jade
Kris do vulcão|26|diabrete,salamandra|brasa|onda 17 5 cruz brasa ferro preto chama:brasa
*Carnwennan|24|cavaleiro-verde|emboscada|energia 15 5 lua sombra prata noite brilho:sombra|Esconde na própria sombra quem a segura.`,
  fina: `
Rapieira de salão|1|vila||fina 22 3 cesto aco ouro vinho
Florete do duelista|6|goblin,orc||fina 23 3 disco aco cobre azul
Agulha da viúva|11|criado,alma|peste|fina 23 3 lua noite prata preto
Estoque dos mares|16|pirata|vento|fina 24 3 cesto mar ouro azul
Ferrão dourado|19|escaravelho|gume|fina 23 4 asas ouro azul preto gema:azul
Rapieira de gelo|22|valquiria,yeti|geada|cristal 24 4 cesto gelo prata azul gelo:gelo
*Colada|21|farao,holandes|coragem|fina 26 4 cesto branco ouro vinho brilho:sol|O medo dos outros faz metade do trabalho.
*Durendal|27|fafnir|aurora|reta 26 4 asas sol ouro branco brilho:sol|Nenhuma pedra a quebrou, e tentaram.`,
  machado: `
Machadinha de lenha|1|vila,javali||simples 11 cobre ferro madeira
Machado do saqueador|6|orc||barba 13 osso ferro madeira
Labrys|12|hoplita,minotauro|gigante|duplo 14 ouro bronze vinho
Machado de batalha nórdico|14|draugr,troll|furia|barba 14 cobre aco couro runas:gelo
Machado do carrasco|11|gargula,vampiro|carrasco|lua 14 sangue noite preto gotas:sangue
Machado de Xangô|22|jaguar,camazotz|trovao|duplo 13 sol cobre sangue raio:raio
*Leviatã de gelo|25|gigante|geada|barba 16 prata gelo azul gelo:gelo|Caiu do bolso de um gigante. É a machadinha dele.
*Pashupa|28|fafnir|brasa|lua 16 ouro brasa preto chama:brasa|Forjado numa montanha que ainda não esfriou.`,
  foice: `
Foice de colheita|3|espantalho,vila||foice 15 ferro madeira madeira
Segadeira do espantalho|7|espantalho,rei-rato|vento|foice 17 palha ferro madeira
Foice da alma penada|12|alma,coveiro|sede|foice 18 osso lunar noite brilho:lunar
Kusarigama|16|tengu,oni|emboscada|foice 13 prata ferro noite
Garra de Camazotz|22|camazotz|sangria|foice 18 sangue noite osso gotas:sangue
*Foice de Cronos|29|gigante,fafnir|carrasco|foice 21 ouro sombra noite estrelas:sombra|O tempo passa mais depressa para quem está na frente dela.`,
  lanca: `
Lança de caça|2|javali,vila||folha 10 cobre aco madeira
Sarissa|9|hoplita||agulha 13 ouro bronze madeira
Tridente do gladiador|10|hoplita,medusa|espinhos|tridente 13 ouro bronze vinho
Naginata|15|oni,tengu|vento|naginata 15 ouro prata vinho
Alabarda da guarda|13|gargula,criado|muralha|alabarda 14 sangue aco preto
Arpão do náufrago|17|pirata,caranguejo|sangria|arpao 13 mar ferro madeira
*Gungnir|25|valquiria,gigante|trovao|raio 15 ouro branco azul raio:raio|Uma vez lançada, já acertou.
*Gáe Bolg|21|cavaleiro-verde|espinhos|osso 16 sangue osso preto gotas:sangue|Entra como uma. Sai como trinta.`,
  arco: `
Arco de galho|1|vila,javali||longo madeira couro branco
Arco de teixo|3|rato,goblin||longo couro cobre branco
Arco curto do salteador|4|goblin||curto ferrugem ferro branco
Arco recurvo|6|orc,goblin||recurvo madeira osso branco
Arco de costela|7|esqueleto,zumbi||osso osso couro branco
Arco de chifre|8|hoplita||chifres bronze ouro branco
Arco das velas|10|alma,coveiro|sede|recurvo noite lunar lunar brilho:lunar
Arco de asa de morcego|12|morcego,vampiro|sangria|asas noite sangue sangue
Arco longo do norte|13|draugr,lobo|geada|longo azul prata gelo gelo:gelo
Yumi|14|tengu,kitsune||yumi vinho ouro branco
Arco do cipó|15|limo,bruxa|peste|cipo verde jade jade folhas:jade
Arco do trovão|17|tengu,oni|trovao|recurvo azul sol raio raio:raio
Arco de coral|16|pirata,caranguejo||coral rosa branco mar
Arco do Nilo|18|mumia,anubita|sol|composto ouro azul sol gema:azul
Arco da serpente emplumada|21|serpente,camazotz|peste|serpente jade ouro sol folhas:jade
Arco das fadas|22|driade|vento|flor rosa verde lunar estrelas:rosa
Arco de cristal de gelo|23|yeti,valquiria|geada|cristal gelo prata gelo gelo:gelo
Arco de brasa|26|salamandra,diabrete|brasa|chifres brasa ferro brasa chama:brasa
*Gandiva|24|jaguar,farao|trovao|composto sol branco raio brilho:sol|A corda canta antes de cada flecha.
*Arco de Ártemis|20|medusa,cavaleiro-verde,urania|falcao|lua lunar prata lunar estrelas:lunar|Feito para a única caçadora que nunca errou.
*Arco de Ulisses|16|hoplita,medusa|gume|chifres ouro couro branco brilho:sol|Só um homem conseguia armar a corda. Agora são dois.
*Fail-not|28|fafnir,gigante|falcao|asas branco ouro sol brilho:sol|O nome já diz tudo.`,
  besta: `
Estilingue de menino|1|vila,rato||estilingue madeira sangue couro
Besta de caça|3|goblin,vila||besta madeira ferro branco
Besta do vigia|10|criado,gargula|gume|besta preto prata branco
Chu-ko-nu|15|oni,tengu|vento|dupla vinho ouro branco
Besta do convés|18|pirata,holandes|carrasco|besta azul ouro mar
*Funda de Davi|19|farao,mumia|gigante|estilingue sol ouro branco brilho:sol|Uma pedra só. Era do tamanho certo.`,
  cajado: `
Galho torto|1|vila||raiz couro brasa madeira
Cajado de aprendiz|2|fogo-fatuo||orbe ouro azul madeira
Cajado de brasa|4|fogo-fatuo|brasa|chama ferro brasa preto chama:brasa
Vara do espantalho|6|espantalho||abobora palha brasa madeira
Cajado de cinzas|8|coveiro,esqueleto|sombra|cranio osso veneno noite
Bastão da bruxa|11|bruxa,limo|peste|olho jade veneno madeira gotas:veneno
Cajado da lua|12|alma,lobo||lua prata lunar noite estrelas:lunar
Candelabro de Vesper|13|vampiro,criado|sede|candelabro ouro sangue preto chama:sangue
Shakujo|16|tengu,kitsune|sabio|aneis ouro ouro vinho
Cajado de coral|17|caranguejo,holandes||coral mar rosa mar gotas:mar
Cetro de Uás|19|farao,anubita|sol|uas ouro azul ouro gema:azul
Caduceu|14|medusa|sabio|caduceu ouro verde branco brilho:sol
Vara do inverno|23|yeti,gigante|geada|cristal prata gelo azul gelo:gelo
Cajado da tempestade|24|valquiria|trovao|tempestade azul raio noite raio:raio
Olho do vulcão|27|salamandra,diabrete|brasa|olho ferro brasa preto chama:brasa
Astrolábio de Urânia|22|urania,estrela|sabio|orbe ouro lunar noite estrelas:lunar|Mostra onde estão as estrelas que já se apagaram.
*Cajado de Merlin|22|cavaleiro-verde|sabio|raiz ouro lunar noite estrelas:lunar|Nasceu árvore e nunca parou de crescer.
*Ruyi Jingu Bang|25|gigante,shuten|gigante|bastao sangue ouro sangue brilho:sol|Pesa oito toneladas para qualquer outro.`,
  maca: `
Porrete|1|vila,rato||porrete couro madeira madeira
Maça do vigário|3|zumbi,goblin||espinhos cobre ferro madeira
Estrela da manhã|8|esqueleto,orc|sangria|estrela ferro aco madeira
Clava do troll|13|troll|gigante|porrete osso verde madeira
Maça do sol|18|anubita,mumia|sol|sol ouro ouro branco brilho:sol
Kanabo|17|oni,shuten|furia|kanabo ouro ferro preto
*Sharur|26|fafnir,farao|trovao|dragao ouro azul noite raio:raio|Fala com quem a carrega. Reclama, quase sempre.`,
  martelo: `
Martelo de ferreiro|2|vila,orc||bloco cobre ferro madeira
Marreta do coveiro|8|coveiro,gargula||bloco osso noite preto
Martelo rúnico|14|draugr,jarl|trovao|runico cobre aco couro runas:raio
Punho de pedra|12|gargula,troll|muralha|punho ferro pedra couro
Martelo da forja|26|salamandra,diabrete|brasa|bloco brasa ferro preto chama:brasa
Punho do autômato|20|automato|muralha|bloco bronze cobre ferro gema:raio
*Mjölnir|25|gigante,valquiria|trovao|runico ouro prata couro raio:raio|Volta sempre. Nem sempre pelo mesmo caminho.`,
  baculo: `
Báculo de peregrino|1|vila||gancho couro madeira madeira
Báculo do sol|5|fogo-fatuo||sol ouro sol branco
Cruz de ferro|9|coveiro,alma|bencao|cruz ferro prata preto
Ankh da vida|18|farao,mumia|bencao|ankh ouro azul ouro gema:azul
Báculo de lótus|16|kitsune,tengu|bencao|lotus rosa jade branco folhas:rosa
Ramo de visco|21|driade|aurora|raiz verde sol madeira folhas:jade
*Bastão de Asclépio|15|medusa|bencao|serpente branco verde madeira brilho:jade|A cobra não morde. Diagnostica.
*Báculo da aurora|27|valquiria,fafnir|aurora|sol branco sol branco brilho:sol|Acende sozinho um pouco antes de amanhecer.`,
  instrumento: `
Alaúde de taverna|1|vila||alaude madeira ouro couro
Harpa de bolso|3|fogo-fatuo,goblin||harpa ouro ouro madeira
Tambor de guerra|7|orc,espantalho|furia|tambor sangue ouro couro
Lira de Orfeu menor|9|hoplita,medusa||lira ouro branco madeira
Violino do mordomo|12|criado,vampiro|sede|violino vinho preto couro
Shamisen|15|kitsune,oni||violino branco vinho preto
Concha do mar fundo|17|caranguejo,holandes|geada|concha rosa mar branco gotas:mar
Sistro|19|mumia,anubita|sol|sistro ouro azul ouro
Ocarina da selva|21|serpente,jaguar|peste|ocarina jade ouro verde
Alaúde de gelo|23|yeti|geada|alaude gelo prata azul gelo:gelo
*Harpa de Dagda|22|driade,cavaleiro-verde|bencao|harpa ouro jade verde brilho:jade|Toca três músicas: a do riso, a do choro e a do sono.
*Lira de Orfeu|24|medusa,farao|coragem|lira ouro lunar branco brilho:lunar|Já abriu a porta de onde ninguém volta.`,
};
