# Postilla

Plugin per Obsidian: commenti accanto al testo, da leggere e a cui rispondere senza lasciare la nota. È pensato prima di tutto per il tablet, e funziona allo stesso modo su desktop.

**Stato: 0.0.1, in prova.** Non è ancora nel catalogo dei plugin di Obsidian.

## Come si usa

Postilla funziona con la nota in modifica, in Live Preview e in modalità sorgente.

- **Commentare su tablet**: seleziona il testo e tocca "Aggiungi commento" sotto la selezione.
- **Commentare su desktop**: seleziona il testo, clic destro, "Aggiungi commento".
- **Da comando**: "Aggiungi commento" si può associare a una scorciatoia o aggiungere alla barra degli strumenti mobile.
- **Leggere e rispondere**: tocca il testo giallo o l'icona nel margine. Se sulla riga ci sono più commenti, l'icona mostra quanti sono.
- **Inviare**: pulsante "Invia", oppure Cmd/Ctrl+Invio. Invio da solo va a capo.
- **Risolvere**: il segno di spunta nel popup. L'icona del commento diventa sbiadita e si può sempre riaprire.
- **Annullare**: dopo un'eliminazione compare un avviso con "Annulla".

## Cosa succede quando modifichi il testo

- Se riscrivi o accorci il testo commentato, il commento resta.
- Se lo tagli e lo incolli nella stessa nota, il commento lo segue. Se lo copi, il commento non si duplica.
- Se lo cancelli tutto, anche il commento viene eliminato.
- Se la nota cambia fuori da Obsidian e un commento perde il suo testo, Postilla lo cerca quando apri la nota in modifica. Se lo trova una volta sola lo ricollega, se non c'è più elimina il commento con un avviso per annullare, se non è sicuro avvisa e non cambia nulla.

## Limiti

- In modalità lettura i commenti non si vedono.
- Non si può commentare un testo che ha già un commento, né blocchi di codice, tabelle, formule su più righe, blocchi HTML, proprietà e contenuti incorporati.
- Tagliare un testo e incollarlo in un'altra nota non porta con sé il commento.
- I commenti di Document Comments su righe di codice restano nel file, ma non si vedono.

| Dispositivo        | Stato                                         |
| ------------------ | --------------------------------------------- |
| Mac                | Provato                                       |
| iPad Mini          | Provato                                       |
| Altri iPad, iPhone | Non verificati, stessi comportamenti al tocco |
| Android            | Non verificato                                |
| Windows, Linux     | Non verificati                                |

## Dove sono i commenti

Nella nota stessa, in commenti HTML che Obsidian non mostra. Non ci sono file aggiuntivi, connessioni di rete o telemetria. Se disattivi Postilla, i commenti restano nella nota.

```markdown
Il progetto <!--c:k3f9a-->parte a gennaio<!--/c:k3f9a--> con la prima versione.
<!--co:k3f9a by:me at:2026-12-23T10:00:00.000Z status:open quote:"parte a gennaio"
me (2026-12-23T10:00:00.000Z): Quale settimana?
-->
```

Il formato è quello di [Document Comments](https://github.com/kylemcd/obsidian-document-comments), quindi i due plugin leggono gli stessi commenti. Non tenerli attivi insieme: Postilla ti avvisa se succede.

## Sviluppo

Serve [Bun](https://bun.sh). Copia `.env.example` in `.env` e indica il percorso del vault.

- `bun install`: scarica le dipendenze.
- `bun run check`: controllo dei tipi, lint e test.
- `bun run build`: compila in `dist/`.
- `bun run install:vault`: esegue i controlli, compila e copia il plugin nel vault.

Requisiti e scelte di progetto sono in [`intents/`](intents/).

## Crediti

La gestione del formato dei commenti deriva da [Document Comments](https://github.com/kylemcd/obsidian-document-comments) di Kyle McDonald, licenza MIT.
