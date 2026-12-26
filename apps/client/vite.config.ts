import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type UserConfig } from "vite";

const BUSCA =
  "Arrebol, RPG de ação em pixel art 2D visto de cima, em português. Versão de teste para jogar sozinho: a pessoa anda por um vale e 16 regiões, prova armaduras, escolhe entre seis classes e cinco raças, sobe de nível, luta com javalis, draugr e fogos-fátuos, usa habilidades e esquiva dos golpes marcados em vermelho no chão. Funciona com teclado e mouse ou com toque.";

/** `vite build --mode amostra`: o jogo inteiro numa página, sem servidor. */
const amostra: UserConfig = {
  base: "./",
  resolve: { alias: { "@colyseus/sdk": fileURLToPath(new URL("./src/amostra/sdk.ts", import.meta.url)) } },
  // As imagens saem de um pacote só, aberto antes do jogo começar.
  experimental: { renderBuiltUrl: (arquivo, { hostType }) => (hostType === "js" && arquivo.endsWith(".png") ? { runtime: `self.__arte(${JSON.stringify(arquivo)})` } : { relative: true }) },
};

const ABERTURA = (entrada: string) => `<p id="abrindo" role="status">Abrindo o vale</p>
    <style>#abrindo{position:fixed;inset:0;display:grid;place-items:center;margin:0;background:#17112b;color:#ffeccf;font:24px "Jersey 15",monospace}</style>
    <script type="module">
      const aviso = document.getElementById("abrindo");
      try {
        const resposta = await fetch("./arte.json");
        if (!resposta.ok) throw new Error("arte.json: " + resposta.status);
        const enderecos = new Map();
        for (const [nome, texto] of await resposta.json()) {
          enderecos.set(nome, URL.createObjectURL(new Blob([Uint8Array.from(atob(texto), (c) => c.charCodeAt(0))], { type: "image/png" })));
        }
        self.__arte = (nome) => enderecos.get(nome);
        await import("./${entrada}");
        aviso.remove();
      } catch (erro) {
        console.error(erro);
        aviso.textContent = "O jogo não carregou. Recarregue a página.";
      }
    </script>`;

const paginaDaAmostra: Plugin = {
  name: "pagina-da-amostra",
  enforce: "post",
  generateBundle(_, pacote) {
    const imagens: string[] = [];
    let entrada = "";
    for (const [nome, item] of Object.entries(pacote)) {
      if (item.type === "chunk" && item.isEntry) entrada = nome;
      if (item.type !== "asset" || !nome.endsWith(".png")) continue;
      imagens.push(JSON.stringify([nome, Buffer.from(item.source).toString("base64")]));
      delete pacote[nome];
    }
    this.emitFile({ type: "asset", fileName: "arte.json", source: `[\n${imagens.join(",\n")}\n]\n` });
    const pagina = pacote["index.html"];
    if (pagina?.type !== "asset") throw new Error("A amostra saiu sem página.");
    pagina.source = String(pagina.source)
      .replace(/<title>.*<\/title>/, `<title>Arrebol: versão de teste</title>\n    <meta name="claude:search" content="${BUSCA}" />`)
      .replace(/<script type="module"[^>]*><\/script>/, "")
      .replace("</body>", `  ${ABERTURA(entrada)}\n  </body>`);
  },
};

export default defineConfig(({ mode }) => ({
  ...(mode === "amostra" ? amostra : {}),
  plugins: [react(), ...(mode === "amostra" ? [paginaDaAmostra] : [])],
  // As contas usam cookie, então precisam sair do mesmo endereço da página.
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://localhost:2567" } },
  build: {
    outDir: mode === "amostra" ? "dist-amostra" : "dist",
    target: "es2022",
    // As imagens viajam como arquivos, para o navegador guardar e não inchar o código.
    assetsInlineLimit: 0,
    // O Phaser sozinho passa de 1 MB; ele fica num arquivo próprio para o navegador guardar.
    chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { manualChunks: (id) => (id.includes("node_modules/phaser") ? "phaser" : undefined) } },
  },
}));
