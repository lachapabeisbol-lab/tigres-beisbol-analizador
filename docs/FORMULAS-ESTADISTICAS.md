# Fórmulas estadísticas — Tigres de Marianao BC

Fuente principal: libro **TIGRES_Plantilla_Limpia.xlsx**, hoja **TOTALES** y hojas individuales de juego. Se mantienen los nombres originales de las columnas.

## Bateo (fórmulas verificadas en Excel)

- **CB** = VB + SF + SH + DB + BB + IO.
- **TB** = (H − 2B − 3B − HR) + 2×2B + 3×3B + 4×HR.
- **AVE** = H / VB.
- **SLU** = TB / VB.
- **OBP** = (H + DB + BB) / CB.
- **OPS** = SLU + OBP.

Cuando el divisor es cero, la hoja muestra guion o .000 según el campo; la aplicación representa el resultado como “—” para evitar divisiones por cero.

## Fildeo (fórmulas verificadas en Excel)

- **TL** = O + A + E.
- **PFLD.** = (TL − E) / TL.

## Pitcheo

La plantilla recuperada no contiene una tabla de pitcheo ni fórmulas de PCL/WHIP/PRO. El motor incluye las fórmulas estándar que se habían propuesto en la conversación, pendientes de validación contra la regla oficial que use el equipo:

- **PCL** = CL × 9 / entradas lanzadas.
- **WHIP** = (H + BB) / entradas lanzadas.
- **PRO** = G / (G + P).

Las entradas se interpretan en tercios: 5.1 = 5⅓ y 5.2 = 5⅔. No se deben introducir 5.1 como decimal de cinco punto uno entradas.

## MVP acordado

**+1:** hit, doble, triple, jonrón, carrera impulsada, base robada, fly de sacrificio, out productivo que permite avanzar corredor y toque de sacrificio bien ejecutado.

**−1:** ponche como bateador, error defensivo, corredor eliminado por descuido y carrera limpia permitida por el lanzador.

**0:** out normal.

El DT puede añadir un ajuste positivo o negativo con justificación. El MVP se calcula al finalizar el partido; los empates muestran a todos los jugadores empatados. El MVP de temporada suma únicamente partidos finalizados y los ajustes DT. Los resultados se calculan desde eventos y no se guardan como acumulados duplicados.
