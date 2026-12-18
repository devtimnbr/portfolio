---
title: 'crypto-dca-bot: A Self-Hosted Savings Plan for Bitcoin on Any Exchange'
description: 'A small TypeScript bot that buys Bitcoin (or any other pair) on a schedule, on any exchange CCXT supports. What it does, how it is built, and what version 2 changed.'
author: 'Tim Neubauer'
date: '2025-11-23'
block: 924848
img: '/blog/crypto-dca-bot.webp'
imgAlt: 'Title graphic: "crypto-dca-bot: a self-hosted savings plan."'
tags: ['bitcoin', 'typescript', 'ccxt', 'docker']
draft: false
---

Dollar-cost averaging (DCA) means buying a fixed amount at regular intervals, no matter what the price does. You stop trying to find the right moment and buy a little, again and again.

Most exchanges offer this as a savings plan. I wrote my own [crypto-dca-bot](https://github.com/devtimnbr/crypto-dca-bot) in 2023 anyway, for three reasons. Savings plans often cost extra fees on top of the trading fees. They are only available for some coins and some exchanges. And they decide how the schedule works, not you.

Last week I finished version 2. Time for an overview of the whole project.

## What It Does

The bot runs as a long-running Node.js process. You configure it with a handful of environment variables:

```bash
SANDBOX=false
EXCHANGE_ID=kraken
PAIR=BTC/EUR
DCA_BUDGET=1000
DCA_DURATION_IN_MS=2629800000  # about one month
ORDER_TYPE=market
PUBLIC_KEY=...
PRIVATE_KEY=...
TG_BOT_TOKEN=...               # optional
TG_CHAT_ID=...                 # optional
```

That reads as: spend 1,000 EUR on Bitcoin over the next month on Kraken. The bot works out on its own how often to buy and how much per order. After each purchase it sends a Telegram message with the amount, the price, the current balance and when the remaining budget will run out.

Everything the config needs is in a typed config object, validated with `envalid` at startup. A missing API key, an exchange CCXT does not know or an unknown order type stops the bot before it talks to an exchange.

## One Interface for Many Exchanges

The exchange is not hard-coded. The bot uses [CCXT](https://github.com/ccxt/ccxt), a library that offers one API for more than a hundred exchanges. `EXCHANGE_ID` is the name of the CCXT class:

```ts
const exchangeClass = ccxt[config.exchangeId as keyof typeof ccxt] as typeof Exchange
this.exchange = new exchangeClass({
	apiKey: config.publicKey,
	secret: config.privateKey,
	enableRateLimit: true,
})

if (config.sandbox) this.exchange.setSandboxMode(true)
```

With `SANDBOX=true` the bot trades against the test environment of the exchange, if there is one. That is how every change gets tested before it touches real money.

The common interface does not make the exchanges the same, though. Each one has its own minimum order size: some in the quote currency (at least 5 EUR), some in the base currency (at least 0.00001 BTC), some both. The bot reads these limits from the market data, rounds up to the precision the market allows, and can be overridden in the config if an exchange reports its limits wrong. If it cannot work out a valid order size, it stops with a clear error instead of guessing.

## How the Schedule Works

The bot places small orders and calculates the pause after each one so that the budget lasts exactly for the configured period:

```ts
const orderCost = amount * orderPrice
const nextOrderInMs = Math.round((orderCost * config.dcaDurationInMs) / config.dcaBudget)
```

The wait is based on what the order actually cost, so the schedule corrects itself. If an order is a little more expensive, the next one comes a little later.

## From One File to Version 2

Version 1 was a single `main.ts` with a `while (true)` loop: fetch the price, place a limit order, send a Telegram message, sleep. It did its job, but it had real gaps.

### The bot remembers

In v1 the schedule only existed in memory. Every restart, for example a server update or a new image, meant an immediate buy and a fresh timer. Version 2 stores every order in SQLite, including the planned pause. On start, the bot checks the last order and only buys if the next order is actually due:

```ts
public async shouldPlaceOrderNow(): Promise<boolean> {
	const lastOrder = await this.getLastOrder()
	if (!lastOrder) return true

	return lastOrder.timestamp + lastOrder.nextOrderInMs <= Date.now()
}
```

### Clear structure

The single file became a few small services, each with one job:

- `TradingService` talks to the exchange through CCXT: markets, prices, orders, balances.
- `DatabaseService` stores orders and answers "when is the next one due?".
- `StatisticsService` calculates totals, average buy price and daily or monthly summaries from the stored orders.
- `NotificationService` handles Telegram, and `NotificationFormattingService` turns numbers into readable messages.
- `DCABot` holds the main loop and connects everything.

That made the next features easy to add, because each one has an obvious place.

### Market or limit orders

v1 only placed limit orders at the current bid. They are cheaper, but they are not always filled, and v1 counted them as filled anyway. v2 supports both and uses market orders by default. For market orders it takes the filled amount and price from the exchange, with a sanity check, because not every exchange reports these values correctly.

### Errors are handled by type

The loop catches every error and decides how long to wait:

- **Insufficient funds**: one Telegram message, not one every hour, then check again in an hour.
- **Network error**: retry in 30 seconds.
- **Read-only database**: a clear log message about file permissions, then wait an hour.
- **Anything else**: try again in five minutes.

### Telegram answers questions

Since the orders are in a database, Telegram is no longer only a one-way notification channel. The bot answers `/balance`, `/status`, `/stats` (total cost, amount bought, average price), `/recent`, `/daily` for the last seven days and `/monthly`.

## Running It

The bot comes as a Docker image. GitHub Actions builds it on every push to `main` and publishes it to GitHub's container registry. The Dockerfile is a multi-stage build: TypeScript is compiled in the first stage, and the final image only contains the compiled code, production dependencies and a non-root `node` user.

With Docker Compose, the setup is an `.env` file and a volume for the database:

```yaml
services:
  crypto-dca-bot:
    build: .
    init: true
    restart: unless-stopped
    env_file:
      - .env
    volumes:
      - dca-bot-data:/app/data
```

The volume is important. Without it, the database disappears with the container, and with it the schedule.

## A Small Trap: setTimeout

With a small budget over a long period, the pause between two orders can be weeks. JavaScript's `setTimeout` cannot wait longer than 2³¹ − 1 milliseconds, about 24.8 days. Above that, Node.js prints a warning and runs the callback after one millisecond. For this bot that would mean a buy right away instead of in a month.

So `sleep` splits long waits into pieces:

```ts
export function sleep(ms: number): Promise<void> {
	return new Promise<void>((resolve) => {
		if (ms <= 0) resolve()
		else if (ms > 2147483647) setTimeout(() => sleep(ms - 2147483647).then(resolve), 2147483647)
		else setTimeout(resolve, ms)
	})
}
```

## Should You Use It?

The repo has a clear disclaimer, and I mean it: this is a tool I built for myself, not financial advice. If you want to try it, start with `SANDBOX=true`, and give the bot an API key that can trade but cannot withdraw.

What I like most about the project is how boring it is when it works. It buys, waits, buys again, and sends a message now and then. That is exactly what a savings plan should do.
