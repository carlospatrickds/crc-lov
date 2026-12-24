# CRC-PE · Painel de estudos

## Publicar no GitHub Pages

1. Extraia o ZIP e envie **o conteúdo** da pasta para um repositório GitHub, na branch `main` ou `master`. Inclua `.github/workflows/pages.yml` (a pasta começa com ponto).
2. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
3. Na aba **Actions**, abra **Publicar Clara no GitHub Pages**. Se não iniciou automaticamente, clique em **Run workflow**.
4. Quando terminar, o endereço aparece em **Settings → Pages** e no resultado da publicação.

O pacote para Pages inclui os quatro PDFs em `pages-public/legislacao`. O comando `bun run build:pages` gera onze páginas estáticas em `dist/client`, sem servidor. A publicação detecta automaticamente o nome do repositório, inclusive repositórios `usuario.github.io`. Para gerar manualmente: `VITE_PAGES_BASE=/nome-do-repositorio/ bun run build:pages`.

Seu progresso fica no navegador e não é enviado ao GitHub. Ao mudar da Lovable para o Pages, exporte seu backup em **Progresso** e importe no novo endereço. Links de aulas e fontes oficiais continuam precisando de internet.

## Desenvolvimento na Lovable

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
