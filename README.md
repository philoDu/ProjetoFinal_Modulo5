# TaskFlow API

API REST do **TaskFlow**, um gerenciador de tarefas inspirado no Jira, desenvolvida em **Node.js, Express e MongoDB** como projeto final do **Módulo 5** do curso do Senac.

Este repositório contém o **backend**. O frontend, feito em Vue.js no Módulo 4, fica em um repositório separado:

- 🖥️ **Frontend:** [github.com/philoDu/ProjetoFinal_Modulo4](https://github.com/philoDu/ProjetoFinal_Modulo4) 
- 🌐 **Aplicação publicada:** [taskflow-unf0.onrender.com](https://taskflow-unf0.onrender.com) (entre com `ana@email.com` e a senha `123456`, ou crie a sua conta)
- ⚙️ **API publicada:** [taskflow-api-rahn.onrender.com](https://taskflow-api-rahn.onrender.com) · [documentação (Swagger)](https://taskflow-api-rahn.onrender.com/docs)

> No plano gratuito do Render, a API "dorme" depois de 15 minutos sem uso. O primeiro acesso depois disso pode levar cerca de um minuto; os seguintes são normais.

> **Para avaliar o projeto:** este repositório não usa os scripts `.bat` do template da disciplina. Siga [Como executar](#como-executar) para subir a aplicação e depois o [Roteiro de validação](#roteiro-de-validação), que confere cada entrega em poucos minutos.

## Sumário

- [Tecnologias](#tecnologias)
- [Como executar](#como-executar)
- [Roteiro de validação](#roteiro-de-validação)
- [Diferenças em relação ao template do professor](#diferenças-em-relação-ao-template-do-professor)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Documentação interativa (Swagger)](#documentação-interativa-swagger)
- [Testes automatizados](#testes-automatizados)
- [E-mails](#e-mails)
- [Dados de demonstração](#dados-de-demonstração)
- [Referência da API](#referência-da-api)
- [Modelo da tarefa](#modelo-da-tarefa)
- [Arquitetura](#arquitetura)
- [Visualizando os dados no MongoDB](#visualizando-os-dados-no-mongodb)
- [Solução de problemas](#solução-de-problemas)
- [Registro de entregas](#registro-de-entregas)
- [Próximos passos](#próximos-passos)
- [Autor](#autor)

---

## Tecnologias

- **[Node.js](https://nodejs.org/)** 26 (LTS), com ES Modules: ambiente de execução
- **[Express 5](https://expressjs.com/)**: framework web das rotas
- **[MongoDB 8](https://www.mongodb.com/)**: banco de dados de documentos
- **[Mongoose 9](https://mongoosejs.com/)**: conexão e modelagem dos dados
- **[dotenv](https://github.com/motdotla/dotenv)**: configuração por variáveis de ambiente
- **[jsonwebtoken](https://github.com/auth0/node-jsonwebtoken)**: geração e conferência dos tokens JWT
- **[bcryptjs](https://github.com/dcodeIO/bcrypt.js)**: *hash* das senhas (JavaScript puro, sem compilação nativa)
- **[Multer](https://github.com/expressjs/multer)**: recebimento dos arquivos anexados (`multipart/form-data`), guardados no **GridFS** do MongoDB
- **[cors](https://github.com/expressjs/cors)**: libera o acesso do frontend pelo navegador
- **[swagger-jsdoc](https://github.com/Surnet/swagger-jsdoc) e [swagger-ui-express](https://github.com/scottie1984/swagger-ui-express)**: documentação OpenAPI gerada dos comentários das rotas, em `/docs`
- **[Nodemailer](https://nodemailer.com/)**: envio de e-mails por SMTP (no desenvolvimento, para a caixa de testes do [Mailtrap](https://mailtrap.io/))
- **[Jest](https://jestjs.io/) e [Supertest](https://github.com/ladjs/supertest)**: testes de integração das rotas
- **[Docker](https://www.docker.com/) e Docker Compose**: ambiente em containers

Desenvolvido com Docker Desktop, no **Ubuntu (WSL 2)** e, na reta final, no **Windows**.

## Como executar

### Pré-requisitos

- **[Docker Desktop](https://www.docker.com/products/docker-desktop/)** (Windows ou macOS) ou **Docker Engine com o plugin Compose** (Linux). O Docker precisa estar **aberto e em execução**.
- **[Git](https://git-scm.com/)**, para clonar o repositório (ou baixe o ZIP pelo botão *Code → Download ZIP* do GitHub).

Não é preciso instalar Node.js nem MongoDB: os dois rodam dentro dos containers.

### Passo a passo

**1. Clonar o repositório**

```sh
git clone https://github.com/philoDu/ProjetoFinal_Modulo5.git
cd ProjetoFinal_Modulo5
```

**2. Criar o arquivo `.env` a partir do modelo**

| Sistema | Comando |
|---|---|
| Linux, macOS, WSL, Git Bash, PowerShell | `cp .env.example .env` |
| Prompt de Comando (cmd) do Windows | `copy .env.example .env` |

Os valores do modelo já funcionam para testar na própria máquina; não é preciso editar nada. Para uso real, troque o `JWT_SECRET` por um valor aleatório ([como gerar](#variáveis-de-ambiente)). O `.env` não é versionado (está no `.gitignore`), por isso precisa ser criado em cada máquina. Sem ele, o Compose recusa a subida com a mensagem `env file ... .env not found`.

**3. Construir e subir a API e o banco**

```sh
docker compose up --build -d
```

Na primeira vez, o Docker baixa as imagens do Node e do MongoDB, o que pode levar alguns minutos. O Compose espera o MongoDB ficar pronto (*healthy*) antes de iniciar a API.

**4. Acessar**

- Página inicial: <http://localhost:3000>
- Diagnóstico: <http://localhost:3000/health>, que deve mostrar `"mongo": "conectado"`
- Documentação interativa: <http://localhost:3000/docs>
- As rotas de `/tarefas` e `/usuarios` exigem login (token JWT); pelo navegador, respondem `401`. Use o [Roteiro de validação](#roteiro-de-validação).

Para conferir os containers e acompanhar os logs:

```sh
docker compose ps            # os dois serviços devem aparecer como "running"
docker compose logs -f api   # logs da API (Ctrl+C para sair dos logs)
```

**5. Parar**

```sh
docker compose down          # para e remove os containers; os dados são preservados
docker compose down -v       # idem, e APAGA o volume com os dados do banco
```

Os dados ficam em um volume nomeado do Docker (`mongo-data`) e continuam lá na próxima vez que o projeto subir, a menos que se use `-v`.

> **Recarregamento automático:** no Compose, a API roda com `npm run dev` (`node --watch`) e a pasta `src/` é montada dentro do container. Uma alteração no código reinicia a API sem reconstruir a imagem. Só é preciso usar `--build` de novo quando o `package.json` mudar.

### Executando a API fora do Docker

Útil para depurar a API direto na máquina. Nesse modo, só o banco roda no container.

Pré-requisito adicional: **Node.js 20.19 ou superior** (exigência do Mongoose 9; a versão LTS atual atende).

```sh
# Subir apenas o MongoDB
docker compose up -d mongo

# Instalar as dependências e iniciar a API com recarregamento automático
npm install
npm run dev
```

A API lê o `.env`, cujo `MONGODB_URI` aponta para `localhost:27017`, a porta que o container do MongoDB publica na máquina. Para encerrar, use `Ctrl+C` no terminal da API e `docker compose down` para o banco.

Não rode os dois modos ao mesmo tempo: o container `api` e o `npm run dev` disputariam a porta 3000.

| Script | Descrição |
|---|---|
| `npm run dev` | Inicia a API e a reinicia a cada alteração em `src/` |
| `npm start` | Inicia a API sem recarregamento (usado pela imagem Docker) |
| `npm test` | Roda os testes automatizados (precisa do MongoDB no ar; veja [Testes automatizados](#testes-automatizados)) |

## Roteiro de validação

Com a aplicação rodando ([Como executar](#como-executar)), estes passos conferem cada entrega. Os comandos usam `curl`, que funciona em Linux, macOS, WSL e Git Bash. No Windows PowerShell, use os [equivalentes com `Invoke-RestMethod`](#no-windows-powershell). Tudo também pode ser feito no Insomnia ([como reproduzir](#no-insomnia-ou-ferramentas-equivalentes)).

### Antes de começar: criar uma conta e obter o token

Desde a entrega 5, as rotas de `/tarefas` e `/usuarios` exigem um token JWT; só `/`, `/health` e `/auth` são públicas. Crie uma conta: a resposta `201` traz o `token` e o `usuario`.

```sh
curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"Professor","email":"professor@exemplo.com","senha":"senha123"}'
```

Anote o `token` como **`TOKEN`** e o `usuario.id` como **`USUARIO_ID`**. Nos comandos seguintes, troque `TOKEN` e `USUARIO_ID` por esses valores (sem aspas). O token vale por 1 hora; depois disso, faça login de novo ([entrega 5](#entrega-5-autenticação-e-segurança-com-jwt), passo 2).

### Entrega 1: ambiente com Docker, página inicial e `/health`

1. `docker compose ps` mostra **dois** containers em execução: `taskflow-api` e `taskflow-mongo` (este como `healthy`).
2. <http://localhost:3000> abre a página inicial do TaskFlow. Na entrega 1 ela mostrava "API do Felipe"; a entrega 3 pediu a troca pelo texto atual (veja o passo 7 da entrega 3).
3. <http://localhost:3000/health> responde com `"ok": true` e `"mongo": "conectado"`.

### Entrega 2: `express.Router`, middlewares de validação e testes das rotas

1. O middleware de validação recusa uma tarefa sem título, com `400` e `{"erro":"O título é obrigatório."}`:

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"tipo":"bug"}'
   ```

2. O middleware de erros responde em JSON a um corpo mal formatado (`400`) e o de rota não encontrada, a um caminho inexistente (`404`):

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"x",}'
   curl -i http://localhost:3000/rota-que-nao-existe
   ```

3. Cada requisição aparece no log da API, registrada pelo middleware `logger`: `docker compose logs api`.

As rotas ficam em [`src/routes/tarefasRoutes.js`](src/routes/tarefasRoutes.js) e os middlewares em [`src/middlewares/`](src/middlewares/).

### Entrega 3: CRUD completo no MongoDB

Use o `TOKEN` obtido em [Antes de começar](#antes-de-começar-criar-uma-conta-e-obter-o-token).

1. **Criar:** anote o `id` da tarefa devolvida (resposta `201`).

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"Tarefa de teste","prioridade":"alta"}'
   ```

2. **Listar** e **buscar** (troque `ID` pelo `id` anotado):

   ```sh
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
   ```

3. **Conferir no banco:** no MongoDB Compass, conecte em `mongodb://localhost:27017` e abra `taskflow` → `tarefas`. A tarefa criada aparece lá ([passo a passo](#visualizando-os-dados-no-mongodb)).
4. **Atualizar:** a resposta `200` traz `"status": "concluida"` e `concluidaEm` preenchido.

   ```sh
   curl -X PATCH http://localhost:3000/tarefas/ID -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"status":"concluida"}'
   ```

5. **Persistência:** os dados sobrevivem ao reinício dos containers (o token continua valendo, porque não fica guardado no servidor).

   ```sh
   docker compose down
   docker compose up -d
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
   ```

6. **Excluir:** a resposta é `204`, e buscar a tarefa de novo dá `404`.

   ```sh
   curl -i -X DELETE -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
   curl -i -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
   ```

7. **Página inicial:** <http://localhost:3000> mostra o texto "API Gerenciador de Tarefas".

Outros casos de erro (pontos com mais de duas casas, data de entrega anterior à de início, tarefa concluída sem solução ou sem pontos, `id` inválido) estão nos [exemplos de `curl`](#exemplos-com-curl).

### Entrega 4: validações nos models, usuários e relação com as tarefas

Use o `TOKEN` e o `USUARIO_ID` de [Antes de começar](#antes-de-começar-criar-uma-conta-e-obter-o-token). Desde a entrega 5, os usuários são criados pelo cadastro (`/auth/registro`), e não mais pelo `POST /usuarios`.

1. **Validação no model `Tarefa`:** título com menos de 3 caracteres é recusado com `400`.

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"ab"}'
   ```

2. **Model `Usuario`:** e-mail inválido dá `400`; e-mail repetido, mesmo em maiúsculas, dá `409`.

   ```sh
   curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"X","email":"sem-arroba","senha":"senha123"}'
   curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"Outro","email":"PROFESSOR@exemplo.com","senha":"senha123"}'
   ```

3. **Rotas de usuários:** listar, buscar e atualizar o próprio cadastro.

   ```sh
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/usuarios
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/usuarios/USUARIO_ID
   curl -X PATCH http://localhost:3000/usuarios/USUARIO_ID -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"nome":"Professor Avaliador"}'
   ```

4. **Relação tarefa–usuário:** os responsáveis precisam ser usuários existentes, e a resposta traz o nome e o e-mail do criador e dos responsáveis (`populate`).

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"Responsável inexistente","responsaveis":["000000000000000000000000"]}'
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"Com responsável","responsaveis":["USUARIO_ID"]}'
   ```

   O primeiro dá `400`; o segundo, `201`, com `"criadoPor": { "id", "nome", "email" }`.

5. **Tarefas de um usuário:**

   ```sh
   curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/usuario/USUARIO_ID
   ```

6. **Usuário com tarefas não pode ser excluído** (RN16): a resposta é `409`.

   ```sh
   curl -i -X DELETE -H "Authorization: Bearer TOKEN" http://localhost:3000/usuarios/USUARIO_ID
   ```

7. **No Compass:** a coleção `usuarios` aparece no banco `taskflow`, e cada tarefa guarda o `criadoPor` como `ObjectId`.

### Entrega 5: autenticação e segurança com JWT

1. **Rotas protegidas:** sem token ou com um token inválido, a resposta é `401`.

   ```sh
   curl -i http://localhost:3000/tarefas
   curl -i -H "Authorization: Bearer token-falso" http://localhost:3000/tarefas
   ```

2. **Login:** com a senha certa, `200` e um novo token; com a senha errada, `401` com `E-mail ou senha incorretos.` (a mesma mensagem de um e-mail não cadastrado).

   ```sh
   curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"professor@exemplo.com","senha":"senha123"}'
   curl -i -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"professor@exemplo.com","senha":"errada"}'
   ```

3. **Senha validada no cadastro:** menos de 6 caracteres dá `400`.

   ```sh
   curl -i -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"Aluno","email":"aluno@exemplo.com","senha":"123"}'
   ```

4. **Criador vindo do token (RN02):** mesmo que o corpo traga outro `criadoPor`, a tarefa é criada em nome do usuário do token (resposta `201` com `"criadoPor"` do Professor).

   ```sh
   curl -i -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"Criador do token","criadoPor":"000000000000000000000000"}'
   ```

5. **Cada usuário só altera o próprio cadastro (RN17):** cadastre um segundo usuário e anote o `token` dele como `TOKEN2`. Com ele, tentar alterar o Professor dá `403`.

   ```sh
   curl -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"Aluno","email":"aluno@exemplo.com","senha":"senha123"}'
   curl -i -X PATCH http://localhost:3000/usuarios/USUARIO_ID -H "Authorization: Bearer TOKEN2" -H "Content-Type: application/json" -d '{"nome":"Outro nome"}'
   ```

6. **Senha guardada como *hash*:** a senha nunca aparece nas respostas da API, e no banco fica só o *hash* do bcrypt (começa com `$2b$10$`).

   ```sh
   docker compose exec mongo mongosh taskflow --quiet --eval "db.usuarios.find({}, { email: 1, senha: 1 }).toArray()"
   ```

7. **Segredo fora do código:** o `JWT_SECRET` vem do `.env` (o [`.env.example`](.env.example) traz só um marcador), e a API não sobe sem ele ([variáveis de ambiente](#variáveis-de-ambiente)).

## Diferenças em relação ao template do professor

O template da disciplina ([philoDu/modulo5-backend](https://github.com/philoDu/modulo5-backend)) foi usado como guia, mas este projeto foi montado do zero com outra organização. Por isso os passos para rodar são diferentes.

| No template | Neste projeto |
|---|---|
| Copiar o arquivo `env` para `.env` | `cp .env.example .env` |
| `run.bat` | `docker compose up --build -d` |
| `stop.bat` | `docker compose down` |
| Código em `app/src/index.js` | Código em `src/`, separado em camadas ([arquitetura](#arquitetura)) |
| Banco `curso` | Banco `taskflow` |

As principais diferenças no ambiente:

- **Dois containers em vez de um:** a API, construída pelo [`Dockerfile`](Dockerfile) do projeto, e o MongoDB, com a imagem oficial `mongo:8`. Cada serviço pode ser reiniciado sozinho, e a separação reproduz a futura publicação, em que o banco ficará no MongoDB Atlas.
- **Sem passos manuais depois de subir:** as dependências são instaladas na construção da imagem, e os dados do banco ficam em um volume do Docker, sem ajuste de permissões.
- **Comandos do Docker Compose em vez de `.bat`:** funcionam igualmente em Windows, macOS e Linux. O projeto foi desenvolvido em Linux (WSL 2).
- **A API espera o banco:** o Compose só inicia a API depois que o MongoDB responde, e a API tenta reconectar se o banco cair.

## Variáveis de ambiente

Definidas no arquivo `.env`, criado a partir do [`.env.example`](.env.example). O `.env.example` não contém segredos.

| Variável | Descrição | Valor no `.env.example` |
|---|---|---|
| `PORT` | Porta em que a API escuta | `3000` |
| `MONGODB_URI` | Endereço de conexão com o MongoDB, incluindo o nome do banco | `mongodb://localhost:27017/taskflow` |
| `NODE_ENV` | Ambiente de execução. Com `production`, a API desiste da conexão após 5 tentativas; com qualquer outro valor, tenta indefinidamente. Aparece no `/health` como `ambiente`. | `development` |
| `JWT_SECRET` | Segredo que assina e confere os tokens. **Obrigatório e sem valor padrão:** sem ele, a API não sobe. Quem o conhece consegue gerar tokens válidos, por isso nunca vai para o Git | um marcador, a trocar |
| `JWT_EXPIRA` | Validade do token, no formato do `jsonwebtoken` (`1h`, `30m`, `7d`) | `1h` |
| `CORS_ORIGENS` | Endereços do [frontend](https://github.com/philoDu/ProjetoFinal_Modulo4) autorizados a chamar a API pelo navegador, separados por vírgula (só a origem, sem caminho) | `http://localhost:5173` |
| `APP_URL` | Endereço do frontend, usado nos links dos e-mails | `http://localhost:5173` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO`, `SMTP_SENHA` | Servidor de e-mail (as credenciais SMTP do Mailtrap). Com `SMTP_HOST` vazio, o envio fica **desligado**: os e-mails são montados e só aparecem no log | vazio, `2525`, vazio, vazio |
| `EMAIL_REMETENTE` | Remetente dos e-mails | `TaskFlow <nao-responda@taskflow.app>` |
| `EMAIL_INTERVALO_MS` | Intervalo mínimo entre dois envios, em milissegundos: os e-mails saem um de cada vez, numa fila. O Mailtrap gratuito aceita cerca de um a cada 10 s (sem o valor, o padrão é `1500`) | `10000` |

Para gerar um `JWT_SECRET` aleatório:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Observações:

- No Docker Compose, o `MONGODB_URI` é **substituído** por `mongodb://mongo:27017/taskflow`, porque dentro da rede do Compose o banco é encontrado pelo nome do serviço (`mongo`), não por `localhost`. Veja [`localhost` dentro e fora do container](#localhost-dentro-e-fora-do-container).
- No Docker, mantenha `PORT=3000`: o mapeamento de portas do `docker-compose.yml` é fixo em `3000:3000`. Para usar outra porta na máquina, altere só o lado esquerdo do mapeamento (por exemplo `"3001:3000"`).
- Na publicação (Render), o `.env` não é usado: as mesmas variáveis são cadastradas no painel do serviço, com um `JWT_SECRET` próprio.

## Documentação interativa (Swagger)

Com a API rodando, a documentação completa fica em **<http://localhost:3000/docs>** (e, publicada, em **<https://taskflow-api-rahn.onrender.com/docs>**). Ela lista todas as rotas, com os campos, os exemplos e as respostas possíveis, e permite **executar** cada uma pelo navegador:

1. Em **Autenticação**, abra `POST /auth/registro` (ou `/auth/login`), clique em **Try it out**, ajuste o exemplo e clique em **Execute**.
2. Copie o `token` da resposta, clique em **Authorize** (no topo), cole o token (sem a palavra `Bearer`) e confirme.
3. As rotas protegidas passam a funcionar em **Try it out**; o token continua lá mesmo se a página for recarregada.

O conteúdo é gerado pelo `swagger-jsdoc` a partir dos comentários `@openapi` escritos junto de cada rota (`src/routes/*.js` e `src/app.js`), com os modelos de dados em [`src/config/swagger.js`](src/config/swagger.js). O JSON no padrão OpenAPI 3 fica em `/docs.json`. Como o endereço do servidor é relativo (`/`), a mesma documentação funciona no local e no Render.

## Testes automatizados

Testes de integração com **Jest** e **Supertest**, em [`src/tests/`](src/tests/): cada teste faz requisições HTTP de verdade ao app do Express (sem ligar o servidor numa porta) e confere as respostas e as regras de negócio (RN). São 35 testes, em 5 arquivos: autenticação e rotas protegidas, tarefas, anexos, usuários e e-mails (com o tratamento de erros).

```sh
docker compose up -d mongo   # os testes precisam do MongoDB no ar
npm install                  # instala também o Jest e o Supertest (dependências de desenvolvimento)
npm test
```

Resultado esperado: `Tests: 35 passed, 35 total`. Os testes nunca mandam e-mail de verdade: o SMTP fica desligado neles, e as mensagens montadas são conferidas.

- Os testes usam um banco **separado**, o `taskflow_test`, e o esvaziam a cada arquivo; os dados de desenvolvimento (`taskflow`) nunca são tocados. Para usar outro endereço, defina `MONGODB_URI_TESTE`.
- O Jest roda os arquivos um de cada vez (`--runInBand`), porque todos usam o mesmo banco.
- A opção `--experimental-vm-modules` do Node é o que permite ao Jest rodar ES Modules (`import`/`export`); o aviso `ExperimentalWarning` na saída é esperado.

## E-mails

A API manda dois e-mails, com o **Nodemailer**:

| Quando | Para quem | Assunto |
|---|---|---|
| Cadastro (`POST /auth/registro`) | O novo usuário | `Boas-vindas ao TaskFlow!` |
| Alguém passa a ser responsável por uma tarefa (criação, `PATCH` ou `PUT`) | Cada responsável **novo**, menos quem fez a alteração | `Você é responsável pela tarefa TF-n`, com o link para ela |

- **O e-mail nunca atrasa nem quebra a requisição:** o envio entra numa fila, sem esperar a resposta do servidor de e-mail, e uma falha vira só uma linha `[EMAIL] Falha ao enviar...` no log.
- **Fila com intervalo:** os e-mails saem um de cada vez, com `EMAIL_INTERVALO_MS` entre eles. O plano gratuito do Mailtrap recusa envios seguidos (`550 Too many emails per second`); nos testes, aceitou com segurança um e-mail a cada 10 s. Uma tarefa com três responsáveis novos leva, então, cerca de 30 s para entregar todos os avisos, sem atrasar a resposta da API.
- **Mailtrap:** no desenvolvimento, os e-mails vão para uma caixa de testes do [Mailtrap](https://mailtrap.io/), sem chegar a pessoas reais. Para configurar: crie uma conta gratuita, abra **Email Testing → Inboxes → My Inbox → SMTP Settings** e copie *Host*, *Port*, *Username* e *Password* para `SMTP_HOST`, `SMTP_PORT`, `SMTP_USUARIO` e `SMTP_SENHA` no `.env`. Depois, `docker compose up -d` (o Compose relê o `.env`).
- **Sem SMTP configurado,** o app funciona normalmente: o log mostra `[EMAIL] SMTP não configurado, não enviado: "..."`.
- As mensagens têm versão em HTML (com o visual do TaskFlow) e em texto puro; nomes e títulos são escapados, para não virarem código no e-mail.

## Dados de demonstração

Para o app parecer "em uso" (por exemplo, no banco novo do Atlas), o script [`src/scripts/popularDemonstracao.js`](src/scripts/popularDemonstracao.js) cria **6 usuários** e **14 tarefas** dos três tipos, em todos os status, com prioridades variadas, tarefas atrasadas, vínculos e concluídas com solução.

```bash
npm run popular
```

- Grava no banco do `MONGODB_URI` (o do `.env` ou o da variável de ambiente, que tem prioridade) e mostra o endereço e o nome do banco antes de gravar, sem a senha.
- Usuários: `ana`, `bruno`, `carla`, `diego`, `elisa` e `fabio`, todos `@email.com`, com a senha **`123456`**.
- Os dados passam pelos services, como numa requisição: valem todas as regras de negócio (código `TF-n`, RN03, RN14, RN18...). O SMTP fica desligado durante o script, para não mandar e-mails.
- **Nada é apagado.** Se algum usuário de demonstração já existir, o script para sem gravar nada.

## Referência da API

URL base: `http://localhost:3000`. Os corpos de requisição e de resposta são JSON (`Content-Type: application/json`).

Exceto `/`, `/health`, `/docs` e `/auth`, todas as rotas exigem o cabeçalho `Authorization: Bearer <token>`, com o token devolvido pelo cadastro ou pelo login ([autenticação](#autenticação-auth)).

### Resumo das rotas

| Método | Rota | Descrição | Sucesso |
|---|---|---|---|
| `GET` | `/` | Página inicial (HTML) | `200` |
| `GET` | `/health` | Diagnóstico da API e do banco | `200` (ou `503` sem banco) |
| `POST` | `/auth/registro` | Cadastra um usuário (`nome`, `email` e `senha`) e já devolve o token | `201` |
| `POST` | `/auth/login` | Confere e-mail e senha e devolve um token | `200` |
| `GET` | `/tarefas` | Lista todas as tarefas, das mais novas para as mais antigas | `200` |
| `GET` | `/tarefas/usuario/:usuarioId` | Lista as tarefas criadas por um usuário | `200` |
| `POST` | `/tarefas` | Cria uma tarefa (`titulo` obrigatório; o criador vem do token) | `201` |
| `GET` | `/tarefas/:id` | Busca uma tarefa pelo `id` | `200` |
| `PATCH` | `/tarefas/:id` | Atualiza só os campos enviados; os demais são mantidos | `200` |
| `PUT` | `/tarefas/:id` | Substitui a tarefa: exige o `titulo`, e os campos não enviados voltam ao valor padrão | `200` |
| `DELETE` | `/tarefas/:id` | Exclui uma tarefa (e os arquivos dos anexos, RN20) | `204` |
| `POST` | `/tarefas/:id/anexo` | Anexa **um** arquivo (campo `arquivo`) | `201` |
| `POST` | `/tarefas/:id/anexos` | Anexa **vários** arquivos, até 5 por vez (campo `arquivos`) | `201` |
| `GET` | `/tarefas/:id/anexos/:anexoId` | Baixa o arquivo de um anexo | `200` |
| `DELETE` | `/tarefas/:id/anexos/:anexoId` | Remove um anexo | `200` |
| `GET` | `/usuarios` | Lista os usuários, em ordem de nome | `200` |
| `GET` | `/usuarios/:id` | Busca um usuário pelo `id` | `200` |
| `PATCH` | `/usuarios/:id` | Atualiza só os campos enviados (só o próprio usuário, RN17) | `200` |
| `PUT` | `/usuarios/:id` | Substitui o usuário (`nome` e `email` obrigatórios; só o próprio usuário) | `200` |
| `DELETE` | `/usuarios/:id` | Exclui o próprio usuário, se ele não tiver tarefas | `204` |

### Códigos HTTP

| Código | Quando acontece |
|---|---|
| `200 OK` | Leitura ou atualização bem-sucedida |
| `201 Created` | Tarefa criada, usuário cadastrado ou anexo enviado |
| `204 No Content` | Tarefa ou usuário excluído (resposta sem corpo) |
| `400 Bad Request` | Dados inválidos, regra de negócio violada ou JSON mal formatado |
| `401 Unauthorized` | Token ausente, inválido ou expirado, ou e-mail e senha incorretos no login |
| `403 Forbidden` | Usuário autenticado tentando alterar ou excluir outro usuário (RN17) |
| `404 Not Found` | Tarefa ou usuário inexistente, `id` em formato inválido ou rota inexistente |
| `409 Conflict` | E-mail já cadastrado, ou exclusão de um usuário que tem tarefas (RN16) |
| `413 Payload Too Large` | Corpo JSON acima de 100 KB |
| `500 Internal Server Error` | Erro inesperado (detalhes no log da API) ou banco indisponível |
| `503 Service Unavailable` | Só no `/health`: a API está no ar, mas sem conexão com o MongoDB |

### Formato dos erros

Todo erro devolve um objeto com a chave `erro`:

```json
{ "erro": "Tarefa não encontrada." }
```

Quando a validação do schema (Mongoose) recusa algum campo, a resposta traz também `campos`, com a mensagem de cada campo inválido:

```json
{ "erro": "Dados inválidos.", "campos": { "descricao": "Valor inválido para 'descricao'." } }
```

O mesmo formato aparece no `409` de valor duplicado detectado pelo banco (índice único).

**Tratamento centralizado:** os services sinalizam erros de negócio com `AppError` (mensagem e código HTTP) e não conhecem o HTTP; os controllers não têm `try/catch`, porque o Express 5 encaminha os erros das funções `async`. Tudo chega a um único middleware, o [`tratarErros`](src/middlewares/tratarErros.js), que traduz cada tipo de erro (de negócio, do Mongoose, do Multer, do JSON, de corpo grande demais) para a resposta `{ erro }` com o código certo. Um erro inesperado vira um `500` genérico, sem detalhes internos (eles ficam só no log). Fora das requisições, o `server.js` registra as promessas rejeitadas sem tratamento e, numa exceção não capturada, encerra a API para que o Docker ou o Render a reiniciem.

### Autenticação: `/auth`

**`POST /auth/registro`** cadastra um usuário. Corpo:

```json
{ "nome": "Felipe Duarte", "email": "felipe@email.com", "senha": "senha123" }
```

**`POST /auth/login`** confere o e-mail e a senha. Corpo:

```json
{ "email": "felipe@email.com", "senha": "senha123" }
```

As duas devolvem o mesmo formato (`201` no registro, `200` no login), para que o frontend entre logado logo após o cadastro:

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": { "id": "6b0db328bad8ebb0f5df5585", "nome": "Felipe Duarte", "email": "felipe@email.com" }
}
```

O token é um JWT assinado com o `JWT_SECRET`. Ele leva só o id do usuário (`sub`) e vale pelo tempo de `JWT_EXPIRA` (1 hora por padrão). Envie-o nas demais rotas no cabeçalho `Authorization: Bearer <token>`. A senha é guardada só como *hash* (bcrypt) e nunca aparece nas respostas.

| Situação | Código e mensagem |
|---|---|
| `nome`, `email` ou `senha` ausente | `400` `O nome é obrigatório.` / `O e-mail é obrigatório.` / `A senha é obrigatória.` |
| Senha com menos de 6 caracteres | `400` `A senha deve ter no mínimo 6 caracteres.` |
| E-mail fora do formato | `400` `E-mail inválido.` |
| E-mail já cadastrado | `409` `Já existe um usuário com este e-mail.` |
| Login com e-mail não cadastrado ou senha errada | `401` `E-mail ou senha incorretos.` |
| Rota protegida sem o cabeçalho `Authorization: Bearer` | `401` `Token de autenticação não informado.` |
| Token adulterado ou assinado com outro segredo | `401` `Token inválido.` |
| Token vencido | `401` `Token expirado. Faça login novamente.` |

### `GET /`

Página HTML de apresentação, com o texto "API Gerenciador de Tarefas" e um link para o `/health`.

### `GET /health`

```json
{
  "ok": true,
  "node": "v26.13.1",
  "uptime": 12.84,
  "mongo": "conectado",
  "ambiente": "development"
}
```

`mongo` pode ser `conectado`, `conectando`, `desconectando` ou `desconectado`. Quando não está `conectado`, a resposta tem código `503` e `"ok": false`; a API continua no ar, por isso o `/health` é o primeiro lugar para diagnosticar problemas. O código `503` também permite que a plataforma de hospedagem perceba a falha. `uptime` é o tempo, em segundos, desde que a API iniciou.

### `POST /tarefas`

É obrigatório o `titulo`. O criador (`criadoPor`) é sempre o usuário do token (RN02); se vier no corpo, é ignorado. Os demais campos recebem os [valores padrão](#modelo-da-tarefa). Datas enviadas vazias (`""`) contam como não informadas.

Corpo:

```json
{
  "titulo": "Corrigir login",
  "tipo": "bug",
  "prioridade": "alta",
  "dataInicio": "2026-11-20",
  "dataEntrega": "2026-11-30",
  "pontos": 2.5,
  "responsaveis": ["6b0db328bad8ebb0f5df5585"]
}
```

Resposta `201`:

```json
{
  "id": "6b0305f8097e0aa7e87250db",
  "codigo": "TF-1",
  "tipo": "bug",
  "titulo": "Corrigir login",
  "descricao": "",
  "projeto": null,
  "status": "a-fazer",
  "prioridade": "alta",
  "criadoPor": { "id": "6b0db328bad8ebb0f5df5585", "nome": "Felipe Duarte", "email": "felipe@email.com" },
  "responsaveis": [
    { "id": "6b0db328bad8ebb0f5df5585", "nome": "Felipe Duarte", "email": "felipe@email.com" }
  ],
  "dataInicio": "2026-11-20",
  "dataEntrega": "2026-11-30",
  "pontos": 2.5,
  "vinculadas": [],
  "solucao": "",
  "concluidaEm": null,
  "criadoEm": "2026-11-22T15:10:48.812Z",
  "atualizadoEm": "2026-11-22T15:10:48.812Z"
}
```

Os `responsaveis` são enviados como ids; eles e o `criadoPor` voltam com o nome e o e-mail do usuário (`populate`). Campos fora da lista de [campos editáveis](#modelo-da-tarefa), como `id`, `codigo`, `concluidaEm` e `criadoEm`, são ignorados se forem enviados.

Erros possíveis (`400`):

| Situação | Mensagem |
|---|---|
| `titulo` ausente ou vazio | `O título é obrigatório.` |
| `titulo` com menos de 3 ou mais de 120 caracteres | `O título deve ter no mínimo 3 caracteres.` / `...no máximo 120 caracteres.` |
| `responsaveis` com ids de usuários que não existem | `Usuários não encontrados: <ids>.` |
| `responsaveis` com itens que não são texto | `O campo 'responsaveis' deve conter apenas ids de usuários.` |
| `tipo`, `status` ou `prioridade` fora da lista | `Tipo inválido. Use: tarefa, bug, chamado.` (e equivalentes) |
| Data inexistente ou fora do formato `AAAA-MM-DD` | `O campo 'dataEntrega' deve ser uma data válida no formato AAAA-MM-DD.` |
| `dataEntrega` anterior à `dataInicio` (RN05) | `A data de entrega não pode ser anterior à data de início.` |
| `pontos` negativo ou com mais de duas casas (RN12) | `Os pontos devem ser um número não negativo, com até duas casas decimais.` |
| `responsaveis` ou `vinculadas` que não são lista | `O campo 'responsaveis' deve ser uma lista.` |
| `vinculadas` com itens que não são texto | `O campo 'vinculadas' deve conter apenas ids de tarefas.` |
| `vinculadas` com ids de tarefas que não existem | `Tarefas vinculadas não encontradas: <ids>.` |
| Tarefa criada ou atualizada como `concluida` sem `solucao`, `pontos`, `dataInicio` ou `dataEntrega` (RN14) | `Para concluir a tarefa, preencha: <campos>.` |
| Campo recusado pelo schema (por exemplo, tipo incompatível) | `Dados inválidos.` com o objeto `campos` |
| JSON mal formatado | `O corpo da requisição não é um JSON válido.` |

### `GET /tarefas`

Resposta `200`: uma lista de tarefas no mesmo formato da criação (`[]` se não houver nenhuma).

### `GET /tarefas/usuario/:usuarioId`

Resposta `200`: as tarefas criadas pelo usuário, das mais novas para as mais antigas (`[]` se ele não criou nenhuma). Resposta `404` com `{ "erro": "Usuário não encontrado." }` se o usuário não existir.

### `GET /tarefas/:id`

Resposta `200`: a tarefa. Resposta `404` com `{ "erro": "Tarefa não encontrada." }` se o `id` não existir ou não tiver o formato de um ObjectId do MongoDB (24 caracteres hexadecimais).

### `PATCH /tarefas/:id`

Atualização parcial: envie apenas os campos que devem mudar; os outros são mantidos.

Corpo:

```json
{ "status": "concluida" }
```

Resposta `200`: a tarefa atualizada. Ao passar para `concluida`, `concluidaEm` recebe a data e a hora atuais; ao sair de `concluida`, volta a `null` (RN15). Se ela for concluída sem responsável, quem a concluiu (o usuário do token) vira o responsável (RN18).

### `PUT /tarefas/:id`

Substituição: o corpo representa a tarefa inteira. O `titulo` é obrigatório, e todo campo editável que não for enviado volta ao [valor padrão](#modelo-da-tarefa); a `dataEntrega` padrão é a data de criação da tarefa mais 30 dias. O `id`, o `codigo` e o `criadoEm` são preservados.

Corpo:

```json
{
  "titulo": "Corrigir login",
  "tipo": "bug",
  "status": "em-andamento",
  "prioridade": "alta",
  "dataEntrega": "2026-12-15"
}
```

Resposta `200`: a tarefa substituída. Neste exemplo, `descricao`, `pontos`, `responsaveis`, `vinculadas` e os demais campos não enviados voltam aos valores padrão. O `criadoPor` nunca muda depois da criação (RN02), nem no `PUT` nem no `PATCH`.

### Erros do `PATCH` e do `PUT`

`400` para as mesmas validações da criação e para uma tarefa vinculada a ela mesma (RN10: `Uma tarefa não pode ser vinculada a si mesma.`); `404` se a tarefa não existir.

### `DELETE /tarefas/:id`

Resposta `204`, sem corpo. O `id` excluído também é removido da lista `vinculadas` das outras tarefas (RN11), e os arquivos dos anexos são apagados (RN20). Resposta `404` se a tarefa não existir.

### Anexos: `/tarefas/:id/anexos`

Os arquivos são enviados como formulário `multipart/form-data`: **um** arquivo no campo `arquivo` (`POST /tarefas/:id/anexo`) ou **vários** no campo `arquivos` (`POST /tarefas/:id/anexos`, até 5 por vez). Limites (RN19): até **10 anexos** por tarefa, **5 MB** por arquivo, só imagens (PNG, JPEG, GIF, WEBP), PDF e texto.

```sh
curl -X POST http://localhost:3000/tarefas/ID/anexo -H "Authorization: Bearer TOKEN" -F "arquivo=@foto.png"
curl -X POST http://localhost:3000/tarefas/ID/anexos -H "Authorization: Bearer TOKEN" -F "arquivos=@manual.pdf" -F "arquivos=@notas.txt"
```

Resposta `201`: a tarefa, com a lista `anexos`:

```json
"anexos": [
  {
    "id": "6b0edcfbf7c61810407313ca",
    "nomeOriginal": "manual.pdf",
    "tipo": "application/pdf",
    "tamanho": 48213,
    "enviadoPor": "6b0db328bad8ebb0f5df5585",
    "enviadoEm": "2026-12-01T14:43:07.530Z"
  }
]
```

`GET /tarefas/:id/anexos/:anexoId` devolve o próprio arquivo, para download (`Content-Disposition: attachment`). `DELETE` no mesmo endereço remove o anexo e devolve a tarefa atualizada. Os anexos não mudam pelo `PATCH` nem pelo `PUT` da tarefa.

**Onde os arquivos ficam:** no **GridFS** do MongoDB (coleções `anexos.files` e `anexos.chunks`), e não numa pasta `uploads/` servida com `express.static`. No Render, o disco do serviço é temporário e é apagado a cada deploy; no banco (MongoDB Atlas, em produção), os anexos persistem. Só o `arquivosGridfsRepository.js` conhece o GridFS.

| Situação | Código e mensagem |
|---|---|
| Tipo não permitido | `400` `Tipo de arquivo não permitido: <nome>. Use imagem (PNG, JPEG, GIF ou WEBP), PDF ou texto (RN19).` |
| Arquivo maior que 5 MB | `400` `Cada arquivo pode ter no máximo 5 MB (RN19).` |
| Mais de 5 arquivos por envio | `400` `Envie no máximo 5 arquivos por vez.` |
| A tarefa passaria de 10 anexos | `400` `Uma tarefa aceita no máximo 10 anexos (RN19); esta já tem <n>.` |
| Nenhum arquivo, ou campo com outro nome | `400` `Envie ao menos um arquivo.` / `Campo de arquivo inesperado: ...` |
| Tarefa ou anexo inexistente | `404` `Tarefa não encontrada.` / `Anexo não encontrado.` |

### Usuários: `/usuarios`

Os usuários são criados pelo cadastro ([`POST /auth/registro`](#autenticação-auth)). Todos os usuários autenticados podem listar e consultar os usuários (para escolher responsáveis), mas cada um só altera ou exclui o próprio cadastro (RN17).

Corpo do `PUT` (os dois campos são obrigatórios; no `PATCH`, basta o que mudar):

```json
{ "nome": "Felipe Duarte", "email": "felipe@email.com" }
```

Resposta `200` (`GET`, `PATCH`, `PUT`):

```json
{
  "id": "6b0db328bad8ebb0f5df5585",
  "nome": "Felipe Duarte",
  "email": "felipe@email.com",
  "criadoEm": "2026-11-30T17:32:24.005Z",
  "atualizadoEm": "2026-11-30T17:35:17.435Z"
}
```

O e-mail é guardado sem espaços e em minúsculas. Erros:

| Situação | Código e mensagem |
|---|---|
| `nome` ou `email` ausente | `400` `O nome é obrigatório.` / `O e-mail é obrigatório.` |
| E-mail fora do formato | `400` `E-mail inválido.` |
| E-mail já usado por outro usuário | `409` `Já existe um usuário com este e-mail.` |
| Usuário inexistente ou `id` inválido | `404` `Usuário não encontrado.` |
| Alterar ou excluir outro usuário (RN17) | `403` `Você só pode alterar o seu próprio usuário.` |
| Excluir usuário que criou tarefas ou é responsável por alguma (RN16) | `409` `O usuário tem tarefas (como criador ou responsável) e não pode ser excluído.` |

A senha nunca aparece nas respostas e, por enquanto, não pode ser alterada: se vier no `PATCH` ou no `PUT`, é ignorada.

### Exemplos com `curl`

Os exemplos abaixo funcionam em **Linux, macOS, WSL e Git Bash**. Para o Windows PowerShell, veja a seção seguinte.

```sh
# Página inicial e diagnóstico
curl http://localhost:3000/
curl http://localhost:3000/health

# Cadastrar (anote o "token" como TOKEN e o "usuario.id" como USUARIO_ID)
curl -X POST http://localhost:3000/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"nome":"Felipe Duarte","email":"felipe@email.com","senha":"senha123"}'

# Login (devolve um novo token)
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"felipe@email.com","senha":"senha123"}'

# Criar uma tarefa (o criador é o usuário do token)
curl -X POST http://localhost:3000/tarefas \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Corrigir login","tipo":"bug","prioridade":"alta","pontos":2.5}'

# Tarefas criadas pelo usuário
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/usuario/USUARIO_ID

# Listar
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas

# Buscar, atualizar e excluir (troque ID pelo "id" devolvido na criação)
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
curl -X PATCH http://localhost:3000/tarefas/ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"status":"concluida"}'
curl -X DELETE -i -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/ID
```

Em um terminal `bash`, guardar o token em uma variável evita colar o valor em cada comando:

```sh
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"felipe@email.com","senha":"senha123"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')
curl -H "Authorization: Bearer $TOKEN" http://localhost:3000/tarefas
```

Casos de erro (troque `TOKEN` como acima):

```sh
# 401: sem token
curl http://localhost:3000/tarefas

# 401: senha errada no login
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"felipe@email.com","senha":"errada"}'

# 400: título ausente
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"tipo":"bug"}'

# 400: pontos com mais de duas casas decimais
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"xyz","pontos":1.234}'

# 400: data de entrega anterior à data de início
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"xyz","dataInicio":"2026-12-10","dataEntrega":"2026-12-01"}'

# 400: tarefa concluída sem solução e sem pontos
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"xyz","status":"concluida"}'

# 400: JSON mal formatado (vírgula sobrando)
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"x",}'

# 400: responsável inexistente
curl -X POST http://localhost:3000/tarefas -H "Authorization: Bearer TOKEN" -H "Content-Type: application/json" -d '{"titulo":"xyz","responsaveis":["000000000000000000000000"]}'

# 409: e-mail repetido / usuário com tarefas
curl -X POST http://localhost:3000/auth/registro -H "Content-Type: application/json" -d '{"nome":"Outro","email":"FELIPE@email.com","senha":"senha123"}'
curl -X DELETE -H "Authorization: Bearer TOKEN" http://localhost:3000/usuarios/USUARIO_ID

# 404: id inexistente e id em formato inválido
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/000000000000000000000000
curl -H "Authorization: Bearer TOKEN" http://localhost:3000/tarefas/abc
```

Para ver o código HTTP junto com a resposta, acrescente `-i` a qualquer comando.

#### No Windows PowerShell

No Windows PowerShell, `curl` é um apelido de outro comando (`Invoke-WebRequest`) e as aspas do JSON são tratadas de outro jeito. Use o `Invoke-RestMethod`, que já converte a resposta:

```powershell
# Cadastrar (ou fazer login em /auth/login) e guardar o token
$sessao = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/registro -ContentType "application/json" -Body '{"nome":"Professor","email":"professor@exemplo.com","senha":"senha123"}'
$auth = @{ Authorization = "Bearer $($sessao.token)" }

# Listar
Invoke-RestMethod http://localhost:3000/tarefas -Headers $auth

# Criar uma tarefa (o UTF8.GetBytes preserva os acentos)
$corpo = '{"titulo":"Revisão do código","prioridade":"alta"}'
$tarefa = Invoke-RestMethod -Method Post -Uri http://localhost:3000/tarefas -Headers $auth -ContentType "application/json" -Body ([Text.Encoding]::UTF8.GetBytes($corpo))
$tarefa

# Atualizar e excluir usando o id devolvido
Invoke-RestMethod -Method Patch -Uri "http://localhost:3000/tarefas/$($tarefa.id)" -Headers $auth -ContentType "application/json" -Body '{"status":"concluida"}'
Invoke-RestMethod -Method Delete -Uri "http://localhost:3000/tarefas/$($tarefa.id)" -Headers $auth
```

Outra opção é rodar os exemplos de `curl` no **Git Bash** ou no **WSL**.

#### No Insomnia ou ferramentas equivalentes

Todos os exemplos podem ser reproduzidos no [Insomnia](https://insomnia.rest/), no Postman, no Thunder Client (VS Code) ou em ferramentas equivalentes: crie uma requisição com o método e a URL, escolha o corpo **JSON** e cole o conteúdo do `-d`. O Insomnia também importa um comando `curl` colado no campo da URL. Nas rotas protegidas, escolha a aba **Auth → Bearer Token** e cole o token devolvido pelo cadastro ou pelo login.

## Modelo da tarefa

A referência completa das entidades e das regras de negócio (RN01 a RN20) está em [`docs/dominio.md`](docs/dominio.md). Lá também estão as entidades previstas para as próximas etapas (equipes e projetos) e as regras marcadas como futuras.

| Campo | Tipo | Padrão | Observações |
|---|---|---|---|
| `id` | texto (ObjectId) | gerado | Identificador usado nas rotas |
| `codigo` | texto | gerado | Sequencial e legível (`TF-1`, `TF-2`…); nunca é reutilizado, mesmo após exclusões (RN04) |
| `tipo` | texto | `tarefa` | `tarefa`, `bug` ou `chamado` |
| `titulo` | texto | (obrigatório) | De 3 a 120 caracteres; espaços nas pontas são removidos |
| `descricao` | texto | `""` | |
| `projeto` | texto | `null` | Será obrigatório quando os projetos existirem (RN01) |
| `status` | texto | `a-fazer` | `a-fazer`, `em-andamento`, `em-revisao` ou `concluida` |
| `prioridade` | texto | `media` | `baixa`, `media`, `alta` ou `critica` |
| `criadoPor` | id de usuário | usuário do token | Preenchido pelo sistema com o usuário autenticado; não muda depois da criação (RN02). Na resposta, `{ id, nome, email }` |
| `responsaveis` | lista de ids de usuários | `[]` | Só usuários existentes, sem repetição. Na resposta, cada um vem como `{ id, nome, email }` |
| `dataInicio` | data `AAAA-MM-DD` | data da criação, no horário de Brasília | Obrigatória para concluir (RN03, RN14) |
| `dataEntrega` | data `AAAA-MM-DD` | criação + 30 dias, no horário de Brasília | Não pode ser anterior à `dataInicio` (RN03, RN05) |
| `pontos` | número | `null` | ≥ 0, até duas casas decimais; armazenado em centésimos (2,5 → `250`) e convertido na entrada e na saída (RN12, RN13) |
| `vinculadas` | lista de ids de tarefas | `[]` | Só ids de tarefas existentes, sem repetição; não pode conter o próprio `id` (RN10) |
| `solucao` | texto | `""` | Em todos os tipos; obrigatória para concluir, junto com os `pontos` e as datas (RN14) |
| `anexos` | lista | `[]` | Gerenciada pelas [rotas de anexos](#anexos-tarefasidanexos); cada item traz `id`, `nomeOriginal`, `tipo`, `tamanho`, `enviadoPor` e `enviadoEm` (RN19, RN20) |
| `concluidaEm` | data e hora | `null` | Preenchido pelo sistema ao concluir e apagado ao reabrir (RN15) |
| `criadoEm`, `atualizadoEm` | data e hora | gerados | Mantidos pelo Mongoose |

Os campos que o cliente pode enviar são: `tipo`, `titulo`, `descricao`, `projeto`, `status`, `prioridade`, `responsaveis`, `dataInicio`, `dataEntrega`, `pontos`, `vinculadas` e `solucao`. Os demais são controlados pelo sistema.

## Arquitetura

O código segue uma arquitetura em camadas: cada camada conhece só a seguinte. Caminho de uma requisição, por exemplo `POST /tarefas`:

```mermaid
flowchart LR
    C([Cliente]) --> M["Middlewares<br/>logger · express.json"]
    M --> A["autenticar<br/>(token JWT)"]
    A --> R["Rotas<br/>tarefasRoutes"]
    R --> V["validarTarefa<br/>(POST e PUT)"]
    V --> CT["Controller<br/>tarefasController"]
    CT --> S["Service<br/>tarefasService<br/>(regras de negócio)"]
    S --> RP["Repository<br/>tarefasMongoRepository"]
    RP --> MD["Models<br/>Tarefa · Contador"]
    MD --> DB[(MongoDB)]
    S -. "AppError" .-> E["tratarErros"]
    E -. "JSON { erro }" .-> C
```

Em texto: `Cliente → logger → express.json → autenticar → router /tarefas → validarTarefa → controller → service → repository → model (Mongoose) → MongoDB`. A resposta volta pelo mesmo caminho. Qualquer erro lançado no meio cai no middleware `tratarErros`, que o converte em JSON com o código HTTP adequado; uma rota que não existe cai no `rotaNaoEncontrada` (404). O `autenticar` confere o token e guarda o id do usuário em `req.usuarioId`, que o controller repassa ao service; sem token válido, a requisição para ali com `401`.

| Pasta / arquivo | Papel |
|---|---|
| `src/server.js` | Ponto de entrada: confere o `JWT_SECRET`, conecta ao banco (com *top-level await*) e só então liga o servidor |
| `src/app.js` | Monta o Express: middlewares, página inicial, `/health`, `/auth`, rotas protegidas de `/tarefas` e `/usuarios`, 404 e tratamento de erros, nessa ordem |
| `src/config/` | `env.js` lê as variáveis de ambiente; `database.js` faz a conexão com novas tentativas e informa o estado do banco; `swagger.js` monta a documentação OpenAPI |
| `src/constants/` | Valores de domínio compartilhados: tipos, status, prioridades, limites do título e da senha e formatos de data e de e-mail |
| `src/middlewares/` | `logger` (registra cada requisição), `autenticar` (exige o token JWT), `validarTarefa`, `validarUsuario` e `validarLogin` (formato da entrada), `receberAnexos` (Multer: arquivos, tipos e tamanhos), `rotaNaoEncontrada` (404) e `tratarErros` (erros em JSON, inclusive os do Mongoose e o `409` de valor duplicado) |
| `src/routes/` | `express.Router` com as rotas de `/auth`, `/tarefas` e `/usuarios` |
| `src/controllers/` | Traduz entre HTTP e o service: lê `params`, `body` e o usuário autenticado e escolhe o código da resposta |
| `src/services/` | Regras de negócio (RN01 a RN20): valores padrão, validações, pontos em centésimos, conclusão (campos obrigatórios e responsável automático), criador e responsáveis existentes, e-mail único, cada usuário só altera o próprio cadastro. `authService` cuida do cadastro e do login (*hash* com bcrypt) |
| `src/repositories/` | Acesso aos dados, inclusive o `populate` dos usuários. `tarefasMongoRepository.js` e `usuariosMongoRepository.js` são os usados; `arquivosGridfsRepository.js` guarda o conteúdo dos anexos no GridFS. `tarefasMemoryRepository.js` é a implementação em memória da entrega 2, mantida de propósito para testes futuros; os dois têm a mesma interface |
| `src/models/` | Schemas do Mongoose, com validações e mensagens em português: `Tarefa` (com a referência `criadoPor` e índice), `Usuario` (e-mail único e senha guardada como *hash*, fora das consultas por padrão) e `Contador` (gera o código sequencial `TF-n`) |
| `src/utils/` | `AppError` (erro com código HTTP, lançado pelo service) e `token.js` (gera e confere os tokens JWT) |
| `src/tests/` | Testes de integração (Jest e Supertest) e os ajudantes deles |
| `src/pages/` | HTML da página inicial |
| `docs/dominio.md` | Documentação do domínio: entidades, relacionamentos e regras de negócio |

## Visualizando os dados no MongoDB

Com o projeto rodando, o MongoDB fica acessível na máquina pela porta `27017`. O banco se chama `taskflow` e tem as coleções `tarefas`, `usuarios`, `contadores` (o último código `TF-n` gerado) e, para os anexos, `anexos.files` e `anexos.chunks` (GridFS).

### MongoDB Compass

1. Instale o [MongoDB Compass](https://www.mongodb.com/products/tools/compass).
2. Clique em **Add new connection**, use a URI `mongodb://localhost:27017` e clique em **Connect**. Não há usuário nem senha.
3. Abra o banco **`taskflow`** e a coleção **`tarefas`**.

Os pontos aparecem em centésimos (`250` para 2,5 pontos), como define a RN13; a API faz a conversão.

### Pelo terminal, com `mongosh`

O `mongosh` já vem dentro do container do MongoDB, então não é preciso instalar nada:

```sh
docker compose exec mongo mongosh taskflow
```

Dentro do shell:

```js
db.tarefas.find()                                   // todas as tarefas
db.tarefas.find({ status: "concluida" })            // filtrar
db.tarefas.countDocuments()                         // quantidade
db.contadores.find()                                // último código gerado
exit
```

Ou um comando único, sem entrar no shell:

```sh
docker compose exec mongo mongosh taskflow --quiet --eval "db.tarefas.find().toArray()"
```

## Solução de problemas

O primeiro passo em qualquer problema é olhar o `/health` e os logs: `docker compose logs api` e `docker compose logs mongo`.

### Docker Desktop fechado

Mensagens como `Cannot connect to the Docker daemon`, `error during connect` ou `open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified` indicam que o Docker não está em execução. Abra o Docker Desktop, espere ele mostrar que está rodando (*Engine running*) e repita o comando. No Linux, inicie o serviço com `sudo systemctl start docker`.

### `env file ... .env not found`

O `.env` não foi criado. Volte ao [passo 2](#passo-a-passo).

### `[BOOT] A variável JWT_SECRET não está definida.`

A API encerra logo ao subir, de propósito, quando não há `JWT_SECRET`. Confira se o `.env` tem a linha `JWT_SECRET=...` (um `.env` criado antes da entrega 5 não tem: copie as linhas novas do [`.env.example`](.env.example)). No Docker, recrie o container depois de alterar o `.env`: `docker compose up -d`.

### `401` nas rotas de tarefas e usuários

As rotas de `/tarefas` e `/usuarios` exigem o cabeçalho `Authorization: Bearer <token>`. Confira se o token foi colado inteiro, sem aspas, e se não expirou (vale 1 hora); para obter outro, faça login em `/auth/login`. Um token também deixa de valer se o `JWT_SECRET` mudar.

### Porta 3000 ou 27017 ocupada

O erro `Bind for 0.0.0.0:3000 failed: port is already allocated` (ou `ports are not available`) significa que outro programa já usa a porta. Exemplos comuns: outra API rodando com `npm run dev`, outro projeto em Docker ou um **MongoDB instalado localmente** (na 27017).

Para descobrir quem está usando a porta:

```sh
# Windows (PowerShell ou cmd)
netstat -ano | findstr :3000

# Linux / macOS
lsof -i :3000
```

Encerre o programa que ocupa a porta (`docker ps` lista os containers em execução) ou troque a porta da máquina no `docker-compose.yml`, alterando só o número da esquerda: `"3001:3000"` para a API ou `"127.0.0.1:27018:27017"` para o banco. Se trocar a do banco, conecte o Compass em `mongodb://localhost:27018`.

Atenção: com um MongoDB local instalado e ativo na 27017, o Compass pode se conectar a ele em vez de ao container, e as tarefas da API não aparecem. Pare o serviço local ou use outra porta.

### API sem conexão com o banco

Sintomas: o `/health` responde `503` com `"mongo": "desconectado"`, as rotas de `/tarefas` demoram cerca de 10 s e respondem `500`, ou o log mostra `[MONGO] Tentativa N falhou`.

- Confira se o banco está de pé: `docker compose ps` deve mostrar `taskflow-mongo` como `healthy`. Se não estiver, rode `docker compose up -d` e veja `docker compose logs mongo`.
- Em desenvolvimento, a API continua tentando sozinha a cada 3 s e conecta assim que o banco voltar; não é preciso reiniciá-la.
- Rodando fora do Docker, confira se o MongoDB foi iniciado (`docker compose up -d mongo`) e se o `MONGODB_URI` do `.env` usa `localhost`.

### `localhost` dentro e fora do container

Cada container tem a própria rede: dentro do container da API, `localhost` é o próprio container, não a sua máquina nem o container do banco.

| De onde parte a conexão | Endereço do MongoDB |
|---|---|
| API rodando no container (`docker compose up`) | `mongodb://mongo:27017/taskflow` (o nome do serviço no Compose) |
| API rodando na máquina (`npm run dev`) | `mongodb://localhost:27017/taskflow` |
| Compass ou `mongosh` instalados na máquina | `mongodb://localhost:27017` |

Por isso o `docker-compose.yml` substitui o `MONGODB_URI` do `.env` pelo endereço com `mongo`. Do navegador, a API é sempre acessada em `http://localhost:3000`, porque essa porta é publicada para a máquina.

### Acentos trocados por `�` ao criar tarefas pelo terminal do Windows

Alguns terminais do Windows não enviam o corpo em UTF-8. Use o exemplo com `Invoke-RestMethod` e `UTF8.GetBytes` da seção [No Windows PowerShell](#no-windows-powershell) ou envie o corpo a partir de um arquivo salvo em UTF-8: `curl ... --data-binary @tarefa.json`.

### E-mails não chegam ao Mailtrap

Confira no log da API (`docker compose logs api`):

- `[EMAIL] SMTP não configurado` → o `SMTP_HOST` do `.env` está vazio. Preencha as credenciais e rode `docker compose up -d`.
- `[EMAIL] Falha ao enviar ... Invalid login` → usuário ou senha do Mailtrap errados.
- `[EMAIL] Falha ao enviar ... ETIMEDOUT` → a porta está bloqueada pela rede; tente `SMTP_PORT=587`.
- `[EMAIL] Falha ao enviar ... 550 5.7.0 Too many emails per second` → envios seguidos demais para o plano do Mailtrap; aumente o `EMAIL_INTERVALO_MS` (`10000` funciona no plano gratuito).

### Alterações no código não aparecem

Alterações em `src/` reiniciam a API sozinhas; confira em `docker compose logs -f api`. Se o recarregamento não acontecer (algumas montagens de pasta do Windows não avisam o container sobre arquivos alterados), rode `docker compose restart api`. Se mudou o `package.json`, reconstrua: `docker compose up --build -d`.

## Registro de entregas

| Entrega | Tema | Situação |
|---|---|---|
| 1 | Ambiente com Docker, página inicial e `/health` | ✅ Entregue |
| 2 | `express.Router` e middlewares de validação | ✅ Entregue |
| 3 | CRUD de tarefas com MongoDB | ✅ Entregue |
| 4 | Validações nos models, usuários e relação com as tarefas | ✅ Entregue |
| 5 | Autenticação e segurança com JWT | ✅ Entregue |
| 6 | Upload de arquivos com Multer | ✅ Entregue |
| 7 | Documentação e testes | ✅ Entregue |
| 8 | Envio de e-mails e tratamento de erros | ✅ Entregue |
| 9 | Publicação na nuvem (MongoDB Atlas e Render) | ✅ Concluída nesta versão |

### Entrega 1: ambiente com Docker, página inicial e `/health`

- Projeto Node.js criado do zero, com ES Modules.
- Ambiente em Docker com dois serviços no Compose: a API, construída a partir de um `Dockerfile` próprio, e o MongoDB oficial, com volume nomeado.
- Página inicial com o nome do aluno ("API do Felipe"), substituída na entrega 3 pelo texto "API Gerenciador de Tarefas".
- Rota `/health` com a versão do Node, o tempo de execução e o estado da conexão com o MongoDB.
- Configuração por variáveis de ambiente, com o `.env.example` como modelo.

### Entrega 2: `express.Router` e middlewares de validação

- Código reorganizado em camadas: `app.js` separado do `server.js`, configuração em `config/`, rotas, controllers, services e repositories.
- Rotas de `/tarefas` com `express.Router`.
- Middlewares de log, validação de entrada (`validarTarefa`), rota não encontrada (404) e tratamento de erros em JSON.
- CRUD de tarefas com armazenamento em memória (`tarefasMemoryRepository.js`).
- Documentação do domínio em [`docs/dominio.md`](docs/dominio.md), com as regras de negócio numeradas.
- Rotas testadas no Insomnia.

### Entrega 3: CRUD de tarefas com MongoDB

- CRUD completo gravando no MongoDB com Mongoose (`tarefasMongoRepository.js`), sem alterar rotas, controllers nem services.
- Schemas `Tarefa` e `Contador`; o contador gera o código sequencial `TF-n`, que nunca se repete.
- Regras de negócio aplicadas no service: valores padrão, datas, pontos em centésimos, vínculos, conclusão de chamados.
- Página inicial com o texto "API Gerenciador de Tarefas".
- Registros conferidos no MongoDB Compass.
- Revisão geral do código: erros de validação do Mongoose respondidos com 400, rejeição de datas inexistentes, healthcheck do MongoDB no Compose e novas tentativas de conexão conforme o ambiente.
- Melhorias: `PUT` com semântica de substituição (diferente do `PATCH`), `/health` com `503` quando o banco está desconectado, validação dos ids de `vinculadas`, data de entrega padrão no horário de Brasília, `404` para uma tarefa excluída durante a atualização, imagem do Node com versão fixa (`node:26-alpine`) e a porta do MongoDB publicada só para a própria máquina (`127.0.0.1`).
- [`docs/dominio.md`](docs/dominio.md) atualizado: as regras que dependem de usuários, equipes e projetos (RN01 quanto ao projeto, RN06 a RN09) estão marcadas como **(futuro)**.

### Entrega 4: validações nos models, usuários e relação com as tarefas

- Validações no schema `Tarefa` com mensagens em português (título de 3 a 120 caracteres, enums, formato das datas, pontos inteiros em centésimos); o `tratarErros` devolve a mensagem de cada campo em `campos`.
- Model `Usuario` (`nome`, `email` único, guardado em minúsculas, com formato validado) e CRUD completo em `/usuarios`, com as mesmas camadas das tarefas.
- Relação 1-para-muitos: `criadoPor` obrigatório na tarefa, com índice, que não muda depois da criação (RN02 parcial); relação muitos-para-muitos: `responsaveis` referenciando `Usuario`.
- `populate` nas respostas (nome e e-mail do criador e dos responsáveis) e a rota `GET /tarefas/usuario/:usuarioId`.
- `409` para e-mail repetido e para a exclusão de um usuário que tem tarefas (RN16).
- Tarefas antigas migradas com `mongosh` para ter um criador; datas vazias (`""`) vindas de formulários contam como não informadas.

### Entrega 5: autenticação e segurança com JWT

- Campo `senha` no model `Usuario`, guardado só como *hash* (bcryptjs, custo 10) e com `select: false`, para nunca sair nas consultas nem nas respostas.
- Rotas públicas `POST /auth/registro` e `POST /auth/login`, que devolvem `{ token, usuario }`; o login responde com a mesma mensagem para e-mail inexistente e senha errada. O `POST /usuarios` foi substituído pelo cadastro.
- Middleware `autenticar`: exige `Authorization: Bearer <token>` em `/tarefas` e `/usuarios` e responde `401` para token ausente, inválido ou expirado.
- `criadoPor` preenchido a partir do token (RN02 completa) e nova regra RN17: cada usuário só altera ou exclui o próprio cadastro (`403`).
- `JWT_SECRET` e `JWT_EXPIRA` no `.env`; o `.env.example` traz só um marcador, e a API não sobe sem o segredo.

### Integração com o frontend

- O [frontend em Vue](https://github.com/philoDu/ProjetoFinal_Modulo4) passou a consumir esta API com o Axios, no lugar do `localStorage`: cadastro, login, quadro, criação, edição e exclusão de tarefas.
- CORS liberado só para os endereços de `CORS_ORIGENS`.
- Ajustes vindos dos testes de usuário: data de início padrão (RN03), conclusão exige solução, pontos e datas (RN14) e atribui quem concluiu se não houver responsável (RN18).

### Entrega 6: upload de arquivos com Multer

- Campo `anexos` no model `Tarefa` (subdocumentos com nome, tipo, tamanho, quem enviou e quando).
- Rotas de upload de **um** arquivo (`POST /tarefas/:id/anexo`) e de **vários** (`POST /tarefas/:id/anexos`), mais download e remoção de um anexo.
- Multer com limites de tamanho, quantidade e tipo (RN19) e erros em português no `tratarErros`.
- Arquivos no GridFS do MongoDB, no lugar da pasta `uploads/` com `express.static`, para não se perderem no disco temporário do Render; apagados junto com a tarefa (RN20).
- No frontend: anexos escolhidos e removidos na tela de edição (aplicados ao salvar) e baixados na tela de detalhes.

### Entrega 7: documentação e testes

- Swagger UI em `/docs` (e o JSON OpenAPI em `/docs.json`), com o botão **Authorize** para o token JWT e URL relativa, que serve no local e no Render.
- Comentários JSDoc `@openapi` em todas as 20 rotas, com modelos de dados reutilizáveis (`Tarefa`, `Usuario`, `Anexo`, `Erro`...).
- 29 testes de integração com Jest e Supertest, num banco separado (`taskflow_test`), cobrindo autenticação, as regras de negócio das tarefas, os anexos e as regras dos usuários. Conferido também que um teste falha quando uma regra é quebrada de propósito (RN17).

### Entrega 8: envio de e-mails e tratamento de erros

- Nodemailer com SMTP configurável (Mailtrap no desenvolvimento): e-mail de **boas-vindas** no cadastro e **aviso de responsável** para quem é atribuído a uma tarefa, com versões em HTML e em texto e conteúdo escapado.
- O envio nunca quebra nem atrasa a requisição (testado com o servidor de e-mail fora do ar: o cadastro respondeu `201` e a falha foi registrada no log); sem SMTP, os e-mails só aparecem no log.
- Fila de envio com intervalo configurável (`EMAIL_INTERVALO_MS`), depois de o teste com o Mailtrap mostrar o limite de frequência do plano gratuito (cerca de um e-mail a cada 10 s).
- Tratamento de erros centralizado revisado: `413` para corpo grande demais, `500` genérico sem detalhes internos, proteção para respostas já iniciadas e registro dos erros fora das requisições (`unhandledRejection` e `uncaughtException`) no `server.js`.
- 6 testes novos (35 no total) para os e-mails e o tratamento de erros.

### Entrega 9: publicação na nuvem (MongoDB Atlas e Render)

- **Banco:** MongoDB Atlas, cluster gratuito (M0) na AWS, região N. Virginia, a mesma da API, para cada consulta ser rápida. O acesso de rede está liberado para `0.0.0.0/0`, porque o Render gratuito não tem IP fixo; a proteção fica no usuário e na senha do banco.
- **API:** *Web Service* no Render ([taskflow-api-rahn.onrender.com](https://taskflow-api-rahn.onrender.com)), publicada a cada push na `main`. Build `npm ci --omit=dev`, start `npm run start`, health check em `/health` e versão do Node definida pelo `engines` do `package.json`.
- **Variáveis no painel do Render:** `NODE_ENV=production`, `MONGODB_URI` (Atlas), `JWT_SECRET` próprio da produção, `JWT_EXPIRA`, `CORS_ORIGENS` e `APP_URL` com o endereço do front. O `.env` não sai do computador.
- **Frontend:** *Static Site* no Render ([taskflow-unf0.onrender.com](https://taskflow-unf0.onrender.com)), com `VITE_API_URL` apontando para a API e uma regra de *rewrite* (`/*` → `/index.html`) para as rotas do Vue funcionarem ao recarregar a página.
- **Dados de demonstração:** o banco novo foi populado com o script `npm run popular` (6 usuários e 14 tarefas). Veja [Dados de demonstração](#dados-de-demonstração).
- **Swagger publicado** sem nenhuma mudança, porque o endereço do servidor na especificação é relativo.
- Conferido no ar: `/health` com o banco conectado, `/docs`, login, listagem, `401` sem token, CORS liberado só para o front e o fluxo completo pelo navegador, inclusive um cadastro novo.

## Próximos passos

### Durante o curso

Seguindo as entregas que forem liberadas:

- **Equipes e projetos:** novas entidades descritas no [`docs/dominio.md`](docs/dominio.md), com o `projeto` obrigatório na tarefa e as equipes calculadas a partir dos responsáveis (RN07 a RN09).
- **Relatórios:** produção por equipe e por usuário (tarefas concluídas e soma dos pontos), com filtro por período.
- **E-mails em produção:** um provedor que entregue e-mails de verdade (o Mailtrap Sandbox só captura), para liberar a confirmação do cadastro e o "esqueci minha senha".
- **Segurança da conta:** troca de senha e limite de tentativas de login.

### Qualidade, ao longo do caminho

- **Mais testes automatizados**, cobrindo os casos de erro restantes.
- **ESLint e Prettier** configurados no backend.

### Depois do curso

- Reescrita de todo o código em inglês.
- Frontend com versões em português e espanhol.
- Modo escuro.

## Autor

**Felipe Duarte**: [github.com/philoDu](https://github.com/philoDu)
