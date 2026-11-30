---
title: "Det tredje skriptet på betalingssiden"
date: 2026-11-29
category: "Sikkerhet"
tags: ["sikkerhet", "csp", "webrtc", "tredjepart", "checkout"]
tldr: "Det be funnet skimmer på fem butikker før Black Friday. Skriptet brukte WebRTC-datakanaler, som går utenom `connect-src` i CSP. Poenget er ikke at det skjedde, men at forsvaret som vi tror vi har, ikke dekker det."
lang: nb
draft: false
---

Fredag før Black Friday ble det funnet skimmer på [Lascana](https://www.lascana.com/), [Samsonite](https://www.samsonite.no/), [American Tourister](https://www.americantourister.com), [Revolve](https://www.revolve.com/) og [FWRD.](https://www.fwrd.com/) Det er fem store butikker, samme angrepsinfrastruktur, og én felles årsak: et tredjepartsskript på checkout som ingen har kontrollert siden det ble lagt inn.

Det var InfoHawk(1) som presenterte saken. InfoHawk så skriptet i aksjon på én av de fem, Lascana. På de fire andre er det funnet, ikke filmet. Det er fortsatt fem butikker, men det er én observasjon og fem funn — og den forskjellen er hele grunnen til at slike saker er vanskelige å skrive om.

Nyheten er ikke at det skjedde. Nyheten er hvordan dataene kom ut.

## Problemet med `connect-src`

Content Security Policy (CSP) er det nærmeste vi kommer et "klippekort" for tredjepartsskript. Du lister opp hvilke verter siden får snakke med, og nettleseren nekter alt annet. Det fungerer når skriptet bruker `fetch`, `XMLHttpRequest` eller en `WebSocket` — alt det `connect-src` dekker.

Det fungerer ikke når skriptet bruker `RTCPeerConnection`. En WebRTC-datakanal går utenom reglene du har skrevet, fordi den ikke er en nettverksforespørsel i CSP-ens forstand. Skriptet kan laste noen kilobyte fra en uskyldig CDN, åpne en datakanal til en server det aldri har nevnt i policyen, og sende kortnummeret ditt dit.

Det er et hull mellom det vi tror vi har kontrollert og det vi faktisk har kontrollert, og det har stått åpent lenge.

## Hva du faktisk gjør

* `connect-src` med bare husstandens egne verter. Ikke `*.`, ikke en lang liste med analyseverktøy.
* Ingen markedsføringstagger på sider som tar betalt. Checkout er ikke en annonseflate.
* Last tredjepartsskript fra din egen origin, med SRI, og versjonspinn det. Da bestemmer du hva som kjører, ikke leverandøren.
* Logg hvilke skript som lastes på checkout. Hvis listen vokser uten at noen har bestilt det, har du svaret.

Det siste punktet er det ingen som gjør. Det er også det eneste som hadde fanget dette.

## Kilder

* [InfoHawk: Credit card skimming scripts using WebRTC](https://www.infohawk.com/news/2026-11-27-black-friday-webrtc-skimmer)
