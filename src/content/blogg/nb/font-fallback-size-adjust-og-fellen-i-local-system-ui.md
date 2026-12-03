---
title: 'Font-fallback som ikke ryker: size-adjust og fellen i local("system-ui")'
date: 2026-12-03
category: Frontend
tags:
  - css
  - fonts
  - fallback
  - size-adjust
  - cls
  - chromium
  - cross-browser
tldr: 'CSS-Tricks viser hvordan man registrerer fallback-fonten som en egen @font-face og skalerer den med size-adjust, så overskriften ikke sprenger layouten når webfonten feiler. Men teknikken hviler på local("system-ui"), som etter spec ikke skal gi treff og ifølge kommentarfeltet ikke gjør det i Firefox. Jeg reproduserte det i Chromium: system-ui skaleres, serif og monospace gjør det ikke.'
lang: nb
draft: false
---

Når en webfont feiler, får du ingen feilmelding. Du får en annen font.

Det er hele problemet. Du registrerer overskriftsfonten med `@font-face`, setter `font-display: swap`, og legger `system-ui` bakerst i stacken som forsikring. Fungerer fonten, ser alt riktig ut. Feiler den, bytter nettleseren til systemfonten — og hvis du har skalert overskriftene opp med `clamp()` fordi den opprinnelige fonten var liten, rendrer fallbacken i den samme store størrelsen. Resultatet er en overskrift som skyver resten av siden nedover. Ingen feilmelding, bare feil layout.

## Hvorfor `if()` ikke hjelper

Det nærliggende er å bytte font-størrelse betinget på om fonten lastet. Men `if()` kan bare lese det nettleseren allerede vet — `style()`, `media()` og `supports()` — og det finnes ingen betingelse for «denne fonten feilet». Nettleseren vet ikke at fonten mangler før den prøver å laste den, og på det punktet har den allerede valgt fallback.

Løsningen må derfor ligge i font-stacken selv, ikke i en betingelse rundt den.

## Teknikken

Man kan registrere *hvilken som helst* font som en `@font-face` — også lokale — og gi den et eget navn. Da får man en font-familie man kan justere med `size-adjust`, som skalerer både glyf-omriss og metrikk:

```
@font-face {
  font-family: "NewFont Fallback";
  src: local("system-ui");
  size-adjust: 55%;
}

:where(h1, h2, h3, h4, h5, h6) {
  font-family: "NewFont", "NewFont Fallback", sans-serif;
}
```

`size-adjust` er godt støttet (Chrome 92, Firefox 92, Safari 17) og gjør nøyaktig det man vil: fallbacken rendrer 55 % av det den ellers ville gjort. Det er en CLS-fiks like mye som en estetisk en — tekst som bytter størrelse midt i lesingen er den synlige varianten av layout shift.

## Fellen: `local("system-ui")`

Her er problemet. `system-ui` er ikke en font. Det er et generisk familie-nøkkelord — en instruks til nettleseren om å velge «systemfonten», uten å navngi den. `local()` skal matche lokalt installerte **fontnavn**.

Etter spec skal `local("system-ui")` derfor ikke gi treff. Det gjør det likevel i Chromium.

Jeg testet det i HeadlessChrome 153.0.8010.12, med tre varianter av samme `@font-face` og `size-adjust: 55%`:

- `local("system-ui")` — målt bredde 477 px mot 860 px uskalert. Ratio 0,5547, altså 55 % effekt.
- `local("serif")` — 698,046875 px, nøyaktig samme som ren `serif` uten justeringen. Ingen effekt.
- `local("monospace")` — samme mønster som `serif`.

Chromium behandler altså `system-ui` som et lokalt fontnavn, men ikke `serif` eller `monospace`. Det er ikke en egenskap ved teknikken. Det er en inkonsekvens i én nettleser.

Ifølge Chris Morgan, som kommenterte artikkelen 2. desember 2026, fungerer det heller ikke i Firefox, og han mener teknikken «burde vært trukket tilbake» fordi den hviler på en Chromium-bug. Det har jeg ikke testet selv — nettleseren jeg kjørte var Chromium — men resultatet av min egen test er konsistent med mønsteret.

## Den underliggende regelen

Grensen mellom generiske nøkkelord og faktiske fontnavn er ikke ny. W3C-diskusjonen om hvorvidt `@font-face` kan overstyre en generisk familie ble avgjort i 2019, og svaret var nei:

> Generic keywords do not match the `<family-name>` production that looks for local/web fonts.

Det samme prinsippet ligger bak web-platform-testen som eksplisitt forbyr `system-ui` å matche en `@font-face`-regel. At `local("system-ui")` likevel resolverer i Chromium er altså ikke en gråsone spec-en peker på — det er en snarvei forbi en regel som er ment å gjelde.

## Hvordan gjøre det riktig

Den robuste varianten navngir en font du faktisk forventer at brukeren har — `Arial` er den vanligste kandidaten — og beregner metrikk-justeringen mot den:

```
@font-face {
  font-family: "fallback-inter";
  src: local("Arial");
  ascent-override: 90.20%;
  descent-override: 22.48%;
  line-gap-override: 0.00%;
  size-adjust: 107.40%;
}
```

Det er nøyaktig det Next.js gjør automatisk med `adjustFontFallback`: leser metrikken til webfonten, finner den nærmeste systemfonten og sender ut en syntetisk `@font-face` med alle fire overrides. Nuxt har tilsvarende, og vil du generere CSS-en selv finnes `capsize` og `fontaine`.

Forskjellen fra CSS-Tricks-teknikken er at `local("Arial")` navngir en reell font. Ingen quirk er inne i bildet, og oppførselen er den samme i alle nettlesere som støtter `size-adjust`. Legg merke til at det er fire deskriptorer, ikke én: `size-adjust` matcher bredden, men linjehøyden styres av `ascent-override`, `descent-override` og `line-gap-override`. Et h1 som ikke lenger er for stort kan fortsatt hoppe når fonten byttes, hvis metrikken ikke stemmer.

## Det du ikke kommer unna

Du vet ikke hvilken font brukeren faktisk får. Metrikken til Windows-`Arial`, macOS-`Helvetica` og Linux-`Liberation Sans` er ikke identisk, så enhver fallback-face er en tilnærming — du matcher den *sannsynlige* fallbacken, ikke den faktiske. Morgan formulerer det som «since you can't know».

Det er grunn til å behandle fallback-justeringen som en CLS-reduksjon og ikke som en garanti. Og det er grunn til å bruke byggeverktøy som regner ut tallene, framfor å eyeball-teste ett tall i én nettleser — som er nøyaktig hvordan denne saken oppsto.

Den bredere lærdommen: en CSS-teknikk som ser ut til å virke, kan virke av en grunn du ikke kontrollerer. `size-adjust` er standarden. `local("system-ui")` er flaks.

## Kilder

- [CSS-Tricks: Expanded Font Fallbacks](https://css-tricks.com/expanded-font-fallbacks/)
- [Kommentar av Chris Morgan, 2. desember 2026](https://css-tricks.com/expanded-font-fallbacks/#comment-1885983)
- [W3C csswg-drafts #4580 — kan generiske familier overstyres av @font-face?](https://github.com/w3c/csswg-drafts/issues/4580)
- [WPT-commit c44ab346 — Prevent system-ui to match @font-face](https://github.com/web-platform-tests/wpt/commit/c44ab3463fce2ef7c2220e3df66ba5ac091072ed)
- [MDN: size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust)
- [Chrome for Developers: Framework tools for font fallbacks](https://developer.chrome.com/blog/framework-tools-font-fallback)
- [Next.js: Font Module og adjustFontFallback](https://nextjs.org/docs/app/api-reference/components/font)
