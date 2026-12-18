---
title: 'A Contact Form Without a Form Service: Cloudflare Workers, JMAP and No JavaScript Required'
description: 'How the contact form on ahoiweb.de sends mail from a Cloudflare Worker through my own mail server: origin checks, honeypot, rate limits, and a form that still works with JavaScript turned off.'
metaTitle: 'Contact Form Without a Form Service: Cloudflare Workers + JMAP'
metaDescription: 'A contact form that sends mail from a Cloudflare Worker through my own mail server via JMAP: origin checks, honeypot, rate limits, no JavaScript needed.'
author: 'Tim Neubauer'
date: '2026-11-08'
block: 975056
img: '/blog/contact-form-without-a-form-service.webp'
imgAlt: 'Title graphic: "A contact form without a form service."'
tags: ['cloudflare', 'astro', 'email', 'security']
draft: false
---

Every small business website needs a contact form, and most of them send it through a third-party form service. That is quick to set up, but it adds another company that gets to see your visitors' messages, and usually another script in the browser.

For [Ahoi Web](https://ahoiweb.de) I wanted the form to go straight from the website to my own mail server. The site already runs on Cloudflare Workers, so the obvious place for the handler was a single Astro endpoint:

```ts
// src/pages/api/contact.ts
import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { handleContact, type ContactEnv } from '../../server/contact'

export const prerender = false
export const ALL: APIRoute = ({ request }) => handleContact(request, env as ContactEnv)
```

Everything else on the site is prerendered. This is the only route that runs on request.

## Why JMAP Instead of SMTP

Workers can open TCP sockets these days, but SMTP from a Worker still means dealing with STARTTLS, connection handling and a protocol from 1982. My mail server, Stalwart, also speaks [JMAP](https://jmap.io/spec/rfc8621/): JSON over HTTPS. For a Worker, sending mail is then just two `fetch` calls.

The handler first loads the JMAP session, then sends one batched request that creates the message and submits it:

```ts
const result = await call([
	['Email/set', { accountId, create: { message: {
		mailboxIds: { [drafts.id]: true },
		from: [{ email: env.MAIL_FROM }],
		to: [{ email: env.MAIL_TO }],
		replyTo: [{ email: fields.email, name: fields.name }],
		subject: 'New enquiry',
		textBody: [{ partId: 'text', type: 'text/plain' }],
		bodyValues: { text: { value } },
	} } }, 'create'],
	['EmailSubmission/set', {
		accountId,
		create: { send: { identityId: identity.id, emailId: '#message' } },
		onSuccessUpdateEmail: { '#send': { mailboxIds: { [sent.id]: true } } },
	}, 'submit'],
])
```

`#message` points back to the email created in the same request, so creating and sending happen in one round trip. After a successful submission the message moves from Drafts to Sent.

Two details matter here:

- **From is always my own address.** The visitor's address goes into `Reply-To`. If you put a stranger's address in `From`, you are pretending to send mail for their domain, and SPF and DMARC will treat it as spoofing.
- **HTTP 200 does not mean it worked.** JMAP returns 200 for the whole batch even if one method inside it fails. The handler only reports success if the response contains a created submission ID.

The account the website logs in with is its own mailbox with an app password. It is not my personal account and not an admin account. If the password leaks, I revoke one app password and nothing else is affected.

## Checks Before Anything Gets Sent

The order of the checks is deliberate. The cheap checks run first. Only a request that passes all of them reaches the mail server.

1. **Method and origin.** Only `POST`, and the `Origin` header must match the site. A request with `Sec-Fetch-Site: cross-site` is rejected. That stops other pages from submitting the form on a visitor's behalf.
2. **Content type.** Only `application/x-www-form-urlencoded`, which is what a plain HTML form sends.
3. **Rate limits.** Two Cloudflare rate-limit bindings: 5 requests per minute per IP and 30 per minute overall. The second one caps the damage if someone rotates IPs.
4. **Body size.** The body is read as a stream and the request is aborted after 64 KB, before the whole body has been read.
5. **Honeypot.** A visually hidden field that people never fill in. If it has a value, the handler returns the normal success message and sends nothing. A bot that gets an error might try again; a bot that gets "thanks" moves on.
6. **Field validation.** Length limits per field, no control characters in single-line fields, a valid email address. This also prevents header injection, since a line break in the name field could otherwise add headers.

Configuration problems fail closed. If a secret or one of the rate-limit bindings is missing, the endpoint answers 503 and sends nothing, instead of running without protection.

## It Works Without JavaScript

The form is an ordinary `<form method="post" action="/api/contact">`. Without JavaScript the browser posts it and the endpoint answers with a small standalone HTML page. With JavaScript, a script sends the same request with `Accept: application/json`, gets JSON back, and shows the result inline.

The same handler serves both cases:

```ts
if (request.headers.get('Accept')?.includes('application/json')) {
	return Response.json({ ok: status === 200, message }, { status, headers })
}
return new Response(htmlPage(status, message), { status, headers: htmlHeaders })
```

The HTML response contains only fixed strings from the server and never repeats what the visitor typed, so there is nothing to escape and nothing to inject. It also has its own strict `Content-Security-Policy`.

If sending fails, the script keeps the visitor's input and re-enables the button. Nobody should have to write their message twice.

## No Automatic Retries

The whole JMAP exchange shares one 15-second timeout, and there are no automatic retries. That sounds less robust, but a timeout does not tell you whether the server accepted the message. A retry could send it twice. The visitor sees an error and can decide for themselves; I would rather get one message too few than the same one three times.

For the same reason, the success message says the message was *accepted for delivery*, not that it was delivered. That is all the website can know.

## Was It Worth It?

Compared to a form service, this takes longer to set up. In return, messages only pass through infrastructure I run, the browser loads no third-party script, the form works with JavaScript disabled, and the whole handler is about 130 lines of TypeScript with its own tests.

For a portfolio site a form service is fine. For client sites that I host and maintain myself, I now prefer this setup.
