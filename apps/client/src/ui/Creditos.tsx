import creditos from "../arte/gerado/creditos.json";

const REPOSITORIO = "https://github.com/Aristeu-Junior/arrebol/blob/main/CREDITOS.md";

export function Creditos({ aoFechar }: { aoFechar: () => void }) {
  return (
    <aside className="painel painel-largo" aria-label="Créditos">
      <header>
        <h2>Créditos</h2>
        <button type="button" className="fechar" onClick={aoFechar}>
          Fechar
        </button>
      </header>
      <div className="painel-corpo texto">
        <p>
          Os personagens e o cenário são obra de artistas do projeto Liberated Pixel Cup, que liberaram o trabalho para
          qualquer jogo usar. As peças foram recortadas, juntadas e recoloridas.
        </p>
        {Object.entries(creditos.autores).map(([conjunto, nomes]) => (
          <section key={conjunto}>
            <h3>{conjunto}</h3>
            <p>{nomes.join(", ")}.</p>
          </section>
        ))}
        <h3>Acervos</h3>
        <ul>
          {creditos.acervos.map(({ nome, link }) => (
            <li key={link}>
              <a href={link} target="_blank" rel="noreferrer">
                {nome}
              </a>
            </li>
          ))}
          <li>
            <a href={REPOSITORIO} target="_blank" rel="noreferrer">
              Lista completa, arquivo por arquivo, com as licenças
            </a>
          </li>
        </ul>
      </div>
    </aside>
  );
}
