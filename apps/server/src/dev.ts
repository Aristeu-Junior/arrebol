import path from "node:path";
import { fileURLToPath } from "node:url";

// Em desenvolvimento o banco mora numa pasta do projeto, sem precisar instalar nada.
process.env.BANCO_EMBUTIDO ??= path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../.dados");
await import("./index.ts");
