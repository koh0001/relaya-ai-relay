# @relaya/web

Kawaii-themed chat interface for Relaya.

## Features

- **Chat Interface** - Message bubbles with timestamps
- **Bot Personalities** - 5 preset bots + custom builder
- **Style Transform** - Messages adapt to bot's speaking style
- **Mobile-First** - Responsive design with safe-area support

## Bot Presets

| Bot | Style | Avatar |
|-----|-------|--------|
| 모치 | Cute | 🐱 |
| 루나 | Friendly | 🌙 |
| 민트 | Tsundere | 🍃 |
| 알프레드 | Butler | 🎩 |
| 써니 | Cute | 🌻 |

## Custom Bot Builder

- 20 avatar emojis
- 6 theme colors
- 5 speaking styles
- Custom name & greeting

## Development

```bash
# Install dependencies
pnpm install

# Development mode
pnpm dev

# Build for production
pnpm build

# Preview production build
pnpm preview
```

## Tech Stack

- React 18
- Vite 5
- TypeScript
- CSS (no framework)

## Architecture

```
src/
├── App.tsx            # Main app component
├── main.tsx           # Entry point
├── context/
│   └── BotContext.tsx # Bot personality state
├── pages/
│   ├── ChatScreen.tsx # Chat interface
│   └── BotSettings.tsx # Bot customization
├── components/
│   ├── ChatHeader.tsx
│   ├── ChatInput.tsx
│   ├── MessageBubble.tsx
│   └── TypingIndicator.tsx
└── styles/
    └── global.css     # Design system
```
