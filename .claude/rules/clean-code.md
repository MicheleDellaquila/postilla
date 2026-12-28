---
paths:
  - "src/**/*.{ts,tsx,js,jsx}"
---

# Clean Code

Applica queste regole a ogni funzione, classe e modulo che scrivi o modifichi. Hai finito quando ogni unità toccata le rispetta tutte. Se un'unità ne viola una, rifattorizzala prima di chiudere.

- **Singola responsabilità (SRP)**: ogni classe, modulo e funzione ha un solo motivo per cambiare. Dai un nome alla sua responsabilità prima di scriverla: se ti servono due nomi, sono due unità.
- **Regola dei passi (stepdown)**: il codice si legge dall'alto verso il basso, dal concetto astratto a quello concreto. Ogni funzione sta subito sotto quella che la chiama.
- **Stesso livello di astrazione**: dentro una funzione, tutte le istruzioni stanno allo stesso livello. Porta i dettagli più bassi in una funzione con un nome.
- **Funzioni corte**: corpo al massimo 20 righe.
- **Pochi argomenti**: al massimo 3. Se ne servono di più, raggruppali in un oggetto con un nome.
- **Argomenti di dati**: un booleano che sceglie il comportamento vuol dire che la funzione fa due cose. Dividila in due funzioni con nomi espliciti.
- **Valori concreti**: restituisci e passa sempre un valore vero, così l'origine di un errore resta rintracciabile. Per un errore lancia un'eccezione e gestiscila con `try/catch` dove hai il contesto. Per un risultato vuoto restituisci il vuoto del tipo atteso (`""`, `[]`, `{}`). Se un'API esterna restituisce `null`, convertilo subito in uno di questi.
- **Commenti**: scrivi un commento quando il codice da solo non riesce a esprimersi (es. avvertenze, documentazione libreria).

## Esempi

SRP: `Version` cambia solo se cambia il modo in cui si rappresenta una versione.

```javascript
class Version {
  getMajorVersionNumber()
  getMinorVersionNumber()
  getBuildNumber()
}
```

Stesso livello di astrazione: queste righe mescolano tre livelli.

```javascript
const elapsedDays = getElapsedDays(startDate, endDate); // alto
const interestEarned = elapsedDays / DAYS_IN_A_YEAR;    // basso
const pagePathName = PathParser.render(pagePath);       // medio
```

La riga bassa diventa `calculateInterest(elapsedDays)`, così ogni riga si legge allo stesso livello.

Argomenti di dati: al posto di `render(isSuite)` scrivi `renderForSuite()` e `renderForSingleTest()`.
