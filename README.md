# StarLink Pay

StarLink Pay is a full-stack digital-goods top-up platform with customer, agent, and administrator experiences. The project combines a React storefront and management UI with an Express API and MySQL persistence.

## Product capabilities

- Customer, agent, and administrator interfaces.
- Product catalog, order creation, and order management.
- Configurable top-up workflows and payment integration, including TRC20 USDT support.
- Invitation, commission, and VIP-level rules.
- Operational dashboards, transaction feeds, and Telegram notifications.

## Technology

| Area | Stack |
| --- | --- |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Recharts |
| Backend | Node.js, Express 5 |
| Data | MySQL, Sequelize |
| Authentication and notifications | JWT, Telegram Bot API |

## Repository layout

```text
.
├── src/                  # React application
│   ├── components/       # Shared UI and dashboard components
│   ├── context/          # Application state
│   ├── pages/            # Customer, agent, and admin pages
│   └── styles/           # Shared styles
├── server/               # Express API and data models
├── public/               # Static assets
├── package.json
└── vite.config.js
```

## Local development

### Prerequisites

- Node.js 18 or later
- MySQL

### Install and start

```bash
npm install
npm run dev
```

The development server exposes the frontend at `http://localhost:5173` and the API at `http://localhost:3000`.

### Configuration

Create a local `.env` file and set the values required by your environment:

```env
DB_NAME=your_database
DB_USER=your_user
DB_PASSWORD=your_password
DB_HOST=127.0.0.1
DB_PORT=3306
SECRET_KEY=replace_with_a_random_secret
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

Keep real credentials and production data out of source control. Payment, notification, and database settings must be configured with your own test environment before running the application.

## AI-assisted development

The initial implementation commit records Claude Haiku 4.5 as a co-author in Git metadata. Subsequent commits document iterative fixes and interface refinements; the repository history provides the change record.

## License

This repository does not currently include a standalone open-source license. Public visibility does not grant permission to reuse or redistribute the code.
