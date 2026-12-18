**Charakteristiky polohy** (kde leží "střed" dat)

- Aritmetický průměr: součet / počet. [`AVERAGE`]
- Medián: prostřední hodnota seřazených dat. [`MEDIAN`]
- Modus: nejčastější hodnota. [`MODE.SNGL`, ve starší verzi `MODE`]
- Dolní kvartil Q1 (25%): [`QUARTILE.INC(oblast; 1)`]
- Horní kvartil Q3 (75%): [`QUARTILE.INC(oblast; 3)`]
- Minimum: [`MIN`]
- Maximum: [`MAX`]
**Další průměry**
- Harmonický průměr (poměrové ukazatele se stejným čitatelem, např. kg/hod): [`HARMEAN`]
- Geometrický průměr (tempa růstu a indexy): [`GEOMEAN`]
**Charakteristiky variability** (rozptyl dat)
- Variační rozpětí: max − min. [`MAX(oblast) - MIN(oblast)`]
- Rozptyl: [`VAR.P` pro celý soubor, `VAR.S` pro výběr]
- Směrodatná odchylka: [`STDEV.P` pro celý soubor, `STDEV.S` pro výběr]

**Symetrie rozdělení**
- Průměr = medián = modus: rozdělení je symetrické.
- Průměr > medián: rozdělení je zešikmené doprava.
- Průměr < medián: rozdělení je zešikmené doleva.

**Cenové indexy**
- Individuální index: ip=p1/p0i_p = p_1 / p_0ip​=p1​/p0​
- Paascheho index (známe hodnoty v běžných cenách): ∑p1q1 / ∑(p1q1/ip)\sum p_1 q_1 \,/\, \sum (p_1 q_1 / i_p)∑p1​q1​/∑(p1​q1​/ip​). [`SUM(...)/SUM(...)`]