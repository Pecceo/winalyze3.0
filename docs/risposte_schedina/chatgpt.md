**Verdetto sintetico**

La logica della “Schedina” è una buona base: è coerente, ha profili davvero differenziati tra singola e bomba, rispetta il non-riuso globale della stessa pick per `id`, impedisce più di una pick dello stesso fixture nella stessa schedina, e gestisce bene lo stato `insufficient`. Però oggi è un selettore **greedy e locale**, non un ottimizzatore globale: quando il pool è scarso, sporco o molto sbilanciato, può sacrificare qualità, cannibalizzare le schedine finali e lasciare ancora troppa dipendenza cross-ticket dallo stesso evento. Inoltre la value logic è in parte **doppio-conteggio** di EV/edge, e il pool viene già pre-filtrato a monte con uno score unico generico, che può penalizzare proprio la singola.

**Punti forti**

Il cuore dello scoring è chiaro e leggibile: per ogni candidata vengono calcolati score diversi per `singola`, `doppia`, `tris`, `poker`, `multipla`, `bomba`, combinando `modelProbability`, `expectedValue`, `edge`, `confidence` e `oddFit`, tutti normalizzati e clampati in `[0,1]`. Questo rende il sistema stabile e facile da tarare.

La differenziazione tra profili esiste davvero. La `singola` pesa soprattutto **value** ed **edge** (`0.38 + 0.18`), mentre la `bomba` pesa soprattutto **probabilità** e **confidence** (`0.44 + 0.27`), con target quota che scende da `2.45` a `1.55`. Quindi, a livello di formula, la singola è più “value standalone”, la bomba più “stabilità/profilo prudente”. Il test dedicato lo conferma: la bomba prende pick stabili, la singola si tiene la longshot ad alto valore atteso.

I vincoli principali richiesti dal prodotto sono implementati bene: build order per scarsità (`bomba → multipla → poker → tris → doppia → singola`), numero gambe corretto per ticket, hard block della stessa `id` tra schedine diverse e hard block di più pick dello stesso `fixtureId` dentro la stessa schedina. Anche `bomba` da 6 eventi, quando il pool basta, è coperta dai test.

Il read model SQL è pulito: prende solo pending future da `prediction_ai`, esclude quote troppo basse (`odd > 1.15`), impone `expectedValue > 0`, normalizza la confidence e costruisce una graduatoria di candidate coerente col dominio.

**Rischi o bug potenziali, ordinati per severità**

1. **Le schedine insufficient consumano comunque il pool residuo.**
   Questo è il rischio più pesante lato UX/prodotto. Nel loop di costruzione, le pick selezionate vengono sempre marcate come usate, anche se il ticket non raggiunge `requiredLegs` e quindi finisce `insufficient`. Risultato: con pool scarso, una schedina parziale può “mangiarsi” pick che avrebbero permesso di avere almeno una singola o una doppia pronta. Esempio tipico: dopo una `bomba` pronta, una `multipla` parziale da 1-2 pick blocca comunque quelle pick e impoverisce tutto ciò che viene dopo. Questo non rompe il vincolo di non-riuso, ma può sacrificare troppo la qualità complessiva.

2. **La dipendenza cross-ticket dallo stesso evento non è davvero risolta, solo attenuata.**
   Dentro la stessa schedina il fixture duplicato è vietato, ma tra schedine diverse c’è solo una penalità soft di `0.09` se il fixture è già stato usato. Quindi due ticket diversi possono comunque finire sullo stesso evento se il punteggio base è abbastanza alto. Visto il tuo obiettivo di evitare schedine “dipendenti dallo stesso evento”, questo oggi non è blindato.

3. **EV ed edge sono quasi la stessa informazione contata due volte.**
   Nel codice, se non arrivano già valorizzati, `expectedValue` e `edge` vengono derivati dalla stessa coppia `modelProbability + odd`. In pratica, a odd fissata, l’EV è proporzionale all’edge. Quindi nello score la parte “value” viene spinta due volte: una da `valueScore`, una da `edgeScore`. Questo è particolarmente forte sulla `singola`, dove i due pesi insieme valgono `0.56`. Non è un bug tecnico, ma è un rischio metodologico: la formula sembra usare 5 segnali, ma in realtà due sono fortemente ridondanti.

4. **La singola rischia di non vedere le sue migliori pick, perché il pool viene pre-filtrato a monte con uno score unico generico.**
   Prima ancora del selettore per profilo, la query SQL costruisce un `quality_score` unico e prende solo i top `limit_count` ordinati per quello score. La fetch della schedina usa di default `160`. Quindi la `singola` non ragiona su “tutte le valuebet pending future”, ma solo sul sottoinsieme già selezionato da un ranking generico più vicino a un profilo medio-prudente. Se esistono pick molto buone per la singola ma meno forti nel ranking generico, potrebbero non arrivare mai al selettore.

5. **L’ordine per scarsità può dominare i pesi per profilo.**
   A formula pura la singola è più standalone e la bomba più prudente, ma in pratica la `bomba` e la `multipla` scelgono per prime. Quindi un’ottima pick “da singola” può essere assorbita prima dalle schedine lunghe, se ha comunque un buon score residuo lì. Il test copre un caso favorevole, ma non dimostra che questa proprietà regga in generale.

6. **Il non-riuso globale è hard solo per `id`, non per “pick semantica”.**
   Se nel pool arrivano due righe diverse che rappresentano sostanzialmente la stessa pick ma con `id` diversi, il sistema non ha una chiave semantica globale per bloccarle. Nei file disponibili non vedo una dedup globale su `fixtureId + marketKey + selectionKey + total`. Quindi il non-riuso è forte sull’ID, meno sul concetto di pick.

7. **Le penalità globali su campionato e market family sono molto leggere.**
   `0.025` su lega già usata e `0.025` su family già usata sono davvero piccole rispetto a score base in `[0,1]`. Quindi aiutano un po’ la varietà, ma difficilmente cambiano il risultato quando ci sono poche candidate forti concentrate nello stesso cluster.

8. **Le normalizzazioni saturano presto.**
   `EV >= 0.35` e `edge >= 0.18` prendono già punteggio pieno. Questo protegge da estremi rumorosi, ma appiattisce parecchio la coda alta: due pick molto diverse sopra soglia diventano quasi indistinguibili su quei due assi. Lo stesso `oddFit` pesa poco (`0.06`) ed è uguale per tutti i profili.

9. **I dati con kickoff nullo/non parseabile vengono trattati come “future”.**
   `isFutureValuebet` ritorna `true` se `kickoffAt` non è parseabile. Nel flusso SQL questo è mitigato dal filtro `fixtures.date is not null`, ma a livello di funzione il comportamento è permissivo. È un rischio basso, ma c’è.

**Miglioramenti consigliati**

Primo: **non committare globalmente le pick di un ticket insufficiente**.
Se una schedina non arriva a `requiredLegs`, hai due strade sensate: o non consuma il pool, oppure lo consuma solo se è il comportamento voluto e testato esplicitamente. Per me la soluzione migliore è: buildi il ticket, e solo se è `ready` aggiorni `usedIds / usedFixtureIds / usedLeagueIds / usedMarketFamilies`. Questo da solo migliorerebbe molto la qualità percepita in pool piccoli.

Secondo: **rafforza la diversificazione cross-ticket per fixture**.
Se l’obiettivo prodotto è evitare dipendenza dallo stesso evento, farei una selezione in due passaggi: primo pass hard block su fixture già usato da altri ticket; secondo pass, solo se necessario per riempire, rilassi il vincolo a penalità soft. Oggi la penalità `0.09` è troppo poco “garantista”.

Terzo: **introduci una chiave di non-riuso semantica** usando solo campi che già esistono.
Esempio: `fixtureId + marketKey + selectionKey + total`. Questo ti protegge dai casi in cui due row-id diversi rappresentano in pratica la stessa giocata. Non sto inventando campi: sono tutti già presenti nel tipo `WinAiValuebetRow`.

Quarto: **riduci il doppio conteggio EV/edge**.
Hai due opzioni semplici:

- usare **EV come metrica primaria di value** e lasciare **edge solo come tie-break**;
- oppure tenere entrambi ma abbassare molto uno dei due pesi, soprattutto nella `singola`.
  Così la formula resta leggibile ma meno ridondante.

Quinto: **separa meglio il ranking a monte dal ranking per profilo**.
La query SQL dovrebbe fare più da “eligibility gate” che da selettore finale. Va bene filtrare pending/future/EV positivo, ma limitare tutto con uno score unico rischia di snaturare i profili. Meglio alzare il limite oppure ridurre il peso del ranking generico e lasciare davvero al selettore TS la scelta profilo-specifica.

Sesto: **aggiungi tie-break espliciti per profilo**.
Oggi, a parità di score aggiustato, vince di fatto chi capita prima nell’array ordinato globalmente. Farei tie-break diversi:

- `singola`: EV più alto, poi probability, poi confidence;
- `bomba`: probability più alta, poi confidence, poi odd più vicino al target;
- tutte: poi kickoff più vicino/ordinabile, infine id stabile.

Settimo: **copy/UI prudente**.
Nei file che hai allegato io vedo solo strutture dati come `ticketProbability`, `qualityScore`, `averageEdge`, `averageConfidence`, non il copy renderizzato. Quindi non posso validare il wording UI. Però qui è importante che in front-end questi campi vengano presentati come **stima**, **profilo**, **qualità**, non come probabilità “garantita” di esito.

**Test aggiuntivi suggeriti**

Manca un test molto importante: **ticket insufficiente che non dovrebbe cannibalizzare il pool**.
Caso minimo da provare: 7 candidate buone. Verificare se oggi `bomba=6 ready`, `multipla=1 insufficient` e poi `singola=0`; poi aggiungere il comportamento desiderato e fissarlo con test.

Aggiungerei un test su **same fixture across different tickets**.
Non per vietarlo a forza, ma per dimostrare in modo esplicito se la penalità soft attuale basta o no. Oggi il test copre solo il divieto dentro la stessa schedina.

Serve un test su **same semantic pick, different id**.
Stesso `fixtureId`, `marketKey`, `selectionKey`, `total`, ma `id` diverso. Ti farebbe vedere subito se il non-riuso globale è davvero quello che vuoi lato prodotto.

Serve un test su **pool grande con >160 candidate**, dove alcune pick “da singola” restano fuori dal read model SQL ma sarebbero scelte dal profilo singola. Questo test è fondamentale per capire quanto il ranking a monte sta influenzando la qualità finale.

Aggiungerei anche test per:

- `kickoffAt` nullo o invalido;
- `confidenceScore` in formato `0.84` e `84`;
- molte pick della stessa lega/family per verificare l’effetto reale delle penalità;
- casi di tie perfetto tra due candidate per controllare il tie-break.

**Proposta di scoring migliorata**

Ti lascio una proposta semplice, coerente con i campi che già hai, senza inventare metriche nuove:

1. **Eligibility**

- `pending`
- `future`
- `odd > 1.15`
- `modelProbability != null`
- `expectedValue > 0`

2. **Score base per profilo**

- usa **probability + EV + confidence + oddFit**
- lascia **edge come tie-break**, non come blocco pieno nello score

Formula:

`score = wp * probability + wv * EV_norm + wc * confidence + wo * oddFit - penalties`

con:

- `EV_norm = clamp(EV / 0.35)`
- `confidence = clamp(confidenceScore > 1 ? confidenceScore/100 : confidenceScore)`
- `oddFit` come già fai adesso

Set di pesi suggerito:

- `singola`: `prob 0.28 | EV 0.38 | conf 0.20 | oddFit 0.14`
- `doppia`: `0.35 | 0.28 | 0.25 | 0.12`
- `tris`: `0.39 | 0.22 | 0.28 | 0.11`
- `poker`: `0.42 | 0.18 | 0.30 | 0.10`
- `multipla`: `0.45 | 0.14 | 0.32 | 0.09`
- `bomba`: `0.49 | 0.10 | 0.33 | 0.08`

Tie-break:

- `singola`: EV desc, edge desc, probability desc
- `bomba`: probability desc, confidence desc, oddFit desc

Così ottieni due vantaggi:
la `singola` resta chiaramente value-first, ma senza contare due volte quasi lo stesso segnale; la `bomba` diventa ancora più stabile/prudente, in linea col profilo prodotto.

In sintesi: **approvo l’impostazione**, ma non la considererei ancora “chiusa”. Le tre cose da sistemare prima sono: **non consumare pick su ticket insufficient**, **rafforzare la diversificazione cross-ticket per fixture**, **ridurre il doppio conteggio EV/edge**. Se fai queste tre, la categoria Schedina diventa molto più robusta sia come prodotto sia come betting logic.
