import { useSyncExternalStore } from "react";
import { bencao, type Ficha, FICHAS, type Habilidade, habilidade, kitDaClasse, NIVEL_DO_ESPACO, numerosDe } from "@arrebol/shared";
import { COR_DO_ELEMENTO, emTexto, NOME_DO_ELEMENTO } from "../arte/elementos.ts";
import { type AcaoDeTecla, teclaDe, teclas } from "../jogo/teclas.ts";
import { Icone } from "./Icone.tsx";

const ACAO: readonly AcaoDeTecla[] = ["golpe", "h1", "h2", "h3", "h4", "h5"];
const numero = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** Os números da habilidade para esta pessoa, com os atributos já contados. */
function resumo(h: Habilidade, ficha: Ficha, comum: boolean): string[] {
  const { dano, cura, recarga, ritmo } = numerosDe(ficha);
  const { efeito, alcance } = h;
  const vezes = alcance.tipo === "projetil" && alcance.quantos ? `${alcance.quantos} × ` : "";
  return [
    h.dano > 0 ? `${vezes}${Math.round(h.dano * dano)} de dano${alcance.tipo === "campo" ? " por segundo" : ""}` : "",
    efeito?.cura ? `cura ${Math.round(efeito.cura * cura)}${alcance.tipo === "campo" ? " por segundo" : ""}` : "",
    efeito?.escudo ? `escudo de ${Math.round(efeito.escudo * cura)}` : "",
    efeito?.bencao ? `${bencao(efeito.bencao).nome}: ${bencao(efeito.bencao).descricao.toLowerCase()} por ${numero(bencao(efeito.bencao).segundos)} s` : "",
    `volta em ${numero(comum ? h.recarga / 60 / ritmo : (h.recarga / 60) * recarga)} s`,
  ].filter(Boolean);
}

export function Habilidades({ ficha, aoFechar }: { ficha: Ficha; aoFechar: () => void }) {
  const atuais = useSyncExternalStore(teclas.ouvir, teclas.ler);
  return (
    <aside className="painel painel-largo" aria-label="Habilidades">
      <header>
        <h2>Habilidades de {FICHAS[ficha.classe].nome}</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <ul className="habilidades">
          {kitDaClasse(ficha.classe).map((nome, i) => {
            const h = habilidade(nome);
            const abre = NIVEL_DO_ESPACO[i] ?? 1;
            const fechada = ficha.nivel < abre;
            return (
              <li key={nome} data-fechada={fechada}>
                <Icone nome={nome} />
                <div>
                  <strong>{h.nome}</strong> <span style={{ color: emTexto(COR_DO_ELEMENTO[h.elemento]) }}>{NOME_DO_ELEMENTO[h.elemento]}</span>
                  <p>{h.descricao}</p>
                  <p className="quieto">{fechada ? `Abre no nível ${abre}` : resumo(h, ficha, i === 0).join(" · ")}</p>
                </div>
                {!fechada && <kbd className="so-com-mouse">{i === 0 ? "Clique" : teclaDe(ACAO[i] ?? "h1", atuais)}</kbd>}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
