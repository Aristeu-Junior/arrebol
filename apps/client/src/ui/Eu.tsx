import { type CSSProperties, useSyncExternalStore } from "react";
import { type Aparencia, bencao, experienciaPara, type Ficha, FICHAS, FOLEGO_MAXIMO, MARCAS, RACAS } from "@arrebol/shared";
import { COR_DA_BENCAO, COR_DA_CLASSE, COR_DO_ELEMENTO, emTexto } from "../arte/elementos.ts";
import { luta } from "../jogo/luta.ts";
import { Rosto } from "./Rosto.tsx";

/** Bênçãos e marcas de quem joga, com o tempo escorrendo. O tempo conta a partir de quando apareceram. */
function Efeito({ nome, segundos, cor, ruim, descricao }: { nome: string; segundos: number; cor: string; ruim?: boolean; descricao: string }) {
  return (
    <li data-ruim={ruim} title={descricao} style={{ "--cor": cor, "--dura": `${segundos}s` } as CSSProperties}>
      {nome}
    </li>
  );
}

const parte = (quanto: number, de: number) => ({ "--parte": `${(quanto / de) * 100}%` }) as CSSProperties;

/** No alto, à esquerda: quem é a pessoa e como ela está. */
export function Eu({ nome, ficha, aparencia, aoAbrir }: { nome: string | null; ficha: Ficha; aparencia: Aparencia; aoAbrir: () => void }) {
  const { vida, vidaMaxima, escudo, folego, nivel, marcas, bencaos } = useSyncExternalStore(luta.ouvir, luta.ler);
  const falta = experienciaPara(ficha.nivel);
  const classe = FICHAS[ficha.classe].nome;
  return (
    <section className="eu" aria-label="Você" data-fraca={vida <= vidaMaxima * 0.3}>
      <button type="button" className="eu-rosto" onClick={aoAbrir} aria-label="Ver quem você é">
        <Rosto aparencia={aparencia} />
      </button>
      <b className="nivel" aria-label={`Nível ${nivel}`}>
        {nivel}
      </b>
      <div className="eu-dados">
        <p>
          <strong>{nome ?? classe}</strong>
          <span style={{ color: COR_DA_CLASSE[ficha.classe] }}>{nome ? classe : RACAS[ficha.raca].nome}</span>
        </p>
        <div className="barra barra-vida" role="meter" aria-label="Vida" aria-valuenow={vida} aria-valuemin={0} aria-valuemax={vidaMaxima} style={parte(vida, vidaMaxima)}>
          {escudo > 0 && <i className="escudo" style={{ width: `${Math.min(100, (escudo / vidaMaxima) * 100)}%` }} />}
          <span>
            <b data-testid="vida">{vida}</b>
            {escudo > 0 && ` +${escudo}`} / {vidaMaxima}
          </span>
        </div>
        <div className="barra barra-folego" role="meter" aria-label="Fôlego" aria-valuenow={folego} aria-valuemin={0} aria-valuemax={FOLEGO_MAXIMO} style={parte(folego, FOLEGO_MAXIMO)} />
        <div className="barra barra-experiencia" role="meter" aria-label="Experiência" aria-valuenow={ficha.experiencia} aria-valuemin={0} aria-valuemax={falta} title={`${ficha.experiencia} de ${falta} de experiência`} style={parte(ficha.experiencia, falta)} />
      </div>
      {marcas.length + bencaos.length > 0 && (
        <ul className="efeitos" aria-label="Efeitos em você">
          {bencaos.map((qual) => {
            const { nome: titulo, descricao, segundos } = bencao(qual);
            return <Efeito key={qual} nome={titulo} descricao={descricao} segundos={qual === "furia" ? 0 : segundos} cor={emTexto(COR_DA_BENCAO[qual])} />;
          })}
          {marcas.map((elemento) => {
            const marca = MARCAS[elemento];
            return marca && <Efeito key={elemento} ruim nome={marca.nome} descricao={marca.nome} segundos={marca.segundos} cor={emTexto(COR_DO_ELEMENTO[elemento])} />;
          })}
        </ul>
      )}
    </section>
  );
}
