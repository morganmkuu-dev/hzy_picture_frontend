

# hzy-picture-frontend

A modern picture management frontend application built with Vue 3, Vite, and Ant Design Vue.

## Features

- 🖼️ **Picture Management** - Upload, view, and manage your pictures with ease
- 🎨 **Modern UI** - Clean and intuitive user interface using Ant Design Vue
- ⚡ **Fast Development** - Powered by Vite for lightning-fast development experience
- 🔒 **Type Safety** - Full TypeScript support for robust code quality
- 📱 **Responsive Design** - Works seamlessly on desktop and mobile devices

## Tech Stack

- **Framework**: Vue 3 (Composition API)
- **Build Tool**: Vite
- **UI Library**: Ant Design Vue
- **Language**: TypeScript
- **Code Quality**: ESLint + Prettier

## Recommended IDE Setup

[VSCode](https://code.visualstudio.com/) + [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize Configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

### Lint with [ESLint](https://eslint.org/)

```sh
npm run lint
```

## Project Structure

```
hzy-picture-frontend/
├── src/                 # Source code
├── public/             # Static assets
├── index.html          # Entry HTML file
├── package.json         # Project dependencies
├── vite.config.ts      # Vite configuration
├── tsconfig.json       # TypeScript configuration
├── eslint.config.js    # ESLint configuration
└── README.md           # Project documentation
```

## License

MIT License - feel free to use this project for your own purposes.