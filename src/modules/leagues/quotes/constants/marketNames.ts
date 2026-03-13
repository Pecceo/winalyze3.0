// File: src/modules/leagues/quotes/constants/marketNames.ts
// Descrizione: Mapping market_id -> nome mercato in italiano.
// Responsabilita: Localizzare i mercati in base alla lingua corrente.

import { getLocale } from '@/core/i18n';

import type { Market } from '../services/schemas';

const IT_MARKETS_RAW = `
1 Risultato Finale
2 Doppia Chance
3 Pareggio e Gol
4 Gol Partita
5 Gol Partita Alternativi
6 Handicap Asiatico
7 Linea Gol
8 Risultato Esatto
9 Handicap 3 Vie
10 Pareggio Non Conta
11 Ultima Squadra a Segnare
12 Gol Pari/Dispari
13 Risultato / Entrambe le Squadre Segnano
14 Entrambe le Squadre Segnano
15 Entrambe le Squadre Segnano 1 Tempo
16 Entrambe le Squadre Segnano 2 Tempo
17 Porta Inviolata Squadra
18 Gol Esatti Squadra di Casa
19 Gol Esatti Squadra Ospite
20 Gol Squadra di Casa
21 Gol Squadra Ospite
22 Vittoria 1 Tempo
23 Vittoria 2 Tempo
24 Squadra a Segnare nel 1 Tempo
25 Squadra a Segnare nel 2 Tempo
26 Handicap Asiatico 1 Tempo
27 Linea Gol 1 Tempo
28 Gol 1 Tempo
29 Risultato Intervallo/Fine Partita
30 Risultato Esatto Intervallo
31 Risultato Intervallo
32 Handicap 1 Tempo
33 Gol Esatti 1 Tempo
34 Vincitore Primi 10 Minuti
35 Squadra Ospite Segna un Gol
36 Squadra di Casa Segna un Gol
37 Risultato/Totale Gol
38 Gol Esatti 2 Tempo
39 Squadra Ospite Vince Entrambi i Tempi
40 Vince Entrambi i Tempi
41 Squadra di Casa Vince Entrambi i Tempi
42 Casa Pari/Dispari
43 Ospite Pari/Dispari
44 Pari/Dispari
45 Pari/Dispari 1 Tempo
46 Vittoria Senza Subire Gol
47 Doppia Chance 1 Tempo
48 Doppia Chance 2 Tempo
49 Doppio Intervallo/Fine Partita
50 Porta Inviolata - Casa
51 Porta Inviolata - Ospite
52 Casa/Ospite
53 Gol 2 Tempo
54 Vittoria senza Subire Gol - Casa
55 Vittoria senza Subire Gol - Ospite
56 Risultato con Handicap
57 Risultato Esatto
58 Risultato Esatto 1 Tempo
59 Risultato Esatto 2 Tempo
60 Corner 2 Vie
61 Totale Corner Asiatico
62 Handicap Asiatico Corner
63 Corner Asiatici 1 Tempo
64 Giocatore Ammonito
65 Primo Giocatore Ammonito
66 Giocatore Espulso
67 Corner
68 Totale Corner
69 Corner Alternativi
70 Corner 1 Tempo
71 Scommessa Match Corner
72 Handicap Corner
73 Tempo del Primo Corner
74 Corner Squadra
75 Corsa ai Corner
76 Primo Corner della Partita
77 Ultimo Corner della Partita
78 Multicorner
79 Corner Primi 30 Minuti
80 Gol Over/Under
81 Totale Gol Alternativi
82 Totale Gol/Entrambe le Squadre Segnano
83 Numero di Gol nella Partita
84 Gol Precoci
85 Gol Tardivo
86 Totale Gol Squadra
87 Gol Primi 10 Minuti
88 Segnare nel Tempo
89 Risultato Finale - Quote Potenziate
90 Marcatori
91 Risultato 10 Minuti
92 Marcatore Squadra
93 Totale Gol Esatto
94 Risultato Handicap Alternativo
95 Gol 1 Tempo Pari/Dispari
96 Risultato Handicap 1 Tempo Alternativo
97 Risultato 2 Tempo
98 Squadre a Segnare
99 Tempo del 1 Gol della Squadra
100 Multi Marcatori
101 Tempo con Piu Gol
102 Intervallo Tempo Primo Gol
103 Totale Minuti Gol
104 Handicap Asiatico Alternativo
105 Linea Gol Alternativa
106 Handicap Asiatico 2 Tempo Alternativo
107 Linea Gol 1 Tempo Alternativa
120 Squadra di Casa Tempo con Piu Gol
121 Squadra Ospite Tempo con Piu Gol
122 Risultato Intervallo / Entrambe le Squadre Segnano
123 Risultato Intervallo / Totale Gol
124 Gol 2 Tempo Pari/Dispari
125 Entrambe le Squadre Segnano 1 Tempo - 2 Tempo
126 Margine di Vittoria
127 Speciali
128 Autogol
247 Prima Squadra a Segnare
248 Squadra a Segnare in Entrambi i Tempi
249 Totale Gol - 3 Vie
250 Metodo Primo Gol
251 Primo Marcatore
252 Ultimo Marcatore
253 Segnare o Piu Gol
254 Totale Corner 3 Vie
255 Numero di Cartellini
256 Squadra a Qualificarsi
257 Rigori Convertiti ai Calci di Rigore
258 Rigori Convertiti Squadra di Casa ai Calci di Rigore
259 Rigori Convertiti Squadra Ospite ai Calci di Rigore
260 Rigori ai Sudden Death
261 Totale Rigori ai Calci di Rigore
262 Risultato Ultimo Rigore ai Calci di Rigore
263 Squadra a Battere l'Ultimo Rigore
264 Piu Corner
265 Corner 2 Tempo
266 Vittoria in uno dei Due Tempi
267 Totale Tiri in Porta Giocatore
268 Totale Tiri Giocatore
269 Corner 1X2
270 Segnare un Rigore
271 Sbagliare un Rigore
272 Totale Cartellini Asiatico
273 Handicap Asiatico Cartellini
274 Entrambe le Squadre Ricevono un Cartellino
275 Prestazione Squadra
276 Entrambe le Squadre Ricevono Piu di 2 Cartellini
277 Handicap Cartellini
278 Handicap Cartellini Alternativi
279 Primo Cartellino Ricevuto
280 Tempo del Primo Cartellino
281 Cartellino Squadra
282 Cartellino Senza nella Partita
283 Rigore nella Partita
284 Tiri in Porta Squadra
285 Tiri Squadra
286 Fuorigioco Squadra
287 Totale Tackle Giocatore
288 Totale Assist Giocatore
290 Totale Passaggi Giocatore
291 Tiri in Porta Partita
292 Tiri Partita
293 Totale Tackle Partita
294 Fuorigioco Partita
298 Partita Decisa ai Calci di Rigore
299 Partita Decisa ai Tempi Supplementari
300 Metodo di Vittoria
301 Corner 1o2 1 Tempo
302 Corner Over / Under
303 Handicap Asiatico 2 Tempo
304 Pari/Dispari 2 Tempo
305 Pareggio Non Conta 1 Tempo
306 Pareggio Non Conta 2 Tempo
309 Handicap 3 Vie 1 Tempo
310 Handicap 3 Vie 2 Tempo
314 Ci Saranno i Tempi Supplementari
320 Qualificazione
322 Corner Pari/Dispari
323 Corner Pari/Dispari 1 Tempo
324 Handicap Corner
325 Handicap Corner 1 Tempo
327 Ultimo Corner
328 Primo Corner
329 Primo Corner 3 Vie
330 Totale Tackle Squadra
331 Giocatore a Segnare
332 Giocatore a Fare Assist
333 Giocatore a Segnare o Fare Assist
334 Tiri in Porta Giocatore
335 Tiri in Porta Fuori Area Giocatore
336 Tiri Giocatore
337 Tiri di Testa in Porta Giocatore
338 Falli Commessi Giocatore
339 Giocatore Subisce Fallo
340 Giocatore Subisce Fallo
`;

function parseItMarketMap(raw: string): Readonly<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const row of raw.split('\n')) {
    const line = row.trim();
    if (!line) continue;
    const match = line.match(/^(\d+)\s+(.+)$/);
    if (!match) continue;
    const id = match[1];
    const name = match[2];
    if (!id || !name) continue;
    out[id] = name.trim();
  }
  return out;
}

export const MARKET_NAME_IT_BY_ID = parseItMarketMap(IT_MARKETS_RAW);

function normalizeLocale(locale: string): 'it' | 'other' {
  return locale.toLowerCase().startsWith('it') ? 'it' : 'other';
}

export function localizeMarketName(
  market: Pick<Market, 'id' | 'name'>,
  locale = getLocale(),
): string {
  if (normalizeLocale(locale) !== 'it') return market.name;
  return MARKET_NAME_IT_BY_ID[market.id] ?? market.name;
}

export function localizeAndSortMarkets<T extends Pick<Market, 'id' | 'name'>>(
  markets: T[],
  locale = getLocale(),
): Array<T & { name: string }> {
  const localized = markets.map((market) => ({
    ...market,
    name: localizeMarketName(market, locale),
  }));

  const collator = new Intl.Collator(normalizeLocale(locale) === 'it' ? 'it' : 'en', {
    sensitivity: 'base',
  });

  localized.sort((a, b) => collator.compare(a.name, b.name));
  return localized;
}
