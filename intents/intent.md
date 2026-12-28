# Postilla: Intent

## Problem

Obsidian non permette di aggiungere commenti al testo: l'alternativa nativa sono le note a piè di pagina. Queste però rendono lo studio macchinoso, perché costringono a spostarsi avanti e indietro per appuntare domande e risposte. L'obiettivo è avere qualcosa di simile a Notion o ReBrain.

Al momento il plugin migliore è Document Comments, ma la sua UX su tablet è carente:

- tratta il dispositivo come un telefono: nessun commento accanto al testo;
- per aggiungere un commento bisogna selezionare, trovare il comando nella barra, scrivere in una finestra e poi cercare il risultato nella sidebar;
- segna il testo commentato con una riga inferiore, che si confonde con le sottolineature vere.

## Solution

Postilla, un plugin proprio, con interfaccia e identità nuove. Aggiungere, leggere e rispondere avviene sempre accanto al testo, senza aprire la sidebar.

### Aggiungere un commento

1. L'utente seleziona il testo.
2. Su tablet compare un pulsante "Aggiungi commento" sotto la selezione, senza coprire il menu di sistema. Su desktop c'è la voce "Aggiungi commento" nel menu contestuale di Obsidian. Lo stesso comando si può aggiungere alla barra degli strumenti.
3. Si apre un popup accanto al testo, con il campo già attivo.
4. L'utente scrive e invia. Il popup mostra il commento salvato e accanto al testo compare l'icona.

### Leggere e rispondere

- Un'icona accanto al testo segnala il commento, su tablet (verticale e orizzontale) e su desktop.
- Toccando l'icona o il testo commentato si apre il popup con il commento, le risposte e il campo per rispondere.
- Dal popup si può anche modificare, risolvere, riaprire ed eliminare.
- Il testo della nota non si restringe: non c'è una colonna di card. Solo se il margine destro è troppo stretto si aggiunge lo spazio che manca per l'icona.
- Se una riga contiene più commenti, compare una sola icona con il conteggio. Toccandola, il popup li elenca nell'ordine in cui appaiono nel testo.

### Commenti sovrapposti e orfani

- **Sovrapposti**: se la selezione tocca, anche solo in parte, un testo già commentato, la creazione è bloccata e un avviso spiega il motivo.
- **Orfani**: cancellando tutto il testo commentato si cancella anche il commento, risposte comprese. È un'unica operazione, quindi un solo Annulla ripristina entrambi. Un avviso lo segnala e contiene il pulsante "Annulla".
- **Taglia e incolla**: spostare il testo commentato all'interno della nota conserva il commento.
- **Modifiche esterne**: se la nota è cambiata fuori da Obsidian o mentre Postilla non era attivo, un commento può perdere il collegamento con il suo testo. Alla successiva apertura in modifica, Postilla cerca quel testo: se lo trova una volta ricollega il commento, se non lo trova lo elimina con un avviso che permette di annullare, se non è sicuro non cambia nulla e avvisa.

### Stile del testo

| Caso                                  | Aspetto                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------ |
| Commentato o aperto                   | Sfondo giallo                                                                        |
| Parola evidenziata dentro un commento | Ignora la parola evidenziata e imposta un colore giallo tenuo per il resto del testo |
| Commento risolto                      | Sfondo giallo. L'icona è sbiadita e contiene un segno di spunta                      |

Se il testo commentato è interamente evidenziato, lo sfondo non cambia e il commento si riconosce dall'icona.

### Passi di sviluppo

1. Creare il progetto e installarlo nel vault `personale` dell'autore.
2. Leggere e scrivere il formato di Document Comments, con test automatici.
3. Mostrare lo stile del testo nell'editor.
4. Aggiungere icona e popup per leggere, rispondere, modificare, risolvere ed eliminare.
5. Aggiungere il pulsante sulla selezione, la voce di menu e il comando.
6. Provare su tablet e desktop, poi correggere.

### Criteri di accettazione

- Su tablet, dopo la selezione, basta un tocco per iniziare a scrivere il commento.
- L'intero ciclo (aggiungere, leggere, rispondere, modificare, risolvere, eliminare) funziona senza sidebar, con la nota in modifica, in verticale e in orizzontale.
- Un commento creato su tablet compare identico su desktop dopo la sincronizzazione, e viceversa.
- Evidenziazione e commento si distinguono anche sulla stessa parola, con tema chiaro e scuro.
- Eliminare un commento riporta la nota al testo originale, senza marcatori residui.
- Due commenti sulla stessa riga mostrano una sola icona con il numero 2, e dal popup si raggiungono entrambi.
- Non è possibile creare un commento su un testo già commentato.
- Cancellare il testo commentato elimina anche il commento, e Annulla li ripristina insieme.

## Target Users and Systems Involved

- **Utente iniziale**: Michele, per uso personale e test. In seguito, gli utenti della directory dei plugin di Obsidian.
- **Dispositivi**: tablet in verticale e orizzontale, e desktop. Le prove si fanno su iPad Mini, ma il plugin deve funzionare su qualsiasi tablet, Android compreso.
- **Sistemi**: Obsidian in modifica (Live Preview e sorgente), vault sincronizzato con iCloud.
- **Riferimento tecnico**: [Document Comments](https://github.com/kylemcd/obsidian-document-comments), licenza MIT.

## Constraints

- I commenti vivono dentro la nota, nello stesso formato di Document Comments: `<!--c:ID-->testo<!--/c:ID-->` per il passaggio e un blocco `<!--co:ID ...-->` per la conversazione.
- Il progetto è autonomo. Dal codice di Document Comments si riusa solo la gestione del formato, conservando la nota di licenza MIT. L'interfaccia è nuova.
- Durante i test Document Comments va disattivato: entrambi agirebbero sugli stessi marcatori.
- Il codice va scritto da subito secondo le linee guida per la pubblicazione, senza dipendere da funzioni solo desktop.
- Il nome è Postilla, con ID `postilla`.
- Il layout si adatta allo spazio disponibile, senza misure o comportamenti legati a un modello di tablet. Finché non c'è una prova su Android, il supporto va dichiarato come non verificato.
- Le aree da toccare misurano almeno 44px e il campo di testo usa almeno 16px.
- Fuori dalla prima versione: modalità lettura, sidebar, impostazioni per colore e autore, commenti sui PDF, creazione di commenti in tabelle, blocchi di codice, proprietà e contenuti incorporati, ottimizzazione per telefono.

## Open Questions

Nessuna.
