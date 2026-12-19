---
title: 'Twelve Card Games, One Server: How Filz Keeps Every Player Honest'
description: 'Filz is a browser card table for Mau Mau, Schwimmen, Doppelkopf and more. This is the architecture behind it: pure game rules, a Colyseus room that trusts nothing the client sends, and views that only show you your own cards.'
metaDescription: 'The architecture of Filz, a browser card table with twelve games: pure game rules, a Colyseus server that trusts no client, and private views per player.'
author: 'Tim Neubauer'
date: '2026-12-06'
block: 979007
img: '/blog/multiplayer-card-games-with-colyseus.webp'
imgAlt: 'Title graphic: "Twelve card games, one honest server."'
tags: ['typescript', 'colyseus', 'multiplayer', 'game-dev']
draft: false
---

[Filz](https://filz.ahoiweb.de) started with a simple question: why is there no good way to play Mau Mau with friends in the browser without an app, an account or a pile of ads? It now has twelve games, bots, a leaderboard and a table you can play entirely with the keyboard.

Card games are a good test for multiplayer code because they have *hidden information*. In a shooter you can live with some client-side guessing. In a card game, if a client ever receives another player's hand, someone will eventually open the dev tools and look at it.

The architecture follows from that one rule: **the browser never gets anything it shouldn't see and never decides anything.**

## Three Packages

The repository is a pnpm monorepo with three packages:

- `engine`: the rules of every game as pure TypeScript functions. No network, no timers, no randomness it did not get passed in.
- `server`: a Node.js server with [Colyseus](https://colyseus.io) rooms that hold the game state and talk to the clients.
- `client`: a Svelte 5 app that draws the table with Three.js and sends what the player wants to do.

The engine knows nothing about the other two. That keeps it easy to test: the full Mau Mau rule set can be checked with plain unit tests, without starting a server.

## Every Game Has the Same Shape

Mau Mau, Schwimmen, Doppelkopf and Hearts have very different rules, but the server treats them all the same way. Every game implements one interface:

```ts
export interface GameRules<Config, State, Action, View> {
	initialState(config: Partial<Config>, players: readonly PlayerId[], seed: number): State
	legalActions(state: State, playerId: PlayerId): readonly Action[]
	applyAction(state: State, playerId: PlayerId, action: Action): State
	viewFor(state: State, playerId: PlayerId): View
	isGameOver(state: State): boolean
	scoring(state: State): Readonly<Record<PlayerId, number>>
}
```

These six functions are all the server needs, and each has one job:

- `initialState` deals the cards. The shuffle takes a seed, so a round can be replayed exactly in a test.
- `legalActions` lists every move a player is allowed to make right now.
- `applyAction` returns a new state; it never changes the old one.
- `viewFor` turns the full state into what one player is allowed to see.

Adding a new game means writing these functions and a small room class. The lobby, seats, chat, timers, bots, reconnects and the leaderboard all come from a shared `TurnRoom` base class.

## The Server Only Accepts Moves It Offered

The client does not send "I played the seven of hearts, here is the new state." It sends an *intent*, for example `{ type: 'play', cardId: 'hearts-7' }`. The server compares that intent with the list of legal moves for this player and only applies a move from that list:

```ts
private handleAction(client: Client, payload: unknown) {
	const game = this.game
	const id = client.sessionId
	const action = game !== undefined && this.roundPlayerIds.has(id) && this.seats.get(id)?.connected
		&& this.deadline !== null && Date.now() < this.deadline
		? this.definition.legalActions(game, id).find((candidate) => this.definition.matchesAction(payload, candidate))
		: undefined

	if (game === undefined || action === undefined) {
		client.send('notice', 'This move is not possible right now.')
		return
	}
	this.applyAction(game, id, action)
}
```

`matchesAction` compares the intent with each legal move key by key and requires both to have exactly the same keys. A payload with an extra field does not match anything. Playing out of turn, playing a card you don't have, or playing after your time ran out all end up in the same place: the move is not in the list, so it is not applied.

The rest of the room's message handlers follow the same idea. The client can only *ask*: start a round, add a bot to a seat, change a house rule. The server checks whether that player is allowed to (usually only the table host can) and ignores the message otherwise. Colyseus also limits each client to 24 messages per second.

## Everyone Gets Their Own Snapshot

Colyseus has a built-in state sync that sends a shared state object to all clients. Filz does not use it for the game itself. After every change, the room builds a separate snapshot for each connected client:

```ts
private publish() {
	for (const client of this.synced) this.sendSnapshot(client)
}
```

The game part of each snapshot comes from `viewFor(state, playerId)`. Your view contains your hand and, for everyone else, only the number of cards they hold. Because the client never receives the other hands, there is nothing to find in the dev tools.

Spectators and players who join during a round are a special case. They are not part of the round, so they have no hand of their own. The room gives them an empty hand, no legal moves and only card counts for everyone else. For games where even that would leak too much, every seat outside the round gets a view built specifically for watchers.

## Bots Use the Same Rules

When the host fills empty seats with bots, the bots use the same `legalActions` list as everyone else. A bot picks one of the legal moves, waits about half a second so a human can follow what happened, and sends it through the same code path. A bot cannot cheat because there is no separate path for bots.

The same mechanism handles timeouts and disconnects. If a player's turn timer runs out, the server makes a move for them from the legal list. If someone's connection drops, their seat stays reserved for 60 seconds while Colyseus waits for a reconnect. If they leave for good during a round, a bot takes over the seat so the others can finish.

## What I Would Do the Same Way Again

Keeping the rules pure was the most important decision. It made twelve games manageable for one person, because every rule bug can be reproduced in a unit test with a fixed seed, without a browser or a network.

Second: never trust the client, even when it is your own code. In a card game that is less about security and more about fairness. If cheating is possible, someone will do it eventually, and with friends playing for fun, nobody should have to wonder whether the others can see their cards.

If you want to try it, [open a table](https://filz.ahoiweb.de) and send the link to someone. Bots fill the empty seats.
