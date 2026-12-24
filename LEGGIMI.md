# Gestione lavori: come si usa

## Avvio

1. Estrai lo zip (tasto destro, "Estrai tutto") in una cartella, per esempio `Documenti\Gestione lavori`.
   Per aggiornare il programma, sostituisci solo `GestioneLavori.exe`: la cartella `data` resta.
2. Fai doppio clic: si apre la finestra del programma.
   Se Windows avvisa che l'app non è riconosciuta: "Ulteriori informazioni", poi "Esegui comunque".
3. Per uscire, chiudi la finestra.

Al primo avvio nasce la cartella `data` accanto al programma, vuota: ci sono solo gli stati.
Comincia da **Persone**, poi aggiungi i lavori.

## Cosa trovi

- **Preventivi** ed **Esecuzione**: le bacheche. Trascina un lavoro in un'altra colonna o su un nome.
- **Lavori** e **Persone**: gli elenchi. Clicca una riga per modificarla.
- **Vedi Gantt**: il calendario, per lavoro o per persona.
- **Esporta**: i resoconti, da salvare in PDF o per Excel. I file finiscono nella cartella Download.
- In fondo a ogni lavoro, lo **Storico** delle modifiche.

## I tuoi dati

Sono i file nella cartella `data`. Per salvarli altrove, copia tutta la cartella.

- Il programma fa una copia ogni giorno in `data\backup\giornaliero`, e una prima di ogni salvataggio
  in `data\backup`. Le copie più vecchie di 30 giorni vengono eliminate (l'ultima resta sempre).
- Per tornare indietro: chiudi il programma, copia il file dalla cartella di backup dentro `data`
  e, se la copia ha la data nel nome, rinominala (per esempio `lavori.csv`).
- Se apri un file con Excel, chiudilo prima di salvare dal programma.
- `versione.txt` non va modificato.
