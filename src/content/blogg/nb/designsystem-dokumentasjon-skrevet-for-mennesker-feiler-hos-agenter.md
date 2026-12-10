---
title: "Designsystem-dokumentasjon skrevet for mennesker feiler hos agenter"
date: 2026-12-10
category: Frontend
tags:
  - design-system
  - ai-agenter
  - dokumentasjon
  - accessibility
  - dsds
  - mcp
tldr: "Luke Murphy kjørte rundt 1 000 agentkjøringer mot flere hundre designsystemer. Det som knakk agentene var ikke MCP-servere eller llms.txt — det var skrivingen. Dokumentasjonen forutsetter en leser som allerede vet svaret, mens agenten tar teksten bokstavelig."
lang: nb
draft: false
---

Det finnes en setning som går igjen i designsystem-dokumentasjon: «komponenten er tastaturtilgjengelig». Den leser greit for et menneske, fordi vi fyller hullet med det vi allerede vet om hvordan en meny eller en dialog oppfører seg. Den sier ingenting om hvilke taster som gjør hva.

Luke Murphy formulerer det med en matmetafor: det er som en oppskrift som sier «smak til». Helt greit hvis du har spist retten og vet hvordan den skal smake. Ubrukelig hvis du ikke har det. «Unfortunately, LLMs don't have taste buds.»

## Hva som faktisk ble testet

Murphy bygget DS ARC, et verktøy som peker en agent mot designsystem-dokumentasjonen din og stiller de spørsmålene en utvikler ville stilt. Det leser opptil 40 sider slik en agent henter dem — ren HTTP, ingen nettleser — og gir agenten åtte oppgaver:

1. Velg en komponent for et beskrevet behov
2. Velg mellom to like komponenter
3. Skille komponenter med forvekslingsbare navn
4. List opp en komponents props, med typer og defaults
5. Oppgi tillatte verdier for en prop
6. Finn en eksakt token
7. Navngi tastaturinteraksjonene
8. Si hva man gjør med en komponent som ikke finnes

Hver oppgave får opptil åtte tool calls, og spørsmål med ett riktig svar stilles opptil fem ganger — fordi språkmodeller leverer helt ulike svar hvis det finnes minste tvetydighet.

Etter rundt **1 000 kjøringer mot flere hundre designsystemer** var svaret entydig: det som knakk agentene var ikke plumbing. Det var skrivingen.

## De tre feilkategoriene

**Gaps** — svaret finnes ikke i dokumentasjonen. Den vanligste, og den største enkeltkategorien var **props**. I pilotkjøringene kunne tre av fire systemer ikke svare på et props-spørsmål i det hele tatt. Dette er modne, godt likte systemer, så informasjonen finnes et sted — men ikke som tekst agenten kan lese. Et menneske klikker seg gjennom og finner svaret. Agenten rapporterer at props ikke er dokumentert, og fra der den sitter, er det sant.

**Ambiguity** — samme spørsmål gir ulike svar på ulike kjøringer. Korte svar (et token-navn, ja/nei) kom tilbake identisk hver gang. Lengre svar gjorde ikke: da Murphy stilte samme spørsmål til samme dokumentasjon gjentatte ganger, delte svarene mellom **28 og 61 prosent** av ordene. I ett tilfelle ga identisk prompt mot identisk dokumentasjon et fullstendig svar på én kjøring og «not documented» på den neste. Hvis en utvikler på teamet ditt spør to ganger og får to svar — hvilket shipper?

**Hallucination risk** — agenten svarer, men kan ikke peke på en reell side som støtter det.

## Det overraskende: struktur og resultat følger ikke hverandre

Murphy forventet at maskinlesbarhet og oppgavesuksess ville bevege seg sammen. Det gjorde de ikke. To offentlige systemer, begge kjørt i november:

- **Carbon:** 56 % maskinlesbarhet, props tilgjengelig som data på 17 av 17 sider, **8 av 8 oppgaver bestått**
- **Et annet offentlig system:** 44 % maskinlesbarhet, props som data på **0 av 30 sider**, tastaturoppførsel oppgitt tast for tast på 7 av 28 sider — og likevel **8 av 8 oppgaver bestått**

Hvordan kan et system skåre 44 % og bestå alt? Fordi svarene fantes i en form agenten kunne lese, selv om rubrikken ikke gjenkjente den. Carbon er samme historie på 56 % — props-ene kommer fra Storybook-en den lenker til.

Det er den skarpeste innsikten i hele undersøkelsen. **Struktur hjelper agenten å finne riktig side og stole på det den finner. Men det som avgjør om oppgaven lykkes, er om noen faktisk har skrevet ned svaret.**

## Hva du konkret endrer på siden

DSDS — Design System Documentation Spec, en åpen YAML-schema av PJ Onori, nå under en W3C community group — gir hver retningslinje et nivå: **must, must-not, should, should-not**.

Poenget er enkelt å underslå. Sammenlign «unngå mer enn én primærknapp der det er mulig» med et eksplisitt nivå. Er det en lov eller en preferanse? En agent kan ikke lese tone, så den behandler enten alt som valgfritt eller alt som hellig. Det er den veien du ender med inkonsekvente grensesnitt *til tross for* at det er dokumentert.

Her er et konstruert eksempel av den typen Murphy mener:

> Buttons are keyboard accessible. Use primary buttons sparingly and avoid pairing them with other prominent actions where possible.

Og den samme veiledningen omskrevet:

- **Must**: Bruk maks én primærknapp per visning.
- **Must not**: Kombiner ghost-varianten med destructive-tone. Bruk secondary i stedet.
- Enter og Space aktiverer knappen. Tab flytter fokus til den. En deaktivert knapp tar ikke fokus.

I DSDS ser de to første slik ut:

```yaml
kind: component
id: button
name: Button
sections:
  - kind: guidelines
    for: all
    items:
      - level: must
        statement: Use at most one primary button per view.
        checkedBy: manual
      - level: must-not
        statement: Combine the ghost variant with the destructive tone.
        checkedBy: automated
```

Fire grep går igjen:

**Props, typer, defaults og token-verdier må stå som tekst** — helst generert fra koden. DSDS peker på formater som allerede gjør dette: Custom Elements Manifest for komponent-API-er, Design Tokens-formatet for verdier. I Murphys vekting teller dette mer enn noe annet, fordi det er forskjellen mellom at agenten svarer og at den trekker på skuldrene og finner på noe.

**Si hvor sterk en regel er** — med eksplisitt nivå i stedet for antydning.

**Skriv ned hva som ikke er tillatt.** De fleste dokumenterer happy path. En agent som blir bedt om en liten destructive ghost-knapp, lager den gladelig — med mindre noe forteller at kombinasjonen ikke finnes. Ugyldige kombinasjoner er sannsynligvis det billigste punktet på listen, fordi teamet ditt allerede kan dem utenat.

**Navngi tastene.** Enter, Space, Escape, piltastene, hvor fokus havner når noe lukkes. Står det bare «keyboard accessible», har agenten ingenting å bygge fra.

## Forbeholdene

Murphy er åpen om dem, og de bør med:

- **Utvalget er lite og skjevt.** Zeroheight-rapporten bak konteksten har 123 respondenter. Det er ikke et representativt utvalg av designsystem-team.
- **Forfatteren har egeninteresse.** Han bygger DS ARC og jobber for zeroheight, som selger designsystem-verktøy. Han sier det selv, og han fjernet en guideline fra rubrikken da han oppdaget at den favoriserte systemer hostet på zeroheight — «bias helps nobody with a free tool like this».
- **Skårene er ikke stabile.** Én kjøring per system på et utvalg av 40 sider. Skårene beveget seg så mye mellom reruns av grensetilfeller at han tok selve karaktersettingen ut av rapporten.
- **DSDS er et utkast.** Versjon 0.25.0, eksplisitt ikke endosert av noe standardorgan. Det er fortsatt i endring.

## Zeroheight-tallene, verifisert

Fra «State of AI in Design Systems» (2026), 123 designsystem-utøvere:

- **82 %** av team bruker AI i en eller annen form
- **61 %** sier bruken har økt betydelig siste år
- **59 %** rapporterer at UI bygges utenfor designsystemet
- **50 %** sier AI-bruk andre steder i organisasjonen skaper reelle problemer
- **17 %** vurderer sin egen dokumentasjon som «very AI-ready»
- **48 %** kjører allerede en MCP-server

Det siste paret er den egentlige spenningen i saken: nesten halvparten har lagt røret, men under én av fem synes innholdet som skal gjennom det er klart. Som Murphy skriver — «a lot of us have laid the pipe before checking whether it's liquid gold or poop flowing through it».

## Sjekklisten du kan kjøre selv

Du trenger ikke verktøyet hans. Dette kan gjøres på en ettermiddag:

1. Slå av JavaScript og last en komponentside. Er innholdet der fortsatt?
2. Velg én komponent. Kan du kopiere props, typer og defaults som tekst?
3. Søk gjennom dokumentasjonen etter «accessible». Sier hver forekomst hvilke taster som gjør hva?
4. Finn en regel med «unngå» eller «der det er mulig». Er det must eller should?
5. Nevn én kombinasjon av props som ikke burde eksistere. Står den skrevet noe sted?
6. Still en agent samme spørsmål om dokumentasjonen din fem ganger. Får du samme svar?

## Det som går ut på dato neste dag

Alt over begynner å råtne dagen etter at du har fikset det, fordi koden beveger seg og dokumentasjonen ikke gjør det. Murphy bygger en planlagt agent som overvåker endringer i Figma, Storybook og komponentkoden, og utkaster dokumentasjonsoppdateringen for et menneske å gjennomgå.

To regler fra det arbeidet er verdt å ta med:

**Generer det som kan genereres.** Props-tabeller og token-verdier bør komme rett fra koden. Det etterlater skrivingen til mennesket — når skal den brukes, hvorfor, hva man ikke skal gjøre.

**Når design og kode er uenige, skal agenten flagge drift og stoppe.** Endret komponenten seg i Figma men ikke i koden, betyr å dokumentere én av dem at du har automatisert å skrive ned feil svar.

Anbefalingen hans er ikke å kaste dokumentasjonen og restrukturere alt for agenter. Den er å gå gjennom den og skrive ned det du har latt folk finne ut selv — props-ene, tastene, kombinasjonene som ikke er tillatt. Det er den kjedelige jobben, og den er den som betyr noe. Et nytt schema er et langt morsommere prosjekt enn å skrive ut tastaturoppførselen til 60 komponenter.

## Kilder

- [Smashing Magazine: How To Make Your Design System Documentation AI-Ready](https://www.smashingmagazine.com/2026/12/how-make-design-system-documentation-ai-ready/)
- [zeroheight: The State of AI in Design Systems (2026)](https://zeroheight.com/resources/state-of-ai-in-design-systems/)
- [DSDS — Design System Documentation Spec 0.25.0](https://designsystemdocspec.org/)
- [W3C Design System Documentation Community Group](https://www.w3.org/groups/cg/designsystemdocs/)
- [DS ARC](https://zeroheight.com/arc/)
