import type { Aparencia } from "@arrebol/shared";
import { vestir } from "../jogo/estado.ts";
import { EditorDeAparencia } from "./EditorDeAparencia.tsx";
import { Retrato } from "./Retrato.tsx";

export function Espelho({ aparencia, comRaca, aoFechar }: { aparencia: Aparencia; comRaca: boolean; aoFechar: () => void }) {
  return (
    <aside className="painel" aria-label="Aparência">
      <header>
        <h2>Aparência</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        <Retrato aparencia={aparencia} />
        <EditorDeAparencia aparencia={aparencia} comPecas comRaca={comRaca} aoMudar={vestir} />
      </div>
    </aside>
  );
}
