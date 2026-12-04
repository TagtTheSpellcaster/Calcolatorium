# Calcolatorium — lista di controllo dei testi storici

Stato al 2 dicembre 2026. Controllo fatto su fonti web consultate in questa sessione, per lo più secondarie (Wikipedia, pagine di musei e istituzioni). Per le affermazioni che finiranno in una comunicazione al Museo del Calcolo di Pisa conviene risalire a una fonte primaria o a un museo.

Legenda: **OK** = confermato dalla fonte indicata · **DA RIVEDERE** = la fonte dà un quadro diverso o più sfumato del testo · **NON VERIFICATO** = non trovato in questa sessione, serve controllo.

## 1. Schede dei reperti

| Reperto | Testo nel JSON | Esito | Note |
|---|---|---|---|
| Antikythera | "II-I sec. a.C. (datazione discussa)"; `anno_ordinamento` -150 | NON VERIFICATO | Non ho trovato una fonte che dia l'intervallo di costruzione. Trovato solo il dibattito sulla data d'inizio del calendario: 204 a.C. (due articoli del 2014) contro 178 a.C. (preprint di Voulgaris et al., criticato da A. Jones). "Datazione discussa" è coerente con questo. |
| Pascalina | 1642-1645, Blaise Pascal | OK | Inizio 1642; presentata nel 1645; privilegio reale 1649; circa 20 esemplari venduti, 9 sopravvissuti. |
| Leibniz | "1673 (presentazione); realizzazione completata nel 1694" | DA RIVEDERE | 1673 (1 febbraio, Royal Society) confermato. Il 1694 è dato da Wikipedia, che però indica anche 1690-1720 per la macchina conservata: la fonte è incoerente. Suggerito: "1673 (modello presentato alla Royal Society); macchina costruita negli anni 1690". Le macchine avevano un difetto nel meccanismo del riporto. |
| Jacquard | 1804 | OK (con riserva) | 1804 è l'anno del brevetto secondo Wikipedia. Non ho verificato se la scheda debba dire "brevetto" o "dimostrazione" (altre fonti citano anche il 1801). Predecessori: Bouchon 1725, Falcon 1728, Vaucanson 1740. Reperto non ancora online. |
| Macchina differenziale | 1822 (progetto), Babbage | OK | Nota alla Royal Astronomical Society, 14 giugno 1822. Il metodo usa solo addizioni. |
| Macchina analitica | 1837 (progetto); note di Ada Lovelace, 1843 | DA RIVEDERE | Le note di Lovelace (1843, *Scientific Memoirs*) sono confermate: sono traduzione e commento a Menabrea (1842). Il **1837** non è confermato dalla fonte consultata, che dice solo che Babbage iniziò dopo il 1832 e tenne lezioni a Torino nel 1840. Il 1837 è la data comunemente citata ma va verificata. |
| Logica digitale | 1854 (Boole) | DA RIVEDERE | *Laws of Thought* 1854 confermato (la prima opera è del 1847). Il legame con i circuiti digitali è però Shannon, tesi del 1937. Se la scheda tratta porte logiche e addizionatori, la collocazione al 1854 è discutibile. Reperto non ancora online. |
| Macchina di Turing | 1936 | OK (con riserva) | Articolo letto nel novembre 1936 e pubblicato nei *Proceedings of the London Mathematical Society* (fonte: "late 1936", con una correzione successiva; la citazione bibliografica completa è 1936-37). Emil Post pubblicò un modello equivalente nell'ottobre 1936, in modo indipendente. |
| Little Man Computer | 1965, Stuart Madnick; von Neumann 1945 | OK | LMC: Madnick, 1965, modello didattico di architettura von Neumann. *First Draft of a Report on the EDVAC*: 1945. Attenzione: l'attribuzione del programma memorizzato a von Neumann è contestata (Eckert e Mauchly 1943-44; Zuse nei brevetti del 1936). Per la scheda basta "architettura detta di von Neumann". |
| Byte8 | "anni '70-'80" | NON VERIFICATO | Generico, nessuna replica storica. Affermazione prudente; nessuna fonte necessaria se resta generica. |
| Enigma | "1918 (brevetto)", Scherbius; "usate dall'esercito e dalla marina tedeschi" | DA RIVEDERE | Brevetto: depositato il 23 febbraio 1918, DE416219 (DPMA). Le fonti citano anche l'**aeronautica** tra gli utilizzatori: la frase nella descrizione è incompleta. Il M4 (4 rotori) fu introdotto dalla marina nel 1942 (febbraio-dicembre). **Il M3 non è documentato nella fonte consultata**: data e utilizzatori da cercare. |
| Scriptorium | cinque sistemi | NON VERIFICATO | Vedi §3. |
| Torre di Hanoi | 1883, Édouard Lucas | OK | Pubblicata a Parigi nel 1883 con lo pseudonimo "N. Claus de Siam" (anagramma di "Lucas d'Amiens"). |
| Gioco della vita | 1970, John Conway | OK | Ideato da Conway nel 1970; reso noto da Martin Gardner su *Scientific American*, ottobre 1970. |
| Formica di Langton | 1986, Christopher Langton | OK | La "autostrada" si ripete ogni 104 passi. Che ogni configurazione finita vi converga non è dimostrato. |
| Interprete Logo | 1967, "Papert, Feurzeig, Solomon" | OK (con riserva) | Creato nel 1967 alla BBN da Feurzeig, Papert e Solomon; grafica a tartaruga aggiunta alla fine degli anni '60 (primo robot-tartaruga 1969). L'ordine dei nomi nel JSON non è quello della fonte (Feurzeig, Papert, Solomon): uniformare. |
| Automaton Analyticum | nessuna data | OK | Nessuna affermazione storica. |

## 2. Percorsi guidati: affermazioni da controllare

| Percorso / tappa | Testo | Esito | Note |
|---|---|---|---|
| Pascalina → computer, Pascalina | "somma e sottrae, con il riporto eseguito dal meccanismo" | OK | Sottrae col complemento a nove; moltiplicazione e divisione solo per ripetizione. |
| …, Leibniz | "Si aggiungono moltiplicazione e divisione, con un meccanismo diverso" | OK (con riserva) | Prima calcolatrice con le quattro operazioni a livello meccanico (cilindro a gradini). Non indicare "funzionante in modo affidabile": le macchine avevano un difetto nel riporto. |
| …, Differenziale | "produzione di intere tabelle numeriche col metodo delle differenze" | OK | |
| …, Analitica | "memoria, unità di calcolo e istruzioni su schede perforate" | NON VERIFICATO | Descrizione generale corretta per quanto so, ma non verificata in questa sessione; controllare anche che corrisponda ai termini usati nell'app. |
| …, Turing | "Nel 1936 Turing definisce in astratto che cosa significa calcolare" | OK | |
| …, Omino | "programma memorizzato: istruzioni e dati condividono la stessa memoria" | OK | Coerente con la definizione di architettura di von Neumann. |
| …, Byte8 | "più vicino ai microcomputer reali" | NON VERIFICATO | Giudizio sull'app, non storico. |
| Ingranaggi, Antikythera | "calcola posizioni astronomiche e cicli del calendario" | NON VERIFICATO | Plausibile, non controllato. |
| Ingranaggi, Pascalina | "Molti secoli dopo… riporto automatico" | OK | |
| Ingranaggi, Differenziale | "ripete da sola lo stesso procedimento" | OK | |
| Programmare, Analitica | "il programma si separa dalla macchina" | NON VERIFICATO | Interpretazione; il legame con le schede (Jacquard) è dichiarato da Lovelace nelle note, non verificato qui. |
| Algoritmi, Hanoi | "la ricorsione" | OK | |
| Algoritmi, Langton / Vita | "regola semplicissima… comportamento complesso" | OK | |
| Cifrari, Scriptorium | "sistemi di cifratura classici" | DA RIVEDERE | Vedi §3: ADFGVX è del 1918, non "classico" in senso antico. |
| Cifrari, Enigma | "i rotori cambiano la sostituzione a ogni lettera battuta" | NON VERIFICATO | Descrizione corretta per quanto so; non controllata in questa sessione. |

## 3. Scriptorium Arcanum — i cinque sistemi

Elenco ricavato da note precedenti (Cesare, Polibio, ADFGVX, Bifido, Nichilista); **controllare che coincida con quello dell'app**.

| Sistema | Data / attribuzione | Esito |
|---|---|---|
| Cesare | c. 100-44 a.C. | OK (CrypTool) |
| Quadrato di Polibio | c. 200 a.C. (descritto da Polibio) | OK (CrypTool) |
| ADFGVX | 1918, usato dai tedeschi a fine prima guerra mondiale; decifrato da Georges Painvin. Inventore: Fritz Nebel (**non confermato dalla fonte consultata**) | OK / NON VERIFICATO |
| Cifrario bifido | Félix Delastelle, c. 1895 | NON VERIFICATO |
| Cifrario nichilista | Attribuzione a nichilisti russi, XIX secolo | NON VERIFICATO |

## 4. Da fare prima del contatto con Pisa

1. Decidere le correzioni: Leibniz (1694), Enigma (aeronautica; M3), Analitica (1837), Logica digitale (1854 vs 1937).
2. Cercare M3, Bifido, Nichilista, intervallo di costruzione di Antikythera e data/inventore di ADFGVX su fonti dedicate.
3. Confrontare le schede con i testi delle app (introduzioni storiche): le incoerenze tra sito e app sono più visibili di un errore di data.
4. Per ogni data finale, annotare la fonte in `da_verificare` o in una nota di lavoro.

## Fonti consultate

- Pascalina: https://en.wikipedia.org/wiki/Pascaline
- Leibniz: https://en.wikipedia.org/wiki/Stepped_reckoner
- Jacquard: https://en.wikipedia.org/wiki/Jacquard_machine
- Babbage e Lovelace: https://spectrum.ieee.org/charles-babbage-difference-engine
- Boole: https://en.wikipedia.org/wiki/Boole
- Turing: https://www.historyofinformation.com/detail.php?entryid=735
- Von Neumann: https://en.wikipedia.org/wiki/Von_Neumann_model
- Little Man Computer: https://en.wikipedia.org/wiki/Little_Man_Computer
- Enigma (brevetto, M4): https://www.dpma.de/en/explore/milestones/computer-pioneers/enigma
- Storia della crittografia: https://cryptool.org/en/education/history
- Hanoi: https://mathshistory.st-andrews.ac.uk/Extras/Hanoi/
- Vita: https://en.wikipedia.org/wiki/Conway%27s_Game_of_Life
- Langton: https://en.wikipedia.org/wiki/Langton%27s_ant
- Logo: https://en.wikipedia.org/wiki/Logo_(programming_language)
- Antikythera: https://www.livescience.com/antikythera-mechanism-start-date-found
