import { useSyncExternalStore } from "react";
import { type Ajustes as Gostos, ajustar, ajustes, OPCOES_DOS_AJUSTES } from "../jogo/ajustes.ts";

const ROTULOS: { [K in keyof Gostos]: { nome: string; explica: string; opcoes: Record<string, string> } } = {
  distancia: { nome: "Câmera", explica: "De quão longe você vê o mundo. A roda do mouse também muda.", opcoes: { perto: "Perto", normal: "Normal", longe: "Longe" } },
  numeros: { nome: "Números de dano", explica: "Importantes são os críticos, os pontos fracos e o que você sofre.", opcoes: { todos: "Todos", importantes: "Importantes", nenhum: "Nenhum" } },
  particulas: { nome: "Partículas", explica: "Faíscas, fumaça e brilho. Menos partículas deixam o jogo mais leve.", opcoes: { 2: "Todas", 1: "Metade", 0: "Nenhuma" } },
  outros: { nome: "Golpes dos outros", explica: "Os avisos em vermelho no chão aparecem sempre.", opcoes: { apagados: "Apagados", inteiros: "Inteiros", escondidos: "Escondidos" } },
  telaLimpa: { nome: "Limpar a tela na luta", explica: "Apaga menus, conversa e nomes enquanto você luta.", opcoes: { true: "Sim", false: "Não" } },
  tremor: { nome: "Tremor da tela", explica: "Quando você apanha ou acerta forte.", opcoes: { 2: "Inteiro", 1: "Leve", 0: "Nenhum" } },
  pausa: { nome: "Pausa no impacto", explica: "O gesto trava um instante num golpe forte.", opcoes: { true: "Sim", false: "Não" } },
};

/** A câmera e como a luta aparece. Vale na hora. */
export function Ajustes({ aoFechar }: { aoFechar: () => void }) {
  const atuais = useSyncExternalStore(ajustes.ouvir, ajustes.ler);
  return (
    <aside className="painel painel-largo" aria-label="Tela e luta">
      <header>
        <h2>Tela e luta</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo">
        {(Object.keys(ROTULOS) as (keyof Gostos)[]).map((chave) => {
          const { nome, explica, opcoes } = ROTULOS[chave];
          return (
            <div key={chave} className="ajuste" role="group" aria-label={nome}>
              <strong>{nome}</strong>
              <p className="quieto">{explica}</p>
              <div className="ajuste-opcoes">
                {OPCOES_DOS_AJUSTES[chave].map((valor) => (
                  <button key={String(valor)} type="button" aria-pressed={atuais[chave] === valor} onClick={() => ajustar({ [chave]: valor })}>
                    {opcoes[String(valor)]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
