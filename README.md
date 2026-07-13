# Strike Zone - Multiplayer FPS

Jogo FPS mobile em PvP com backend Node.js + WebSocket, pronto para deploy no Render.com.

## Estrutura do projeto

```
strike-zone-multiplayer/
├── package.json      # dependências (express, ws)
├── server.js         # servidor: serve o jogo + sincroniza jogadores via WebSocket
├── render.yaml        # configuração de deploy automático do Render
├── README.md
└── public/
    └── index.html     # o jogo em si (cliente)
```

## Testar localmente antes de publicar

Você precisa do Node.js instalado (versão 18 ou mais recente).

```bash
cd strike-zone-multiplayer
npm install
npm start
```

Depois abra `http://localhost:3000` no navegador. Para testar o multiplayer, abra a mesma URL em duas abas ou dois dispositivos na mesma rede (use o IP local do seu computador em vez de "localhost" no segundo dispositivo, ex: `http://192.168.0.10:3000`).

## Publicar no Render.com

**Passo 1 — Suba o projeto para o GitHub**
1. Crie um repositório novo no GitHub (pode ser privado).
2. Envie esta pasta inteira (`strike-zone-multiplayer`) para o repositório:
   ```bash
   cd strike-zone-multiplayer
   git init
   git add .
   git commit -m "Strike Zone multiplayer"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/strike-zone-multiplayer.git
   git push -u origin main
   ```

**Passo 2 — Crie o serviço no Render**
1. Acesse [render.com](https://render.com) e faça login (ou crie uma conta gratuita).
2. Clique em **New +** → **Web Service**.
3. Conecte sua conta do GitHub e selecione o repositório que você acabou de criar.
4. O Render vai detectar o arquivo `render.yaml` automaticamente e preencher:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Escolha o plano **Free** (gratuito — o app "dorme" após um tempo sem uso, e demora ~30s para acordar na próxima visita, o que é normal no plano free).
6. Clique em **Create Web Service**.

**Passo 3 — Aguarde o deploy**
O Render vai instalar as dependências e iniciar o servidor automaticamente. Isso leva de 1 a 3 minutos. Quando terminar, você verá uma URL parecida com:

```
https://strike-zone-multiplayer.onrender.com
```

Essa é a URL do seu jogo multiplayer — qualquer pessoa que acessá-la, de qualquer lugar do mundo, vai cair na mesma partida e poder jogar contra os outros que estiverem online no momento.

## Sobre o modo de jogo

Esta versão é **PvP** (jogador contra jogador) — o servidor sincroniza posição, tiros, dano, mortes e reaparecimento de todos os jogadores conectados em tempo real. O modo com zumbis controlados por IA (do jogo single-player anterior) não está nesta versão, porque simular inimigos de forma sincronizada para todos os jogadores exigiria um sistema de servidor bem mais complexo.

## Limitações importantes (para ficar transparente)

- **Sem contas de usuário nem salvamento em nuvem** — os dados existem só enquanto o jogador está conectado.
- **Sem anti-cheat real** — a detecção de acerto (hit) confia parcialmente no cliente; um jogador mal-intencionado poderia trapacear editando o código do navegador. Para produção real isso exigiria validação de tiro no servidor (raycasting server-side).
- **Um único servidor gratuito no Render tem limite de CPU/memória** — funciona bem para um grupo pequeno de amigos (dezenas de jogadores simultâneos), mas não escala para milhares sem migrar para um plano pago e arquitetura de múltiplos servidores/salas.
- **Veículos dirigíveis e inimigos de IA** foram removidos nesta versão multiplayer para manter a sincronização simples e confiável.
