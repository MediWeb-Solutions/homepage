---
title: "Cloudflare gjør nettstedet ditt søkbart for agenter — og sender regningen til deg"
date: 2026-11-30
category: Backend
tags:
  - cloudflare
  - http-query
  - rfc-10008
  - ai-agenter
  - ai-search
  - content-negotiation
tldr: "Én toggle i Cloudflare-dashbordet indekserer innholdet ditt og annonserer et søkeendepunkt i <head>, så agenter kan spørre i stedet for å crawle. Under panseret ligger HTTP QUERY (RFC 10008), et nytt idempotent verb med request body. Det tekniske er elegant — spørsmålet er hvem som betaler når agenter slutter å crawle og begynner å bruke API-et ditt."
lang: nb
draft: false
---

Crawling var alltid en kostnad noen andre tok. En bot henter HTML-en din, betaler for båndbredden, og nettstedet ditt betaler i form av serverressurser. Cloudflare har nå snudd regnestykket: agenten spør API-et ditt i stedet, og du betaler for svaret.

## Hva toggle-en faktisk gjør

Search for Agents er ikke en crawler-funksjon. Når du slår den på for en zone, oppretter Cloudflare en AI Search-instans, indekserer innholdet ditt og eksponerer et søkeendepunkt under ditt eget domene. Ingen kodeendring, ingen Worker å skrive.

Funksjonen bygger videre på *Markdown for Agents*, som konverterer HTML til Markdown i sanntid via content negotiation-headere. Poenget med begge er det samme: agenter trenger ikke lese nettsiden din som en nettleser gjør.

## Discoverability via `<head>`

Det mest interessante designvalget er hvordan en agent finner endepunktet. Cloudflare injiserer metadata i `<head>` på hver side i zonen:

```html
<meta name="agent:instructions" content="Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.">
<meta name="agent:endpoint" content="https://developers.cloudflare.com/.well-known/search?q={query}">
<meta name="agent:method" content="GET">
<meta name="agent:documentation" content="https://developers.cloudflare.com/ai-search/how-to/search-for-agents/">
```

Merk at dette ikke er en standardisert mekanisme slik jeg kan se. Det er en Cloudflare-konvensjon med `agent:`-prefiks, og den hjelper bare agenter som allerede vet å lete etter den. Hvordan dette skalerer på tvers av leverandører er foreløpig uklart — trolig blir det konkurrerende forslag før noe settes i stein.

Selve API-et er enkelt nok:

```bash
$ curl --get "https://developers.cloudflare.com/.well-known/search" \
    --data-urlencode "q=What is the maximum push size for Cloudflare Artifacts?"
```

Svaret er Markdown med score per treff — formatert for å gå rett inn i en agentkontekst, ikke for mennesker.

## HTTP QUERY: det som faktisk er nytt

Den delen av denne lanseringen som betyr mest på sikt, er ikke toggle-en. Det er at Search for Agents støtter **HTTP QUERY**, definert i [RFC 10008](https://www.rfc-editor.org/rfc/rfc10008.html), publisert som Standards Track i juni 2026.

Problemet QUERY løser er gammelt og velkjent: søk vil ha parametere i request body, men `GET` kan ikke bære en body på en måte som er trygg og portabel. Så folk har brukt `POST` — som ifølge HTTP-spesifikasjonen ikke er en trygg metode, ikke er idempotent, og derfor ikke kan repeteres automatisk ved nettverksfeil eller caches av mellomledd.

RFC-en formulerer det slik: en QUERY ber target-prosesseringen av det vedlagte innholdet skje «in a safe and idempotent manner». Det betyr at en klient kan sende forespørselen på nytt etter en timeout uten å bekymre seg for delvise tilstandsendringer. For søk — som per definisjon ikke endrer noe — har vi altså brukt en metode spesifisert for å endre noe, fordi det ikke fantes noe bedre alternativ.

Implementasjonen er i gang. `curl` støtter det, og `undici` gjorde det i [v8.6.0](https://github.com/nodejs/undici/releases/tag/v8.6.0). Nettlesere diskuterer fortsatt — saken ligger i [whatwg/fetch#1938](https://github.com/whatwg/fetch/issues/1938) — så QUERY fra `fetch()` i produksjons-JS er ikke noe du kan regne med i dag.

Syntaksen, med både ren tekst og JSON:

```bash
# Plain text
curl -X QUERY 'https://developers.cloudflare.com/.well-known/search' \
  --data 'What is the maximum payload size per ingestion request in Basin Pipelines?'

# JSON
curl -X QUERY 'https://developers.cloudflare.com/.well-known/search' \
  --header 'Content-Type: application/json' \
  --data '{"q":"How many bulk import requests per minute does Email Service allow?"}'
```

## Regningen

Her blir det interessant. Cloudflares egen bloggpost sier at bruken følger AI Search-prisingen: *ingesting content*, *storing the index's content* og *serving queries*. Dette trekkes fra kontoens inkluderte bruk og grenser på både Workers Free og Paid.

Tre kostnadskomponenter, alle på nettstedseierens regning. Ingen av dem fantes før du slo på toggle-en.

Sammenlign med modellen den erstatter: en crawler som henter 200 sider bruker din båndbredde, men skaleringskurven er lineær og forutsigbar. En agent som spør API-et ditt gjør heller 40 søk enn 200 sidehentinger — men hvert søk koster *din* compute, og hvor mange ganger agenten spør er det agenten som bestemmer. Cloudflare skriver at agenter som oppdager søke-API-et, sannsynligvis gjenbruker det flere ganger i samme sesjon. Det er ment som et positivt poeng.

Om insentivene faktisk balanserer for et lite nettsted med mye innhold og lite trafikk, er ikke godt å si fra dokumentasjonen alene. Det bør måles på egen trafikk før man lar det stå på for en produksjonszone.

## Hva du bør gjøre

Er du på Cloudflare og nysgjerrig, er det ingenting i veien for å slå det på og lese AI Search-faktureringen etter en uke. Men gjør det med åpne øyne: du eksponerer et nytt endepunkt under ditt domene, du betaler per spørring, og du gir avkall på en del kontroll over hva agenter ser av innholdet ditt. For et bloggarkiv er det sannsynligvis greit. For en applikasjon med per-bruker-data er det en annen sak.

Den delen som kommer til å vare, er QUERY. Et trygt, idempotent verb med request body er noe hele stacken har manglet, og det kommer til å dukke opp i rammeverk, proxyer og CDN-er uavhengig av Cloudflares agentambisjoner.

## Kilder

- [Cloudflare: Introducing Search for Agents](https://blog.cloudflare.com/search-for-agents/)
- [RFC 10008 — The HTTP QUERY Method](https://www.rfc-editor.org/rfc/rfc10008.html)
- [Cloudflare Docs: Search for Agents](https://developers.cloudflare.com/ai-search/how-to/search-for-agents/)
- [Cloudflare Docs: AI Search limits and pricing](https://developers.cloudflare.com/ai-search/platform/limits-pricing/)
- [Cloudflare: Markdown for Agents](https://blog.cloudflare.com/markdown-for-agents/)
- [whatwg/fetch#1938 — QUERY method support](https://github.com/whatwg/fetch/issues/1938)
- [undici v8.6.0 release notes](https://github.com/nodejs/undici/releases/tag/v8.6.0)
