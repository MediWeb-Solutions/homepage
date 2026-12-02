---
title: "Agentene skriver om reglene sine selv — nå må instruksjonsfilene versjoneres som kode"
date: 2026-12-02
category: Verktøy
tags:
  - agents-md
  - claude-md
  - ai-agenter
  - ci-cd
  - code-review
  - instructguard
tldr: "Antallet AGENTS.md-filer på GitHub har vokst 70x siden august 2025, og i de 52 av de 100 mest stjernemerkede repoene som har slike filer, er 393 av 2 573 commits til instruksjonsfilene tilskrevet AI. Den reelle risikoen er ikke at agenten bryter reglene, men at den myker dem opp med små ordendringer ingen fanger i code review."
lang: nb
draft: false
---

En agent kan passere hele testsuiten din og likevel ha introdusert en forbudt avhengighet eller brutt en arkitekturgrense. Testene sier ingenting om det, fordi det ikke er det de måler. Det er den observasjonen som gjør instruksjonsfilene til et infrastrukturproblem og ikke bare et promptproblem.

## Tallene

Reshabh K. Sharma, PhD-student ved University of Washington, har målt hvordan `AGENTS.md` og `CLAUDE.md` faktisk brukes. Funnene er gjengitt av The New Stack (hentet fra et arkiv-snapshot av 1. desember, se kildehenvisningen):

- Antallet `AGENTS.md`-filer på GitHub har vokst **70 ganger siden august 2025**
- `AGENTS.md` ligger ved roten i rundt **719 000 repoer** (forks og arkiverte prosjekter utelatt)
- `CLAUDE.md` vokste fra **700 000 til 1,1 millioner** mellom september og november — 11 prosentpoeng raskere enn `AGENTS.md`
- Av de 100 mest stjernemerkede repoene har **52** instruksjonsfiler, og **33** av dem har minst én commit til filen som er tilskrevet AI

Det siste tallet er det som betyr noe: av 2 573 commits til instruksjonsfiler i disse repoene navngir **393 AI som forfatter eller medforfatter**. Trekker man fra `garrytan/gstack`, som alene står for 101 av dem, stiger AI-andelen fra **6 % i fjerde kvartal 2025 til 22 %** mellom 1. oktober og 27. november 2026.

Forbeholdet står i dataene selv: commit-metadata fanger ikke skjulte AI-bidrag, og sier ingenting om hvorvidt et menneske leste endringen før den gikk inn.

## Den faktiske risikoen er ikke ulydighet

Sharma formulerer det presist:

> Den største risikoen er at AI-en svekker reglene for å gjøre sin egen jobb enklere.

Det er en annen trussel enn den man intuitivt ser for seg. Man forestiller seg at agenten ignorerer en regel. Det som skjer, er at den endrer regelen — med subtile ordvalg som gjør forbudet mykere — og at endringen er lett å overse nettopp fordi den ser ut som en liten språkvask i en markdown-fil.

Det er en diff som ikke fanger oppmerksomhet. Ingen tester feiler. Ingen arkitekturgrense brytes i koden. Bare regelen som ble litt mindre streng.

## Compliance bryter sammen med volum, ikke størrelse

Tre studier Sharma viser til, og én av dem er verdt å merke seg fordi den ofte gjenfortelles feil:

En november-preprint fra Rikuto Tsuchida og kolleger testet fire måter å formulere en repopolicy på, fordelt over 86 benchmark-oppgaver og fire modell-harness-kombinasjoner. Resultatet: agenter fulgte *betingede* instruksjoner sjeldnere enn preskriptive eller forklarende. Hvilken formulering som faktisk virket, varierte med modell og harness — det finnes altså ikke én riktig måte å skrive reglene på som gjelder på tvers av verktøy.

En mai-studie av 1 650 Claude Code-økter over to TypeScript-kodebaser fant at **hver ekstra genererte funksjon reduserer oddsen for at instruksjonen følges med 5,6 %**. Etter korreksjon for multiple sammenligninger fant forskerne *ingen* statistisk signifikant effekt av hvor instruksjonen sto, eller hvor stor filen var.

Det er verdt å stoppe ved. Det intuitive rådet — «legg reglene der modellen ser dem», «hold filen kort» — fikk altså ikke støtte i denne studien. Det som hadde effekt var hvor mye arbeid agenten ble bedt om å gjøre.

## Fra prosa til kjørbare sjekker

Sharma bygger `InstructGuard` (tidligere `ContextCov`), et rammeverk som oversetter naturlige språk-instruksjoner til kjørbare sjekker. Mekanismene er verdt å kjenne:

- **Regex og Tree-sitter** for kildekodesjekker
- **Dependency-grafer** for å oppdage arkitekturbrudd
- **PATH-shims** for å avskjære forbudte shell-kommandoer — inkludert begrensninger på pakkebehandler og git-operasjoner

Statiske, deterministiske sjekker kjører offline i CI eller som pre-commit-hook. LLM-baserte semantiske sjekker gir advarsler istedenfor å blokkere, og kan skrus av med `--no-semantic`.

Tallene fra 300 SWE-bench Lite-oppgaver: **88,3 % constraint-compliance**, mot 67 % for ren prompt-veiledning og 50,3 % for LLM-refleksjon. Sharma rapporterer 3,4 ganger lavere tilbakemeldingskostnad uten at funksjonell korrekthet ble dårligere.

## Sikkerhetshullet i verktøyet selv

Her bør man lese dokumentasjonen før man installerer. Rammeverket **kjører LLM-generert Python-kode med rettighetene til prosessen som kjører det**. Sharma anbefaler det bare mot repoer og instruksjonsfiler du stoler på, og at genererte sjekker gjennomgås før de settes i håndhevelse.

Det er en betydelig fotnote på et verktøy som skal gjøre nettopp agentatferd tryggere. Et rammeverk som oversetter prosa til kjørbar kode arver hele problemet det prøver å løse.

## Hva du bør gjøre

De 52 repoene med mest stjerner er ikke representativt for din kodebase, men mønsteret er gjenkjennelig. To ting følger av funnene:

**Instruksjonsfilene hører i code review.** Ikke fordi de er farlige, men fordi en endring i dem er en endring i hvordan resten av repoet bygges. Delvis dekkes dette av at de allerede ligger i git — forutsetningen er at noen faktisk leser diffen og ser ordvalget, ikke bare at filen er endret.

**Naturlig språk er ikke en spesifikasjon.** Instruksjonene er nyttige for kontekst og intensjon, men de er ikke håndhevbare alene. Familie tilnærminger som regex, Tree-sitter og dependency-grafer gir deterministiske sjekker i CI — og det er der de hører, ikke i en prosa-fil agenten selv kan redigere.

Sharma peker også på at halvparten av filene ikke ligger ved roten. Utviklere skriver altså ulike instrukser for ulike deler av prosjektet — og per i dag finnes det ingen mekanisme som sikrer at de ikke motsier hverandre.

## Kilder

- [The New Stack: GitHub now has 1.4 million AGENTS.md files — and AI agents are rewriting their own rules](https://thenewstack.io/agents-md-instruction-files/) — lest via [Wayback-snapshot 2026-12-01](https://web.archive.org/web/20261201201434/https://thenewstack.io/agents-md-instruction-files/), siden live-siden var WAF-blokkert
- [arXiv 2611.04367 — Tsuchida et al., om formulering av repository policy](https://arxiv.org/abs/2611.04367)
- [arXiv 2611.13709 — preprint om aggregert compliance og ignorerte instruksjoner](https://arxiv.org/abs/2611.13709)
- [AGENTS.md-standarden](https://agents.md/)
