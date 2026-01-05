# TODO: Migrazione tipi Zod a `z.infer`

Contesto: Errori ricorrenti con `z.infer` via namespace; soluzione attuale usa alias tipizzato di Zod.

Azioni:

- Standardizzare uso di `import type { infer as ZInfer } from 'zod'` e tipizzare come `ZInfer<typeof Schema>`.
- Sostituire gradualmente `ReturnType<typeof schema.parse>` nei moduli con `ZInfer`.
- Dopo upgrade toolchain (TS + eslint), valutare ritorno a `z.infer` nativo.

Check rapido:

- Eseguire `npm run typecheck` dopo sostituzioni.
- Aggiornare eventuali snapshot se cambiano minimi dettagli (non previsto).

Note:

- Evitare mescolare `z.infer` e `ZInfer` nello stesso file durante la transizione.
- Documentare eventuali differenze tra `_output` e parse transforms se introdotte in futuro.
