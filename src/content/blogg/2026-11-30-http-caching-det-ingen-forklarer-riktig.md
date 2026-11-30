---
title: "HTTP-caching: det ingen forklarer riktig"
date: 2026-11-30
category: Ytelse
tags:
  - http
  - caching
  - cache-control
  - ytelse
  - cdn
tldr: "Cache-Control er ikke én header — det er et forhandlingsprotokoll mellom klient, proxy og opprinnelsesserver. De fleste implementasjoner er feil fordi utviklere blander sammen hva som caches, av hvem, og hvor lenge."
lang: nb
draft: false
---

HTTP-caching er blant de mest misforståtte delene av webstacken. Ikke fordi den er kompleks i seg selv, men fordi dokumentasjonen gjerne forenkler bort akkurat de delene som biter deg i produksjon.

## Cache-Control er ikke én ting

De fleste kjenner til `Cache-Control: max-age=3600`. Det betyr at en ressurs kan caches i én time — men av hvem? Det avhenger av konteksten:

- `max-age` alene tillater caching i **både nettleseren og eventuelle mellomproxyer** (CDN, Varnish, o.l.)
- `private` begrenser caching til kun nettleseren — mellomproxyer skal ikke lagre responsen
- `public` gjør det eksplisitt at selv autentiserte responser kan caches av proxyer

Et typisk feilmønster er å sette `max-age=86400` på API-endepunkter som returnerer brukerdata. Nettleseren og CDN-en vil begge cache responsen, og neste bruker som treffer samme CDN-node kan få forrige brukers data. Dette er ikke en teoretisk risiko — det skjer jevnlig i produksjon og oppdages sjelden i staging.

## `no-cache` betyr ikke «ikke cache»

`Cache-Control: no-cache` betyr at ressursen **kan** caches, men at cachen må validere mot serveren før den bruker den lagrede kopien. Det du egentlig vil ha hvis du ikke ønsker caching er `no-store`.

| Direktiv | Hva det faktisk gjør |
|---|---|
| `no-cache` | Cache tillatt, men må revalideres |
| `no-store` | Ikke lagre responsen overhodet |
| `must-revalidate` | Ikke bruk en utgått kopi, selv ved nettverksfeil |
| `stale-while-revalidate` | Server gammel kopi mens ny hentes i bakgrunnen |

`stale-while-revalidate` er spesielt nyttig for statiske ressurser som oppdateres sjelden. Det gir øyeblikkelig responstid for tilbakevendende brukere og asynkron oppdatering. Per 2024 støttes det av alle moderne nettlesere og de fleste CDN-er.

## ETag og revalidering

Når en cache-entry utløper, trenger ikke klienten å laste ned hele responsen på nytt. Hvis serveren inkluderte en `ETag`-header i den opprinnelige responsen, kan klienten sende en betinget forespørsel:

```http
GET /api/produkter HTTP/1.1
If-None-Match: "abc123"
```

Hvis ressursen ikke har endret seg svarer serveren med `304 Not Modified` — uten body. For store JSON-responser kan dette halvere båndbreddebruken for tilbakevendende klienter.

Implementasjonen på serversiden er enkel, men ofte glemt: generer en ETag basert på innholdet (MD5 eller lignende) og sammenlign mot `If-None-Match`-headeren i innkommende forespørsler. Express har ingen innebygd ETag-håndtering for custom ruter — det må implementeres eksplisitt.

## Hva CDN-er faktisk respekterer

Her er det viktig å skille mellom observert og antatt atferd. HTTP-spesifikasjonen sier hva CDN-er *bør* gjøre; faktisk atferd varierer.

Cloudflare ignorerer for eksempel `Cache-Control: private` for statiske assets som matcher visse filendelser, med mindre man eksplisitt overstyrer dette i Page Rules eller Cache Rules. Det er trolig dokumentert, men ikke åpenbart fra Cache-Control-spec alene. Fastly og Varnish følger spec-en tettere, men har egne `Surrogate-Control`-headere som overskriver `Cache-Control` for proxy-lag.

Praktisk implikasjon: test faktisk CDN-atferd i staging med `curl -I` og se på hvilke headere CDN-en sender videre til klienten. Ikke anta at spec-implementasjonen er komplett.

## Versjonering som cache-strategi

For statiske assets (JS, CSS, bilder) er det ryddigere å cache aggressivt og versjonere filnavnet enn å stole på cache-revalidering:

```
/static/app.a3f9c1b2.js → Cache-Control: max-age=31536000, immutable
```

`immutable` er et hint til nettleseren om at filen aldri endres — ingen revalidering, ingen betingede forespørsler. Når du deployer ny kode endres hashen, og brukeren får automatisk ny fil. HTML-filen som lenker til assetene bør derimot ha kort eller ingen cache-tid, slik at nye versjoner oppdages raskt.

Dette mønsteret er standard i Vite, webpack og de fleste moderne byggverktøy, men må konfigureres eksplisitt i serveren som serverer filene.

## Kilder

- [MDN: HTTP caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
- [RFC 9111 — HTTP Caching](https://www.rfc-editor.org/rfc/rfc9111)
- [web.dev: HTTP cache](https://web.dev/articles/http-cache)
- [Cloudflare: Cache-Control directives](https://developers.cloudflare.com/cache/concepts/cache-control/)
- [MDN: stale-while-revalidate](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Cache-Control#stale-while-revalidate)
