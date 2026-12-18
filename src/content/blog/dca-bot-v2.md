---
title: 'Buying Bitcoin in the Smallest Possible Steps: crypto-dca-bot v2'
description: 'My crypto-dca-bot spreads a budget over a period by buying the smallest order the exchange allows, as often as the budget permits. Version 2 adds a database, a restart-safe schedule, Telegram stats and a Docker image.'
author: 'Tim Neubauer'
date: '2025-11-23'
block: 924848
img: '/blog/dca-bot-v2.webp'
imgAlt: 'Title graphic: "Buying Bitcoin in the smallest possible steps."'
tags: ['bitcoin', 'typescript', 'ccxt', 'docker']
draft: false
---

Dollar-cost averaging means buying a fixed amount at regular intervals, no matter what the price does. Most exchanges offer it as a feature: pick an amount, pick "weekly", done. I wrote my own [crypto-dca-bot](https://github.com/devtimnbr/crypto-dca-bot) in 2023 because I wanted it to work differently, on any exchange, and without the extra fees some exchanges charge for their savings plans.

Last week I finished version 2. This post is about the idea behind the bot and what changed.

## Small Orders Instead of Fixed Dates

A typical savings plan buys 100 € every Monday. My bot turns that around. You give it a budget and a period, for example 1,000 € over 30 days. It then always buys the *smallest order the exchange accepts* and calculates how long to wait so that the budget lasts exactly for the period:

```ts
const orderCost = amount * orderPrice
const nextOrderInMs = Math.round((orderCost * config.dcaDurationInMs) / config.dcaBudget)
```

If the minimum order is 5 €, 1,000 € means 200 orders in 30 days, one every 3.6 hours. Instead of four buys a month, the budget is spread over hundreds of points in time. A bad Monday does not matter anymore, because there is no Monday.

Because the wait time is calculated from the actual cost of each order, the schedule adjusts itself. If one order turns out more expensive than planned, the next one simply comes a little later.

## What Is the Smallest Order?

That sounds simple and was the part that needed the most attention. Every exchange expresses its limits differently. Some have a minimum cost in the quote currency (at least 5 USDT), some a minimum amount in the base currency (at least 0.00001 BTC), some both, and some report neither correctly.

[CCXT](https://github.com/ccxt/ccxt) gives all of them the same interface, but the values still have to be interpreted. The bot goes through a fixed order of preference:

1. a minimum base amount from the config, if set,
2. a minimum quote amount from the config, converted at the current price,
3. the exchange's minimum cost, converted to the base currency and rounded *up* to the market's precision, and at least the minimum amount if the exchange has one,
4. the exchange's minimum amount on its own.

Rounding up is important. If you round 0.0000534 BTC down to five decimals, the order is just below the minimum and the exchange rejects it. And if nothing can be determined, the bot stops with an error and asks for a value in the config instead of guessing.

## What Version 2 Changed

Version 1 was a single `while (true)` loop in one file. It placed a limit order, sent a Telegram message and slept until the next order. It did its job, but it had one real problem: it did not remember anything.

### A Restart No Longer Means an Extra Buy

In v1 the schedule only existed in memory. Every restart, whether a server update, a new image or a crash, meant the bot bought immediately and started the timer from zero. With an order every few hours, that is not a disaster, but it is not what the schedule says.

Version 2 stores every order in SQLite, including the calculated wait time. On start, the bot looks at the last order and decides whether it is time yet:

```ts
public async shouldPlaceOrderNow(): Promise<boolean> {
  const lastOrder = await this.getLastOrder()
  if (!lastOrder) return true

  const nextOrderTime = lastOrder.timestamp + lastOrder.nextOrderInMs
  return nextOrderTime <= Date.now()
}
```

If not, it sleeps for exactly the remaining time. The database lives in `/app/data`, which is mounted as a Docker volume, so it survives a new image.

### Market or Limit Orders

v1 only placed limit orders at the current bid. That is cheaper, but a limit order is not always filled, and the bot then calculated as if it had been. v2 can do both, with market orders as the default. For market orders it uses the filled amount and price reported by the exchange, with a sanity check: if the reported amount is more than ten times what was requested, the bot does not trust it and logs a warning. Not every exchange API reports this correctly.

### Errors Are Handled by Type

The loop catches errors and decides by type how long to wait:

- **Insufficient funds**: send one Telegram message (not one every hour), then check again in an hour.
- **Network errors**: retry in 30 seconds.
- **Read-only database**: wait an hour and say clearly in the log that the file permissions are wrong.
- **Anything else**: five minutes.

### Telegram Got Commands

In v1, Telegram was a one-way channel for "bought X at Y". Since the orders are now in a database, the bot can answer questions: `/balance`, `/status`, `/stats` with average buy price and total cost, `/recent` for the last orders, and `/daily` and `/monthly` summaries.

### A Real Docker Image

GitHub Actions builds the image and publishes it to GitHub's container registry. The Dockerfile is a multi-stage build: TypeScript is compiled in the first stage, and the final image only contains the compiled code, the production dependencies and a `node` user instead of root.

## One Detail I Like

With a small budget and a long period, the wait between two orders can be weeks. JavaScript's `setTimeout` silently fires immediately if the delay is larger than about 24.8 days (2³¹ − 1 milliseconds). That would mean a buy right away instead of in a month. So `sleep` splits long waits into chunks:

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

The repo has a clear disclaimer, and I mean it: this is a tool I built for myself, not financial advice. If you want to try it, start with `SANDBOX=true` on an exchange that offers a test environment, and use an API key that can trade but not withdraw.

What I like most about the approach is how boring it is. The bot buys a little, waits, buys a little, and sends a message now and then. That is exactly what a savings plan should do.
