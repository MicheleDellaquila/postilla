# Postilla: Spec

Traduce in requisiti verificabili quanto deciso nell'[intent](intent.md).

## Goals

| ID  | Obiettivo                           | Misura                                                                                                 |
| --- | ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| G1  | Commentare è immediato              | Dopo la selezione, un tocco apre il popup con il campo attivo. Un secondo tocco salva                  |
| G2  | Non si lascia mai la nota           | Zero aperture di sidebar o finestre a tutto schermo nell'intero ciclo di un commento                   |
| G3  | Il popup risponde subito            | Si apre entro 100 ms dal tocco                                                                         |
| G4  | Le note lunghe restano fluide       | Con 10.000 parole e 100 commenti, digitare un carattere non aggiunge più di 16 ms di lavoro del plugin |
| G5  | Nessuna perdita di dati             | In tutti i test, creare e poi eliminare un commento restituisce una nota identica byte per byte        |
| G6  | Compatibilità con Document Comments | Il 100% dei commenti di prova si legge e si riscrive senza perdere attributi, risposte o reazioni      |

## Requirements

### Creazione

- **RF-1**: con una selezione non vuota, su dispositivi touch compare il pulsante "Aggiungi commento" sotto la selezione. Se sotto non c'è spazio, si sposta dove non copre né il testo selezionato né il menu di sistema.
- **RF-2**: toccare il pulsante non fa perdere la selezione. L'intervallo viene memorizzato prima di spostare il focus sul campo.
- **RF-3**: su desktop il menu contestuale di Obsidian contiene "Aggiungi commento" quando c'è una selezione.
- **RF-4**: esiste un solo comando, "Aggiungi commento". Si può aggiungere alla barra degli strumenti mobile e associare a una scorciatoia.
- **RF-5**: senza selezione, il comando mostra l'avviso "Seleziona il testo da commentare".
- **RF-6**: se la selezione tocca, anche in parte, un testo già commentato, aperto o risolto, il commento non viene creato e compare l'avviso "Questo testo ha già un commento". Due passaggi adiacenti, senza caratteri in comune, sono ammessi.
- **RF-7**: un commento vuoto o di soli spazi non si può inviare.
- **RF-9**: nella prima versione non si creano commenti in blocchi di codice, tabelle, proprietà e contenuti incorporati. Un avviso lo spiega. I commenti già presenti in codice e tabelle restano intatti nel file.

### Consultazione e gestione

- **RF-10**: ogni riga visiva in cui inizia almeno un commento mostra un'icona nel margine destro. Con due o più commenti l'icona è una sola e riporta il loro numero. Il conteggio include i risolti ed esclude le risposte. Se tutti i commenti della riga sono risolti l'icona è sbiadita e, quando il commento è uno solo, contiene un segno di spunta.
- **RF-11**: toccare l'icona apre il popup. Con più commenti, il popup li elenca nell'ordine del testo.
- **RF-12**: toccare il testo commentato apre direttamente quel commento.
- **RF-13**: il popup mostra autore, data, testo, risposte e campo per rispondere.
- **RF-14**: dal popup si può modificare o eliminare il commento e ogni risposta, risolvere e riaprire. Eliminare il commento iniziale elimina l'intera conversazione. Dopo ogni eliminazione compare un avviso con "Annulla".
- **RF-15**: il popup si chiude toccando fuori, con Esc o con il pulsante di chiusura. Un testo non inviato resta disponibile finché la nota è aperta.
- **RF-16**: Invio va a capo. Il pulsante "Invia" oppure Cmd/Ctrl+Invio salva.

### Cancellazione e commenti orfani

- **RF-17**: eliminare un commento rimuove i due marcatori, il blocco della conversazione e gli eventuali caratteri di servizio aggiunti dal plugin.
- **RF-18**: cancellare tutto il testo commentato rimuove il commento nella stessa operazione. Un solo Annulla ripristina testo, marcatori e conversazione. Un avviso segnala l'eliminazione e contiene il pulsante "Annulla".
- **RF-19**: cancellare solo una parte del testo commentato conserva il commento sul testo rimasto. Riscrivere il testo commentato conserva il commento sul testo nuovo.
- **RF-20**: tagliare e incollare il testo commentato nella stessa nota conserva il commento, da tastiera, dal menu o dalla barra degli strumenti, anche se cambia il tipo di elenco. Il taglio non mostra avvisi. Se non viene incollato, il commento resta rimosso. Copiare e incollare non duplica il commento. Trascinare il testo vale come taglia e incolla. Dove un commento non è ammesso (RF-9) si incolla solo il testo.
- **RF-21**: se modifichi la nota al di fuori di Obsidian o mentre Postilla non era attivo (hai chiuso obsidian), un commento può perdere il collegamento con il suo testo. Quando la nota si apre in modifica, Postilla cerca quel testo, di cui conserva una copia in `quote`, aggiornata quando riscrivi il testo commentato:
  - **lo trova una volta**: ricollega il commento;
  - **non lo trova**: elimina il commento e mostra un avviso con "Annulla", che resta finché non lo tocchi;
  - **non è sicuro**, perché il testo compare più volte, è cambiato solo in maiuscole, punteggiatura o formattazione, è già commentato, o la copia manca: non cambia nulla e avvisa. Vale anche quando i commenti da cercare sono più di 25 o la nota ne ha più di 250, per non cancellare in massa.

### Compatibilità

- **RF-23**: se Document Comments è attivo, compare un avviso che invita a disattivarlo.

### Requisiti non funzionali

- **RNF-1, dispositivi**: funziona con la nota in modifica (Live Preview e sorgente), su desktop e tablet, in verticale, orizzontale e finestra divisa. Il layout dipende dallo spazio del riquadro, mai dal modello.
- **RNF-2, supporto dichiarato**: iPad Mini è il dispositivo di prova. Android resta "non verificato" finché non viene provato. Su telefono valgono gli stessi comportamenti touch, senza ottimizzazioni.
- **RNF-3, tocco**: ogni comando del popup, il pulsante "Aggiungi commento" e l'icona hanno un'area di almeno 44 × 44 px. I campi usano almeno 16 px, così iOS non ingrandisce la pagina.
- **RNF-4, tastiera a schermo**: campo e pulsante "Invia" restano visibili quando la tastiera è aperta.
- **RNF-5, accessibilità**: icone con etichetta, popup usabile da tastiera, dove Tab non esce verso la nota, focus restituito alla nota alla chiusura. Il contrasto del testo commentato è almeno 4,5:1 con tema chiaro e scuro.
- **RNF-6, integrità**: ogni scrittura parte dal contenuto aggiornato della nota e tocca solo i caratteri necessari. In caso di dubbio il plugin non scrive.
- **RNF-7, privacy**: nessuna connessione di rete e nessuna telemetria. I commenti stanno solo nella nota, mai in `data.json`.
- **RNF-8, pubblicazione**: ID `postilla`, `isDesktopOnly: false`, nessuna API di Node o Electron, licenza MIT con la nota di copyright di Kyle McDonald per il codice riusato.
- **RNF-9, qualità**: controllo dei tipi, lint con le regole per plugin Obsidian e test automatici devono passare prima di ogni installazione.

## Design System

### Contesto

```mermaid
flowchart LR
    U["Utente<br/>tablet o desktop"] -->|commenta e risponde| P["Postilla<br/>plugin"]
    P -->|legge e scrive| O["Nota Obsidian"]
```

### Formato dei dati

```markdown
Il progetto <!--c:k3f9a-->parte a gennaio<!--/c:k3f9a--> con la prima versione.
<!--co:k3f9a by:me at:2026-12-23T10:00:00.000Z status:open quote:"parte a gennaio"
me (2026-12-23T10:00:00.000Z): Quale settimana?
me (2026-12-23T10:05:00.000Z): La seconda.
-->
```

- L'ID ha 5 caratteri, lettere minuscole e cifre, ed è unico nella nota.
- L'autore dei nuovi commenti è sempre `me`, il valore predefinito di Document Comments. Gli altri autori già presenti si conservano.
- `status` vale `open` o `resolved`.
- Ogni voce sta su una riga. Gli a capo si salvano come `\n` e la sequenza `-->` viene spezzata, perché chiuderebbe il blocco.
- Se il passaggio apre un paragrafo, un elenco o una citazione, prima del marcatore va uno spazio a larghezza zero (U+200B), rimosso insieme al commento.
- Riferimenti a righe di codice non hanno interfaccia, ma si conservano. Quando si elimina una risposta, gli indici delle reazioni alle risposte successive si aggiornano.
- I marcatori scritti come esempio in un blocco di codice non sono commenti.

### Flusso di creazione

```mermaid
flowchart TD
    A["Selezione del testo"] --> B{"Dispositivo"}
    B -->|touch| C["Pulsante Aggiungi commento"]
    B -->|desktop| D["Menu contestuale"]
    C --> E{"Selezione valida?"}
    D --> E
    E -->|no| F["Avviso, nessuna scrittura"]
    E -->|sì| G{"Tocca un commento esistente?"}
    G -->|sì| F
    G -->|no| H["Popup con campo attivo"]
    H -->|Invia| I["Scrive marcatori e conversazione"]
    I --> J["Icona accanto al testo"]
    H -->|chiude| K["Bozza conservata"]
```

### Ciclo di vita del commento

```mermaid
stateDiagram-v2
    [*] --> Bozza: Aggiungi commento
    Bozza --> Aperto: Invia
    Aperto --> Aperto: rispondi o modifica
    Aperto --> Risolto: Risolvi
    Risolto --> Aperto: Riapri
    Aperto --> Eliminato: elimina o cancella il testo
    Risolto --> Eliminato: elimina o cancella il testo
    Eliminato --> Aperto: Annulla, se era aperto
    Eliminato --> Risolto: Annulla, se era risolto
    Eliminato --> [*]
```

### Stile

| Caso                                   | Aspetto                                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------------------- |
| Commentato o aperto nel popup          | Sfondo giallo, opacità iniziale 25%                                                     |
| Con una parola evidenziata all'interno | La parola mantiene la sua evidenziazione. Il resto è giallo tenue, opacità iniziale 12% |
| Tutto evidenziato                      | Nessun cambiamento allo sfondo. Il commento si riconosce dall'icona                     |
| Risolto                                | Sfondo giallo, come un commento aperto. Lo stato si riconosce dall'icona (RF-10)        |

Le opacità si regolano durante le prove su iPad, con tema chiaro e scuro.

### Layout

- **Popup**: largo 340 px, o quanto il riquadro meno 16 px per lato se lo spazio è minore. Si apre sotto il passaggio, oppure sopra se sotto non entra. Se il contenuto è lungo, scorre all'interno e il campo resta visibile.
- **Icona**: disegno di 20 px nel margine destro, allineato alla riga. Per i risolti l'opacità è 70%, così il contrasto resta sopra 3:1 anche con il tema chiaro. Dove l'area di tocco si sovrappone al testo, il tocco vale per il testo.
- **Margine**: il testo non viene spostato. Solo se il margine destro è inferiore a 28 px, le note con commenti ricevono lo spazio mancante per l'icona.
- **Aspetto**: caratteri, sfondi e bordi usano le variabili CSS di Obsidian, così seguono il tema attivo.

### Verifica

| Prova                                                        | Dove                                           | Requisiti                                    |
| ------------------------------------------------------------ | ---------------------------------------------- | -------------------------------------------- |
| Lettura e riscrittura del formato, creazione ed eliminazione | Test automatici                                | G5, G6, RF-17, RNF-6                         |
| Sovrapposizioni, orfani, taglia e incolla, Annulla           | Test automatici                                | RF-6, da RF-18 a RF-21                       |
| Ciclo completo con il tocco                                  | iPad Mini, verticale, orizzontale e Split View | G1, G2, da RF-1 a RF-16, RNF-1, RNF-3, RNF-4 |
| Ciclo completo con mouse e tastiera                          | Desktop                                        | da RF-3 a RF-16, RNF-5                       |
| Stili con tema chiaro e scuro                                | iPad Mini e desktop                            | Tabella Stile, RNF-5                         |
| Commento creato su un dispositivo e aperto sull'altro        | iPad Mini e desktop, con iCloud                | G6, RNF-6                                    |
| Nota da 10.000 parole con 100 commenti                       | iPad Mini                                      | G3, G4                                       |

La prima versione è pronta quando tutte le prove passano. Le prove che cancellano dati si fanno prima su note create apposta, non sulle note reali del vault `personale`.
