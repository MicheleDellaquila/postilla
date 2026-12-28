# Postilla

Plugin per Obsidian: commenti accanto al testo, da leggere e a cui rispondere senza lasciare la nota.

**Stato: in sviluppo.** I commenti si creano, si leggono, si modificano, si risolvono e si eliminano dal popup. Seguono il testo quando lo si cancella, si taglia, si trascina o si riscrive. I commenti che perdono il testo fuori da Obsidian non sono ancora gestiti.

## Sviluppo

Serve [Bun](https://bun.sh). Copia `.env.example` in `.env` e indica il percorso del vault.

- `bun install`: scarica le dipendenze.
- `bun run check`: controllo dei tipi, lint e test.
- `bun run build`: compila in `dist/`.
- `bun run install:vault`: esegue i controlli, compila e copia il plugin nel vault.

## Crediti

La gestione del formato dei commenti deriva da [Document Comments](https://github.com/kylemcd/obsidian-document-comments) di Kyle McDonald, licenza MIT.
