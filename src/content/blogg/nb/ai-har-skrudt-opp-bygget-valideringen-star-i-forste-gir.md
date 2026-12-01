---
title: "AI har skrudd opp bygget — valideringen står i første gir"
date: 2026-12-01
category: Frontend
tags:
  - tilgjengelighet
  - accessibility
  - ai
  - testing
  - wcag
  - ci-cd
tldr: "Level Access fant at AI har økt farten i planlegging, design og utvikling, men bare 30 % oppgir at QA er blitt raskere. Samtidig steg automatisk oppdagede feil på topp-millionen-forsider 10,1 % på ett år. Det som skiller teamene som blir bedre er ikke mer AI — det er hvor i flyten mennesker faktisk vurderer."
lang: nb
draft: false
---

Det finnes en måte å se om tilgjengelighet er bygget inn i flyten din eller lagt på til slutt: ta en feature du nettopp shippet og spor den fra første skisse til produksjon. Marker hvert punkt der et menneske bestemte om den ville fungere for noen som bruker tastatur, skjermleser, eller nettleseren på 400 % zoom. Ligger markørene klumpet på slutten, har du svaret.

Level Access spurte over 2 500 fagfolk hvor de merket at AI økte farten i utviklingsløpet. Planlegging: 58 %. Design: 61 %. Utvikling: 51 %. QA og testing: **30 %**.

Det er to hastigheter i samme løp, og gapet mellom dem er der feilene oppstår.

## Hva tallet 56,1 faktisk måler

WebAIM Million kjørte WAVE mot forsiden til topp-millionen nettsteder for åttende år på rad, med februardata 2026. Resultatet: 56,1 oppdagede feil per forside, opp fra 51 året før — en økning på 10,1 %. Totalt 56 114 377 distinkte feil.

Men her er den delen som ofte faller ut av sitatet: WAVE oppdager bare det som *kan* oppdages automatisk. WebAIM skriver det selv — fravær av oppdagede feil betyr ikke at siden er tilgjengelig eller oppfyller WCAG. Tallet er et gulv, ikke et tak. En forside uten en eneste rapportert feil kan fortsatt være ubrukelig med tastatur.

Kompleksiteten gjør det ikke lettere: gjennomsnittsforsiden har nå 1 437 elementer, opp 14,3 % på ett år. Nesten dobbelt så mye markup som for få år siden. WebAIM nevner AI-assistert koding som én mulig medvirkende årsak, ikke som bevist årsak.

## Grønt lys kan komme fra markup som ser riktig ut

Det er den egentlige tekniske kjernen i denne saken. Et verktøy som gir grønt, svarer på spørsmålet «finner jeg noe galt i det jeg kan sjekke?» — ikke «fungerer dette?».

Et nedtrekksfelt kan passere hver automatiske sjekk mens undermenyen er fullstendig utilgjengelig med tastatur. `role="button"` på en `div` kan se riktig ut for en sjekk og mangle hele tastaturoppførselen. Overflødig ARIA og oppdiktet alt-tekst kommer også gjennom, fordi ingenting automatisk kan avgjøre om alternativteksten beskriver bildet eller bare beskriver noe.

En AI-assistent forsterker dette. Den optimerer mot å passere sjekken, ikke mot en korrekt opplevelse. Uten forankret veiledning for det konkrete problemet produserer den et utkast som gjør grønt — og grønt er ikke det samme som riktig. Først når du har kjørt sjekken på nytt, lest semantikken og testet oppførselen, har du noe å merge.

## AI var den minste forskjellen de målte

Level Access sammenlignet organisasjonene som forbedret seg på hver tilgjengelighetsmetrikk de sporer, mot resten. Det som skilte dem var ikke verktøyene:

> AI-adopsjon gjorde den minste forskjellen av alt vi målte.

«Improverne» bruker AI omtrent like mye som alle andre. Forskjellen ligger i modenheten til praksisen rundt: opplæring, kommunikasjon, og en kultur der tilgjengelighet er alles ansvar. De i modne programmer var nesten seks ganger så tilbøyelige til å si at AI hjelper dem prioritere funn, og nesten tre ganger så tilbøyelige til å si at den hjelper dem jobbe proaktivt i utviklingen.

Les det som en kontekstbetingelse: AI fungerer som forsterker av et program som allerede virker. Uten testrutiner, miljøer og guardrails forsterker den bare hastigheten.

**Forbeholdet er viktig:** dette er surveydata og viser korrelasjon, ikke årsak. Modne programmer er sannsynligvis også flinkere til å måle og rapportere egne gevinster, så bildet kan være forskjøvet i deres favør.

## Tre steder der mennesket må stå i veien

Rapporten peker på finn, fiks og dokumenter — og poenget er at hvert sted kobles til noe teamet *allerede* gjør, som en overlevering eller en pull request. Ingenting nytt legges til tidslinjen.

**Finn.** Legg den første vurderingen så nær skapelsen som mulig. Spesifiser fokusrekkefølge, tilgjengelige navn, tilstander og overskriftsstruktur i overleveringen — og legg det der modellen faktisk leser det: i designsystemets komponenter, i regelfiler som `AGENTS.md` og Cursor rules, ikke bare i et spesifikasjonsdokument. Er noe vagt, fyller modellen hullet med sine egne standardvalg.

**Fiks.** Når et funn blir en ticket, må konteksten følge med: element, repro, hvilket WCAG-kriterium, forslag til fiks og lenke til pull requesten. Ta backloggen etter impact — først det som blokkerer noen fra å fullføre en nøkkelvei som å betale en regning eller nullstille et passord.

**Dokumenter.** En fiks er ikke ferdig før noe feiler hvis problemet kommer tilbake. Be assistenten skrive regresjonstesten sammen med fiksen, og legg funnlenken og vurderingen i pull request-beskrivelsen. Det er kvitteringen. En test som passerer viser at et kjent problem ikke har kommet tilbake; den viser ikke at opplevelsen fungerer.

Én ting fra rapporten er verdt å merke seg: de kuttet VPAT/ACR-arbeidet med over 70 % ved hjelp av et rapporteringsverktøy. Men bare fordi beviset allerede fantes. Verktøyet forsterker en praksis, det erstatter den ikke — samme mønster som overalt ellers i denne saken.

## Hva dette betyr for deg

Hvis QA er den eneste fasen AI ikke har gjort raskere, og tilgjengelighetsfeilene samtidig går opp, er det ikke fordi tilgjengelighet er vanskelig. Det er fordi validering skjer på et tidspunkt der konteksten allerede er kald.

## Kilder

- [Smashing Magazine: AI Sped Up The Build — How Can Accessibility Testing Keep Up?](https://www.smashingmagazine.com/2026/11/ai-sped-up-build-how-can-accessibility-testing-keep-up/)
- [Level Access: 2026 State of Digital Accessibility Report](https://www.levelaccess.com/sodar26/)
- [WebAIM Million 2026](https://webaim.org/projects/million/)
- [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [GitHub Annotation Toolkit (Figma)](https://primer.style/accessibility/annotation-toolkit/)
- [eslint-plugin-jsx-a11y](https://github.com/jsx-eslint/eslint-plugin-jsx-a11y)
- [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)
