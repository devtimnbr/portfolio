---
title: 'A Soft Relaunch: What Changed on This Site, and What Stayed'
description: 'New design, new projects, eight new posts, and a contact form that works again. A walk through the relaunch of timneubauer.dev, from the red build that started it to the terminal in the hero.'
metaDescription: 'What changed in the relaunch of timneubauer.dev: a new design, new projects, eight new posts and a contact form that works again. With a before/after slider.'
author: 'Tim Neubauer'
date: '2026-12-18'
block: 980694
img: '/blog/soft-relaunch.webp'
imgAlt: 'Title graphic: "A soft relaunch: new look, same URLs."'
tags: ['astro', 'cloudflare', 'design']
draft: false
---

Until this relaunch, this site said I was 25, lived in Potsdam and Greifswald, and had last written something in July 2023. None of that was true anymore. The newest project on it was a Bitcoin essay I wrote for CS50, and the contact form at the bottom was quietly failing.

This post covers what changed in the relaunch, and why I call it a soft one.

## How It Started: Two Things That Broke Quietly

Neither problem showed up on the live site. That was the trouble.

**The build.** The last deployment on Cloudflare Pages had failed, because `.nvmrc` still pinned Node 18 and the build image no longer worked with it. The old version stayed online, so nobody noticed. I wrote about that fix, and the upgrade from Astro 4 to Astro 7 that came after it, in [Three Major Versions Later](/blog/astro-4-to-7/).

**The contact form.** It posted to a small Worker of mine that relayed mail through the free MailChannels API. That API now answers `401`, so messages sent through the form never arrived. If you wrote to me that way and never heard back, this is why. Please try again.

Once I was fixing the foundation anyway, the content on top of it was the next obvious problem.

## Who I Am Now

The old hero was a block of JavaScript variables: `let age = 25`, `let location = "Potsdam & Greifswald, Germany"`. The age was out of date by now, and so was the second city.

The new one says what I actually do: I build websites, web apps and APIs, and I keep them running. I'm a senior full-stack engineer in Greifswald, self-taught and trained at an agency, and I work with clients through my own studio, [Ahoi Web](https://ahoiweb.de). The code-style profile is still there, as a `tim.ts` file next to the headline, but it is now an object that `satisfies Engineer` instead of a list of loose variables.

## Projects: Fewer Cards, More Recent Work

The old site showed six project cards with equal weight. Four of them were small tools.

Now there are four featured projects:

- **Ahoi Web**, my studio, and the website for it.
- **Filz**, a card table in the browser with twelve games and a server that checks every move. The architecture is in [Twelve Card Games, One Server](/blog/multiplayer-card-games-with-colyseus/).
- **COINFEEDPRO**, rebuilt from Python and Flask to Astro, Cloudflare Workers and D1.
- **Bitcoin Is Complex**, relaunched from Astro 3 to Astro 7 with a new design and tighter chapters.

The smaller tools (siom, cloudflare-formdata-mailer, race-fuel-calculator and crypto-dca-bot) are still open source. They moved into a compact list below the featured projects, without screenshots.

## Writing: From Four Posts to Thirteen

The old blog had four posts, all from 2023. Counting this one, it now has thirteen. The new ones cover the projects above and the setup I work with every day:

- [A Server That Forgets Everything on Reboot](/blog/one-flake-for-server-and-mac/): NixOS with flakes, impermanence and sops.
- [My Editor as a Nix Flake](/blog/neovim-as-a-nix-flake/): Neovim with NixVim, started on any machine with one command.
- [A Contact Form Without a Form Service](/blog/contact-form-without-a-form-service/): how the Ahoi Web form sends mail from a Worker.
- [crypto-dca-bot](/blog/crypto-dca-bot/), [COINFEEDPRO Under the Hood](/blog/coinfeedpro-under-the-hood/) and [Six Ways to Look at Bitcoin](/blog/bitcoin-is-complex-six-perspectives/): the stories behind older projects.

The blog index is grouped by year, every post has a sticky table of contents, and there is an [RSS feed](/rss.xml). The 2023 posts kept their URLs, so existing links still work. They also got new covers in the same style as the rest.

## The Design: Darker, Calmer, Still Nerdy

My first plan was to keep the old look: navy background, Fira Code everywhere. After the upgrade, it looked dated next to the new content. The new design uses a near-black background, Geist and Geist Mono, Instrument Serif for the occasional italic accent, and one coral accent colour.

Drag the slider to compare the first screen of the old and the new home page:

<figure class="before-after" data-before-after>
<div class="ba-stage">
<img src="/blog/soft-relaunch-after.webp" width="1440" height="900" loading="lazy" alt="The new home page: near-black background, the headline &quot;I build websites, web apps and APIs, and keep them running.&quot; with the last words in coral italics, and a portrait photo on the right." />
<img class="ba-before" src="/blog/soft-relaunch-before.webp" width="1440" height="900" loading="lazy" alt="The old home page: navy background, &quot;Hi all, I am Tim Neubauer&quot; in Fira Code, a block of JavaScript variables with age 25 and the location Potsdam and Greifswald, and a waving cartoon avatar." />
<span class="ba-label ba-label-before">before</span>
<span class="ba-label ba-label-after">after</span>
</div>
<figcaption>Home page at 1440 × 900, before and after the relaunch.</figcaption>
</figure>

I didn't want to lose what made the old site mine, though. So some things stayed, in a new form:

- **Section names in code style.** The navigation still reads `_work`, `_about-me`, `_writing` and `_contact-me`.
- **A terminal in the hero.** It plays a short intro and then accepts input. Type `help` for the list of commands, try `ahoi`, or `sudo hire tim` if you're feeling decisive. There are a few more that `help` doesn't mention.
- **A command palette.** Press <kbd>⌘K</kbd> or <kbd>Ctrl+K</kbd> to jump to sections and posts, open links or copy my email address. On mobile, it is the menu.
- **A status bar in the footer**, like the one in an editor. It shows the branch and commit the page was built from, the Astro version and the local time in Greifswald.

## Under the Hood: One Worker Instead of Pages and a Mailer

The site used to be two things: a static site on Cloudflare Pages and a separate Worker for the contact form. Now it is a single Cloudflare Worker that serves the static files. Only `/api/contact` runs code; every other request goes straight to the assets.

The form sends mail through Cloudflare's Email Service with a `send_email` binding, so there is no third-party mail API left that could start returning `401`. It is rate-limited, has a honeypot field, and still works with JavaScript turned off: without JavaScript, the browser posts the form normally and gets redirected back to it.

Analytics are back too, but only with your consent. A cookie banner from c15t asks first, and Rybbit only loads if you allow statistics. If you change your mind, the "Privacy settings" link in the footer removes it again.

## Why "Soft"

The relaunch didn't change everything at once. The old posts are still here, at their old URLs. The old projects are still listed, just lower down. Before the domain switched over, the new version ran on a separate preview address for a while, so I could click through it before anyone else did.

If something looks broken, or you just want to say hello, the [contact form](/#contact) works again. Or type `contact` in the terminal.
