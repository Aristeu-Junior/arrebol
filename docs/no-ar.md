# Colocar o Arrebol no ar

Tudo aqui cabe nos planos gratuitos. O endereço do banco tem uma senha dentro: cole-o só nos campos abaixo, nunca em conversa, código ou captura de tela.

## 1. Criar o banco (Neon)

1. Entre em https://neon.com e crie um projeto chamado `arrebol`.
2. Região: **AWS US East 1 (N. Virginia)**, a mesma do servidor.
3. Clique em **Connect** e copie o endereço que começa com `postgresql://`.

## 2. Publicar o jogo (Render)

1. Abra https://render.com/deploy?repo=https://github.com/Aristeu-Junior/arrebol
2. No campo `DATABASE_URL`, cole o endereço do banco.
3. Confirme. Em alguns minutos aparece o endereço do jogo.

Sem o banco o jogo também abre, mas só para visitantes. Dá para colar o endereço depois, em **Environment**.

## 3. Ligar a cópia de segurança (GitHub)

1. No repositório: **Settings**, **Secrets and variables**, **Actions**, **New repository secret**.
2. Crie `DATABASE_URL` com o mesmo endereço do banco.
3. Crie `SENHA_DA_COPIA` com uma frase comprida e guarde-a fora do GitHub. Sem ela, ninguém abre as cópias, nem você.
4. Em **Actions**, **Cópia de segurança**, clique em **Run workflow** para fazer a primeira. O resultado diz quantas contas e personagens foram conferidos.

As cópias aparecem no fim de cada execução e somem depois de 30 dias. O GitHub desliga tarefas agendadas de repositórios públicos parados há 60 dias e avisa por e-mail.

## Voltar uma cópia

Num computador com Postgres e GnuPG, com `ALVO` sendo o endereço de um banco **vazio**:

```bash
SENHA_DA_COPIA="sua frase" ferramentas/copia/conferir.sh arrebol-2026-12-31.dump.gpg
gpg --decrypt arrebol-2026-12-31.dump.gpg | pg_restore --no-owner --exit-on-error -d "$ALVO"
```

Depois, troque o `DATABASE_URL` do Render e do GitHub pelo endereço do banco novo.
