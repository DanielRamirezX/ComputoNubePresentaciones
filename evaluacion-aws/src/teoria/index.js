// Los bancos teóricos de cada evaluación, por id. Tienen parte teórica los
// simulacros de octubre y los simulacros teóricos del examen final. La teórica
// del bimestral y la del examen final las aplica el docente por su cuenta: el
// banco `final` se conserva (y se sigue verificando, para que ningún simulacro
// repita sus preguntas), pero ninguna evaluación lo usa y el servidor no lo sirve.

import * as simulacro1 from './simulacro-1.js';
import * as simulacro2 from './simulacro-2.js';
import * as teorico1 from './simulacro-teorico-1.js';
import * as teorico2 from './simulacro-teorico-2.js';
import * as final from './final.js';

// Un marcador (PREGUNTAS = null) todavía no cuenta.
const siHay = (id, banco) => (banco.PREGUNTAS ? [[id, banco]] : []);

export const TEORIA = new Map([
  ['simulacro-1', simulacro1],
  ['simulacro-2', simulacro2],
  ...siHay('simulacro-teorico-1', teorico1),
  ...siHay('simulacro-teorico-2', teorico2),
  ...siHay('final', final)
]);
