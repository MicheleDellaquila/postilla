# Plan: postilla (from intent.md)

Come costruire la prima versione di Postilla. Il perché sta nell'[intent](intent.md), i requisiti citati (RF, RNF, G) nella [spec](spec.md).

## Files that change

### Progetto, fuori dal vault
Il progetto deve essere creato nel desktop, con un repository `git` proprio. Nel vault arrivano solo i file compilati, così iCloud non sincronizza le dipendenze.

| File                                                                                   | Contenuto                                                                                                             |
| -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `manifest.json`, `versions.json`, `package.json`, `tsconfig.json`, `eslint.config.mjs` | Configurazione del plugin e degli strumenti                                                                           |
| `LICENSE`, `README.md`                                                                 | Licenza MIT con la nota di Kyle McDonald, istruzioni e limiti                                                         |
| `scripts/build.ts`, `scripts/install.ts`                                               | Compilano il plugin e lo copiano nel vault                                                                            |
| `src/main.ts`                                                                          | Avvio, comando, voce di menu, avviso su Document Comments                                                             |
| `src/format/`                                                                          | Lettura e scrittura del formato, da Document Comments                                                                 |
| `src/comments/edits.ts`                                                                | Crea, risponde, modifica, risolve, elimina. Parte da `edits.ts` di Document Comments, senza reazioni nell'interfaccia |
| `src/comments/selection.ts`                                                            | Decide se una selezione si può commentare                                                                             |
| `src/comments/user-edits.ts`                                                           | Cancellazione, taglia, copia e incolla                                                                                |
| `src/comments/orphans.ts`                                                              | Controllo dei commenti scollegati all'apertura                                                                        |
| `src/editor/state.ts`                                                                  | Commenti della nota aperta, aggiornati a ogni modifica                                                                |
| `src/editor/decorations.ts`                                                            | Sfondo giallo e marcatori nascosti                                                                                    |
| `src/editor/icons.ts`                                                                  | Icona nel margine e conteggio                                                                                         |
| `src/ui/popup.ts`                                                                      | Popup, risposte e bozze                                                                                               |
| `src/ui/add-button.ts`                                                                 | Pulsante "Aggiungi commento" sulla selezione                                                                          |
| `styles.css`                                                                           | Stile di testo, icona, popup e pulsante                                                                               |
| `test/`                                                                                | Test automatici e note di esempio                                                                                     |

### Vault `personale`

| File                               | Modifica                                                                        |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `.obsidian/plugins/postilla/`      | Nuova cartella con `main.js`, `manifest.json` e `styles.css`                    |
| `.obsidian/community-plugins.json` | Lo aggiorna Obsidian quando si attiva Postilla e si disattiva Document Comments |
| `Inbox/Prova Postilla.md`          | Nota temporanea per le prove, da eliminare alla fine                            |

## Order of work

Si passa al punto successivo solo quando quello corrente è "fatto". Le parti più incerte vengono per prime.

1. **Preparare il progetto.** Creare repository, configurazione, build e installazione con Bun, che è già sul Mac. Disattivare Document Comments e installare un Postilla vuoto.
   - Fatto quando: il plugin si attiva su Mac e iPad Mini senza errori.

2. **Provare il tocco su iPad.** Realizzare una versione minima di pulsante e popup, che non scrive nulla nella nota. È il punto più rischioso: se non funziona, va rivista l'interazione prima di costruire il resto (RF-1, RF-2, RNF-4).
   - Fatto quando: su iPad, in verticale, orizzontale e Split View, si seleziona, si tocca il pulsante e la tastiera si apre con il campo visibile. Il menu di iOS non copre il pulsante.

3. **Leggere e scrivere il formato.** Portare i moduli del formato con i loro test, poi aggiungere le operazioni sui commenti e le regole sulla selezione (RF-6, RF-7, RF-9, RF-14, RF-17).
   - Fatto quando: i test passano, e creare e poi eliminare un commento restituisce la nota identica (G5, G6).

4. **Mostrare i commenti nel testo.** Colorare il testo secondo la tabella Stile della spec. In Live Preview i marcatori sono nascosti e il cursore li salta. In modalità sorgente restano visibili.
   - Fatto quando: tutti i casi della tabella sono corretti con tema chiaro e scuro.

5. **Aggiungere icona e popup.** Icona con conteggio, elenco dei commenti, risposte, modifica, risoluzione, eliminazione e bozze (da RF-10 a RF-16).
   - Fatto quando: su un commento già presente si può fare tutto dal popup, e Annulla ripristina ogni operazione.

6. **Collegare la creazione.** Unire il pulsante del punto 2, la voce di menu e il comando alla scrittura vera (da RF-1 a RF-9).
   - Fatto quando: un commento si crea da pulsante, menu e comando, e ogni selezione non valida mostra il suo avviso.

7. **Gestire le modifiche al testo.** Cancellazione totale o parziale, taglia e incolla, copia (da RF-18 a RF-20).
   - Fatto quando: i test passano e un solo Annulla riporta testo e commento.

8. **Gestire i commenti scollegati.** Controllo all'apertura della nota (RF-21) e avviso se Document Comments è attivo (RF-23). Viene per ultimo perché è l'unica parte che cancella senza un gesto dell'utente.
   - Fatto quando: i tre casi (trovato, non trovato, non sicuro) si comportano come da spec sulla nota di prova.

9. **Verificare tutto e correggere.** Eseguire le prove della sezione Proof, regolare le opacità, scrivere il README ed eliminare la nota di prova.
   - Fatto quando: tutte le prove passano. Solo allora si usa Postilla sulle note vere.

## Risks

| Rischio                                                  | Come lo riduciamo                                                                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Il menu di selezione di iOS copre il pulsante            | Prova al punto 2. Se resta coperto, si sposta il pulsante. Il comando nella barra degli strumenti resta come alternativa                                |
| Su iPad la tastiera non si apre da sola                  | Il campo riceve il focus durante il tocco, senza attese. Si verifica al punto 2                                                                         |
| Un errore rovina o cancella testo                        | Copia del vault prima della prima installazione, prove solo sulla nota di prova fino al punto 9, test sulla nota identica                               |
| Il controllo all'apertura elimina un commento per errore | Elimina solo se il testo non c'è più, sempre con un avviso e "Annulla". Nel dubbio non cambia nulla                                                     |
| La nota arriva da iCloud mentre è aperta                 | Postilla rilegge i commenti a ogni modifica e il controllo parte solo all'apertura. Se il contenuto cambia durante una scrittura, l'operazione si ferma |
| Le note lunghe rallentano                                | Si ricalcola solo quando il testo cambia e si disegnano solo le icone visibili. Si misura al punto 5                                                    |
| Il tema o altri plugin cambiano l'aspetto                | Classi CSS con prefisso `postilla-` e variabili di Obsidian. Prova con gli snippet già attivi nel vault                                                 |
| Postilla non piace o non funziona                        | Si disattiva: i commenti restano nella nota e si leggono con Document Comments                                                                          |

## Proof

### Automatiche

Un solo comando, `bun run check`, esegue controllo dei tipi, lint e test. L'installazione parte solo se passa.

- [x] I commenti di esempio di Document Comments si leggono e si riscrivono senza perdite (G6).
- [x] Creare e poi eliminare un commento restituisce una nota identica byte per byte (G5).
- [x] Le selezioni sovrapposte o non ammesse non modificano la nota (RF-6, RF-9).
- [x] Cancella, taglia, copia, incolla e Annulla rispettano le regole (da RF-18 a RF-20).
- [x] I tre casi dei commenti scollegati danno il risultato previsto (RF-21).

### A mano

- [x] **iPad Mini**: ciclo completo in verticale, orizzontale e Split View, senza sidebar (G1, G2).
- [x] **iPad Mini**: con la tastiera aperta, campo e "Invia" restano visibili (RNF-4).
- [x] **Mac**: ciclo completo con mouse, e popup usabile da tastiera (RNF-5).
- [x] **Entrambi**: tutti i casi della tabella Stile con tema chiaro e scuro.
- [x] **Entrambi**: un commento creato su iPad compare identico su Mac, e viceversa.
- [x] **Entrambi**: due commenti sulla stessa riga mostrano una sola icona con il numero 2 (RF-10).
- [x] **iPad Mini**: nota da 10.000 parole con 100 commenti, popup entro 100 ms e digitazione entro 16 ms (G3, G4).

Android non rientra in queste prove, quindi nel README resta "non verificato".
