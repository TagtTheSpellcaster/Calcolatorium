# Calcolatorium

[![Sito online](https://img.shields.io/badge/sito-online-2ea44f)](https://tagtthespellcaster.github.io/Calcolatorium/)
[![Licenza codice: GPL v3](https://img.shields.io/badge/licenza%20codice-GPL%20v3-blue)](https://www.gnu.org/licenses/gpl-3.0.html)
[![Licenza contenuti: CC BY-SA 4.0](https://img.shields.io/badge/licenza%20contenuti-CC%20BY--SA%204.0-lightgrey)](https://creativecommons.org/licenses/by-sa/4.0/deed.it)
[![Lingua: italiano](https://img.shields.io/badge/lingua-italiano-informational)](#)
[![Per medie e superiori](https://img.shields.io/badge/per-medie%20e%20superiori-orange)](#)
[![HTML5, CSS e JavaScript](https://img.shields.io/badge/HTML5%20%C2%B7%20CSS%20%C2%B7%20JavaScript-senza%20dipendenze-brightgreen)](#struttura)
[![Ospitato su GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-222?logo=github)](https://pages.github.com/)
[![Ultimo commit](https://img.shields.io/github/last-commit/tagtthespellcaster/Calcolatorium)](https://github.com/tagtthespellcaster/Calcolatorium/commits)

**Museo interattivo del calcolo** — una raccolta di emulatori e simulatori didattici, in italiano, dedicati alla storia del calcolo: dalla Pascalina al computer a 8 bit, passando per Babbage, Turing ed Enigma. Pensato per l'uso a scuola (medie e superiori).

Ogni "reperto" è un'applicazione indipendente che si apre nel browser. Questo repository contiene solo la pagina del museo: l'elenco dei reperti, le schede, i percorsi guidati. Le applicazioni sono ospitate nei rispettivi repository.

> Progetto indipendente, non affiliato ad altre istituzioni museali.

## Struttura

```
index.html     la pagina (HTML, CSS e JavaScript in un unico file)
reperti.json   tutti i contenuti: museo, sale, reperti, percorsi
img/           anteprime dei reperti, una per reperto
fonts/         font Cinzel (titolo) e relativa licenza
```

La pagina non ha dipendenze esterne, non usa cookie e non fa richieste a servizi di terze parti. Questa affermazione riguarda **solo questa pagina**: le singole applicazioni sono progetti separati.

## Provarla in locale

`index.html` legge `reperti.json` con `fetch`, quindi aprirlo con un doppio clic (`file://`) non funziona. Serve un server locale; per esempio, dalla cartella del progetto:

```
python3 -m http.server 8000
```

e poi `http://localhost:8000/`. Su GitHub Pages funziona senza altro.

## Aggiungere o modificare un reperto

Tutto si fa in `reperti.json`; il codice non va toccato.

1. Nella lista `reperti`, aggiungere un oggetto copiando uno esistente.
2. Compilare i campi:

| Campo | Significato |
|---|---|
| `id` | identificatore unico, in minuscolo e con trattini; è anche l'àncora della scheda (`#id`) |
| `slug` | nome del repository dell'applicazione; dà il nome dell'anteprima (`img/<slug>.webp`) |
| `nome`, `nome_comune` | nome canonico del reperto e nome con cui è noto |
| `sala` | `id` di una delle sale elencate in `sale` |
| `anno`, `anno_ordinamento` | testo mostrato e numero usato per ordinare (negativo per a.C.) |
| `descrizione_breve` | una o due frasi |
| `fascia_eta`, `durata_minuti` | età indicativa e durata della visita di base; `prerequisiti` è facoltativo |
| `correlati` | `id` di altri reperti, mostrati come "Vedi anche" |
| `stato` | `online` oppure `in_arrivo` |
| `url` | indirizzo dell'applicazione (`null` se non ancora online) |
| `da_verificare` | note per chi cura i contenuti; **la pagina non le mostra** |

3. Aggiungere l'anteprima come `img/<slug>.webp`, 640×400 (il riquadro è 16:10; l'immagine viene ritagliata per riempirlo). Se il file manca, la scheda mostra un segnaposto.
4. Per inserire il reperto in un percorso guidato, aggiungere una tappa in `percorsi` con `reperto` (l'`id`) e `motivo` (perché si passa a questo reperto).

Una **nuova sala** si aggiunge in `sale` con `id`, `nome`, `nome_breve` (facoltativo, per i pulsanti) e `ordine`. L'illustrazione che cambia al passaggio sui pulsanti è nello script in fondo a `index.html` (oggetto `plates`); una sala senza illustrazione lascia visibile quella corrente.

Le date e le attribuzioni storiche nelle schede vanno verificate su fonti prima della pubblicazione.

## Segnalazioni

Per errori nei testi, link che non funzionano o problemi nelle applicazioni, usare l'indirizzo indicato in fondo alla pagina del sito oppure le *issue* di questo repository (se attivate).

## Licenze

- **Codice** (`index.html` e script): GNU GPL versione 3 o successive (`GPL-3.0-or-later`) — testo completo nel file `LICENSE`. Lo stesso vale per le applicazioni del museo, ciascuna nel proprio repository.
- **Testi e contenuti** (`reperti.json`, schede, percorsi): [Creative Commons Attribuzione – Condividi allo stesso modo 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.it) (CC BY-SA 4.0).
- **Immagini** (`img/`): *da definire*. Gli screenshot mostrano le interfacce delle applicazioni; l'immagine di anteprima per le condivisioni (`og-image.png`) è stata realizzata per questo progetto.
- **Font Cinzel** (`fonts/`): © The Cinzel Project Authors, SIL Open Font License 1.1 — testo in `fonts/Cinzel-OFL.txt`. Il font resta sotto la propria licenza e non è coperto dalla GPL.

Copyright © 2026 Alessandro Valli.
