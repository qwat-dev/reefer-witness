import type { Custodian, Finding, FindingCode } from '../engine/index.ts';
import type { Source } from '../feeds/messages.ts';
import type { EventKind } from '../feeds/watch.ts';
import { cargoName } from './products.ts';
import type { Cargo } from './products.ts';
import type { Verdict } from './verdict.ts';

export type Lang = 'en' | 'es';
export type Side = 'exporter' | 'carrier';

interface FindingText {
  exporter: { title: string; body: string };
  carrier: { title: string; body: string };
}

export interface Texts {
  caseTitles: Record<string, string>;
  legs: Record<string, string>;
  /** Used on the chart when the full name does not fit. */
  legShort: Record<string, string>;
  legWhere: Record<string, string>;
  custodian: Record<Custodian, string>;
  headline: Record<Side, Record<Verdict, (where: string, days: string) => string>>;
  route: string;
  lateFacts: (days: string) => string;
  planned: string;
  facts: (hours: string, peak: string) => string;
  noFacts: string;
  sideLabel: string;
  sides: Record<Side, string>;
  chooseCase: string;
  language: string;
  strip: string;
  stripHelp: string;
  cargo: string;
  container: string;
  allowed: string;
  source: Record<'chilled' | 'frozen', string>;
  noData: string;
  wholeTrip: string;
  ignored: (hours: string) => string;
  utc: string;
  against: Record<Side, string>;
  supports: Record<Side, string>;
  nothingAgainst: string;
  nothingSupports: string;
  weight: Record<Finding['weight'], string>;
  findings: Record<FindingCode, (v: { peak: string; hours: string; temp: string; set: string; days: string; late: boolean }) => FindingText>;
  custody: string;
  custodyHelp: string;
  degreeHours: string;
  deadlines: string;
  visible: string;
  hidden: string;
  delayed: string;
  delayNote: string;
  deadlineNote: (delivery: string) => string;
  readings: string;
  readingsNote: (shown: number, total: number) => string;
  time: string;
  footer: string;
  replay: string;
  pause: string;
  resume: string;
  seeAnalysis: string;
  tripTime: string;
  quiet: string;
  dayOf: (day: string, total: string, leg: string) => string;
  connections: string;
  simulated: string;
  formats: Record<Source, string>;
  receiving: string;
  stored: string;
  waiting: string;
  lastReading: string;
  measured: string;
  messagesReceived: string;
  showMessage: string;
  log: string;
  logEmpty: string;
  alert: string;
  events: Record<EventKind, (v: { temp: string; count: string }) => { title: string; body: string }>;
  seal: string;
  sealHelp: string;
  sealing: string;
  sealUnavailable: string;
  intact: (count: string) => string;
  broken: (position: string, moment: string) => string;
  tamper: string;
  restore: string;
}

const en: Texts = {
  caseTitles: {
    '01-failure-at-sea': 'Cherries: cooling failure at sea',
    '02-warm-before-handover': 'Frozen salmon: loaded too warm',
    '03-sensors-disagree': 'Lemons: sensors disagree',
    '04-late-arrival': 'Pork: cold, but 12 days late',
  },
  legs: { packhouse: 'Plant', port: 'Port of origin', sea: 'Sea voyage', destination: 'Destination' },
  legShort: { port: 'Port', sea: 'Sea' },
  legWhere: { packhouse: 'at the plant', port: 'at the port', sea: 'at sea', destination: 'at destination' },
  custodian: { shipper: 'Exporter', carrier: 'Carrier', consignee: 'Buyer' },
  headline: {
    exporter: {
      holds: (w) => `The cargo warmed up ${w}, and the container’s own log confirms it`,
      contested: (w) => `The cargo warmed up ${w}, but the evidence can be disputed`,
      weak: (w) => `The cargo left its range ${w}, and that weakens a claim against the carrier`,
      late: (_, d) => `The cargo arrived ${d} late, though it never lost its cold`,
      clean: () => 'The cargo stayed in range for the whole trip',
    },
    carrier: {
      holds: (w) => `Our own log shows the container warmed up ${w}`,
      contested: () => 'Your recorder and our container tell different stories',
      weak: () => 'The cargo was already too warm before we received it',
      late: () => 'The ship was late, but the cold chain never broke',
      clean: () => 'The records show no temperature failure',
    },
  },
  route: '',
  lateFacts: (d) => `Delivered ${d} after the planned date.`,
  planned: 'Planned arrival',
  facts: (h, p) => `Outside the allowed range for ${h}, with a peak of ${p}.`,
  noFacts: 'No reading left the allowed range for long enough to count.',
  sideLabel: 'Read the evidence as',
  sides: { exporter: 'Exporter', carrier: 'Carrier' },
  chooseCase: 'Sample shipment',
  language: 'Language',
  strip: 'Temperature during the trip',
  stripHelp: 'Use the left and right arrow keys to move through the readings.',
  cargo: 'Cargo recorder',
  container: 'Container return air',
  allowed: 'Allowed range',
  source: { chilled: 'Limits published by the USDA (Handbook 669)', frozen: 'Limit of the Codex Alimentarius (CAC/RCP 8-1976)' },
  noData: 'No data',
  wholeTrip: 'Show whole trip',
  ignored: (h) => `Peaks shorter than ${h}, such as defrost cycles, are ignored.`,
  utc: 'Times in UTC',
  against: { exporter: 'What weakens your claim', carrier: 'What the carrier will argue' },
  supports: { exporter: 'What supports your claim', carrier: 'What the carrier cannot easily deny' },
  nothingAgainst: 'These records contain no contradiction or missing data.',
  nothingSupports: 'Nothing in the container’s log backs this claim.',
  weight: { high: 'Serious', medium: 'Moderate', low: 'Minor' },
  findings: {
    NO_CARRIER_EXCURSION: (v) => ({
      exporter: {
        title: 'No cooling failure while the carrier had the cargo',
        body: v.late ? 'Base the claim on the delay. A claim for lost cold would contradict your own recorder.' : 'Before filing, look for another cause, such as ventilation or packing.',
      },
      carrier: { title: '“Nothing went wrong on our watch”', body: 'The cargo recorder stayed in range from handover to delivery.' },
    }),
    EXCURSION_BEFORE_HANDOVER: (v) => ({
      exporter: { title: 'Out of range before handover', body: `It lasted ${v.hours} and peaked at ${v.peak}. Collect the cooling or freezing records and the product temperatures taken at loading.` },
      carrier: { title: '“You gave us cargo that was too warm”', body: `The recorder shows ${v.hours} out of range, with a peak of ${v.peak}, before we received the cargo.` },
    }),
    OUT_OF_RANGE_AT_HANDOVER: (v) => ({
      exporter: { title: 'Out of range at handover', body: `The first reading was ${v.temp} against a set point of ${v.set}. Look for a loading inspection that explains it.` },
      carrier: { title: '“It was out of range when we received it”', body: `The first reading in our custody was ${v.temp}. The set point was ${v.set}.` },
    }),
    CONTAINER_CONTRADICTS_CARGO: (v) => ({
      exporter: { title: 'The container’s log looks normal', body: 'The two sensors measure different places. Collect the recorder’s position, its calibration certificate and the product temperatures on arrival.' },
      carrier: { title: '“Our container worked the whole time”', body: `Your recorder reached ${v.peak}, but the return air shows no lasting rise during those ${v.hours}.` },
    }),
    CONTAINER_DATA_MISSING: () => ({
      exporter: { title: 'The container’s log is missing here', body: 'Ask the carrier in writing for the complete download from the container.' },
      carrier: { title: '“You only have your own recorder”', body: 'No container reading covers this rise, so nothing else confirms it.' },
    }),
    CARGO_DATA_GAP: (v) => ({
      exporter: { title: `The cargo recorder is silent for ${v.hours}`, body: 'Ask the recorder’s maker for the original file, and use the container’s log for that period.' },
      carrier: { title: '“Your recorder has a hole in it”', body: `There are ${v.hours} without readings. We will question the rest of the file too.` },
    }),
    CARGO_COVERAGE_INCOMPLETE: (v) => ({
      exporter: { title: `The recorder does not cover ${v.hours}`, body: 'Explain when it was switched on or removed, and who did it.' },
      carrier: { title: '“Your recorder missed part of the trip”', body: `There are ${v.hours} in our custody that it never recorded.` },
    }),
    CONTAINER_CONFIRMS_CARGO: (v) => ({
      exporter: { title: 'Two independent records agree', body: `The container’s return air also left the range while the cargo reached ${v.peak}. Ask for the full download and the alarm history.` },
      carrier: { title: 'The container’s log shows the same rise', body: 'Expect the argument to move from whether it happened to what caused it.' },
    }),
    DEPARTED_LATE: (v) => ({
      exporter: { title: `The ship left ${v.days} after the booked date`, body: 'The bill of lading, with its on-board date, proves the departure. The booking proves the date you were promised.' },
      carrier: { title: `We sailed ${v.days} late`, body: 'Expect us to cite weather, port congestion or a clause that allows schedule changes. Ask for the cause in writing.' },
    }),
    HANDED_OVER_LATE: (v) => ({
      exporter: { title: 'You handed over the cargo after the booked departure', body: `It was ${v.days} later. Look for the notice that changed the departure or the delivery window.` },
      carrier: { title: '“Your cargo was not here when we were due to sail”', body: `We received it ${v.days} after the booked departure.` },
    }),
    TRANSIT_EXCEEDED: (v) => ({
      exporter: { title: `The trip took ${v.days} longer than the contract allows`, body: 'Under article 985 of the Commercial Code, there is delay when delivery passes the agreed time. Show the clause and the loss it caused.' },
      carrier: { title: `The trip ran ${v.days} over the agreed transit`, body: 'Expect the argument to be whether that transit was a commitment or only an estimate.' },
    }),
    EXCURSION_IN_EXTRA_TIME: (v) => ({
      exporter: { title: 'The cooling failed during the extra days', body: `The cargo spent ${v.hours} out of range after it should have arrived, with a peak of ${v.peak}. Claim the delay and the cooling failure together.` },
      carrier: { title: 'The failure happened after the agreed date', body: `Those ${v.hours} would not exist if the cargo had arrived on time.` },
    }),
    DELIVERED_LATE: (v) => ({
      exporter: { title: `Delivered ${v.days} late`, body: 'Collect the booking with its announced transit time, the arrival notice, and the sale prices before and after that date.' },
      carrier: { title: `The ship arrived ${v.days} late`, body: 'The date is on record. Expect the argument to be about the cause, the contract terms and the limits of liability.' },
    }),
  },
  custody: 'Who held the cargo',
  custodyHelp: 'Select a stage to see it on the chart.',
  degreeHours: '°C·h over the limit',
  deadlines: 'Written notice in Chile',
  visible: 'Visible damage',
  hidden: 'Hidden damage',
  delayed: 'Losses caused by delay',
  delayNote: 'Delay has its own notice: after 60 consecutive days without one, the right to compensation lapses (article 1029).',
  deadlineNote: (d) => `Counted from delivery on ${d}. Chilean public holidays are taken into account. Commercial Code, article 1027. Confirm which law governs your contract.`,
  readings: 'Readings as a table',
  readingsNote: (s, t) => `Showing ${s} of ${t} moments in this part of the trip.`,
  time: 'Time (UTC)',
  footer: 'These shipments are invented. Their temperature limits are the ones published for each food; your contract may set others. Reefer Witness shows when temperatures left the range. It does not prove what caused the damage, and it is not legal advice.',
  replay: 'Replay the trip',
  pause: 'Pause',
  resume: 'Continue',
  seeAnalysis: 'See the analysis',
  tripTime: 'Moment of the trip',
  quiet: 'Everything in range so far',
  dayOf: (d, n, leg) => `Day ${d} of ${n}. ${leg}.`,
  connections: 'Two connected sources',
  simulated: 'Simulated connection. The messages are generated in this page; no carrier or device is involved.',
  formats: { carrier: 'Neutral format of this app. Carriers share theirs only with contract customers.', pallet: 'Format that a recorder maker publishes for its webhooks.' },
  receiving: 'Receiving',
  stored: 'Out of mobile coverage. The recorder is storing its readings.',
  waiting: 'Waiting for the first message',
  lastReading: 'Last temperature',
  measured: 'Measured',
  messagesReceived: 'Messages',
  showMessage: 'Last message received',
  log: 'What the app reports',
  logEmpty: 'Nothing to report yet.',
  alert: 'Alert',
  events: {
    handover: () => ({ title: 'The carrier receives the container', body: 'From here on there are two records to compare.' }),
    sailed: () => ({ title: 'The ship leaves the port of origin', body: 'The carrier now holds the cargo until delivery.' }),
    offline: () => ({ title: 'The pallet recorder loses mobile coverage', body: 'This is expected at sea. Its readings are stored, not lost.' }),
    online: (v) => ({ title: 'The pallet recorder is back', body: `It delivers ${v.count} stored readings at once.` }),
    delivered: () => ({ title: 'Container delivered at destination', body: 'The notice period starts.' }),
    plannedPassed: () => ({ title: 'The planned arrival has passed', body: 'Ask the carrier in writing for the cause and the new date.' }),
    containerOut: (v) => ({ title: 'The container’s own log is out of range', body: `Return air at ${v.temp}. Notify the carrier now, while it can still act.` }),
    cargoEarly: (v) => ({ title: 'The cargo is too warm before handover', body: `The pallet reached ${v.temp}. Cool it before the carrier takes the container.` }),
    cargoConfirms: (v) => ({ title: 'The pallet confirms what the container reported', body: `It peaked at ${v.temp}. Two independent records agree.` }),
    cargoAlone: (v) => ({ title: 'The two records disagree', body: `The pallet is at ${v.temp} and the container reports no lasting rise. Ask for an inspection before sailing.` }),
  },
  seal: 'Sealed copy',
  sealHelp: 'Each message is sealed together with the one before it. Share this fingerprint with the other side on delivery day, and any later change will show.',
  sealing: 'Sealing the messages',
  sealUnavailable: 'The seal needs a secure address (https or localhost).',
  intact: (n) => `${n} messages, none changed`,
  broken: (n, m) => `Message ${n} was changed (reading of ${m})`,
  tamper: 'Try changing a reading',
  restore: 'Undo the change',
};

const es: Texts = {
  caseTitles: {
    '01-failure-at-sea': 'Cerezas: falla de frío en altamar',
    '02-warm-before-handover': 'Salmón congelado: mal enfriado',
    '03-sensors-disagree': 'Limones: sensores en desacuerdo',
    '04-late-arrival': 'Cerdo: frío, pero 12 días tarde',
  },
  legs: { packhouse: 'Planta', port: 'Puerto de origen', sea: 'Viaje por mar', destination: 'Destino' },
  legShort: { port: 'Puerto', sea: 'Mar' },
  legWhere: { packhouse: 'en la planta', port: 'en el puerto', sea: 'en altamar', destination: 'en destino' },
  custodian: { shipper: 'Exportador', carrier: 'Naviera', consignee: 'Comprador' },
  headline: {
    exporter: {
      holds: (w) => `La carga se calentó ${w} y el registro del contenedor lo confirma`,
      contested: (w) => `La carga se calentó ${w}, pero la evidencia es discutible`,
      weak: (w) => `La carga salió de rango ${w} y eso debilita un reclamo a la naviera`,
      late: (_, d) => `La carga llegó ${d} tarde, aunque nunca perdió el frío`,
      clean: () => 'La carga se mantuvo en rango todo el viaje',
    },
    carrier: {
      holds: (w) => `Nuestro propio registro muestra que el contenedor se calentó ${w}`,
      contested: () => 'Tu sensor y nuestro contenedor cuentan historias distintas',
      weak: () => 'La carga ya venía sin el frío necesario antes de que la recibiéramos',
      late: () => 'El barco se atrasó, pero la cadena de frío nunca se cortó',
      clean: () => 'Los registros no muestran fallas de temperatura',
    },
  },
  route: '',
  lateFacts: (d) => `Se entregaron ${d} después de la fecha prevista.`,
  planned: 'Llegada prevista',
  facts: (h, p) => `Estuvo ${h} fuera del rango permitido, con un máximo de ${p}.`,
  noFacts: 'Ninguna lectura salió del rango el tiempo suficiente para contar.',
  sideLabel: 'Leer la evidencia como',
  sides: { exporter: 'Exportador', carrier: 'Naviera' },
  chooseCase: 'Embarque de ejemplo',
  language: 'Idioma',
  strip: 'Temperatura durante el viaje',
  stripHelp: 'Usa las flechas izquierda y derecha para recorrer las lecturas.',
  cargo: 'Sensor de la carga',
  container: 'Aire de retorno del contenedor',
  allowed: 'Rango permitido',
  source: { chilled: 'Límites publicados por el USDA (manual 669)', frozen: 'Límite del Codex Alimentarius (CAC/RCP 8-1976)' },
  noData: 'Sin datos',
  wholeTrip: 'Ver todo el viaje',
  ignored: (h) => `Se ignoran los picos de menos de ${h}, como los ciclos de deshielo.`,
  utc: 'Horas en UTC',
  against: { exporter: 'Lo que debilita tu reclamo', carrier: 'Lo que alegará la naviera' },
  supports: { exporter: 'Lo que respalda tu reclamo', carrier: 'Lo que la naviera no puede negar fácilmente' },
  nothingAgainst: 'Estos registros no tienen contradicciones ni datos faltantes.',
  nothingSupports: 'Nada en el registro del contenedor respalda este reclamo.',
  weight: { high: 'Grave', medium: 'Moderado', low: 'Menor' },
  findings: {
    NO_CARRIER_EXCURSION: (v) => ({
      exporter: {
        title: 'El frío no falló mientras la naviera tuvo la carga',
        body: v.late ? 'Basa el reclamo en el atraso. Alegar una pérdida de frío contradiría a tu propio sensor.' : 'Antes de reclamar, busca otra causa, como ventilación o embalaje.',
      },
      carrier: { title: '«Con nosotros no falló nada»', body: 'El sensor de la carga se mantuvo en rango desde la recepción hasta la entrega.' },
    }),
    EXCURSION_BEFORE_HANDOVER: (v) => ({
      exporter: { title: 'Fuera de rango antes de la entrega a la naviera', body: `Duró ${v.hours} y llegó a ${v.peak}. Reúne los registros de enfriado o congelado y las temperaturas del producto al cargar.` },
      carrier: { title: '«Nos entregaron la carga sin el frío necesario»', body: `El sensor muestra ${v.hours} fuera de rango, con un máximo de ${v.peak}, antes de que recibiéramos la carga.` },
    }),
    OUT_OF_RANGE_AT_HANDOVER: (v) => ({
      exporter: { title: 'Fuera de rango al entregarla a la naviera', body: `La primera lectura fue de ${v.temp}, con una consigna de ${v.set}. Busca una inspección de carga que lo explique.` },
      carrier: { title: '«Venía fuera de rango cuando la recibimos»', body: `La primera lectura bajo nuestra custodia fue de ${v.temp}. La consigna era de ${v.set}.` },
    }),
    CONTAINER_CONTRADICTS_CARGO: (v) => ({
      exporter: { title: 'El registro del contenedor se ve normal', body: 'Los dos sensores miden lugares distintos. Reúne la ubicación del sensor, su certificado de calibración y las temperaturas del producto al llegar.' },
      carrier: { title: '«Nuestro contenedor funcionó siempre»', body: `Tu sensor llegó a ${v.peak}, pero el aire de retorno no muestra un alza sostenida en esas ${v.hours}.` },
    }),
    CONTAINER_DATA_MISSING: () => ({
      exporter: { title: 'Aquí falta el registro del contenedor', body: 'Pide por escrito a la naviera la descarga completa del contenedor.' },
      carrier: { title: '«Solo tienen su propio sensor»', body: 'Ninguna lectura del contenedor cubre esta alza, así que nada más la confirma.' },
    }),
    CARGO_DATA_GAP: (v) => ({
      exporter: { title: `El sensor de la carga calla durante ${v.hours}`, body: 'Pide el archivo original al fabricante del sensor y usa el registro del contenedor para ese período.' },
      carrier: { title: '«A su sensor le faltan datos»', body: `Hay ${v.hours} sin lecturas. También cuestionaremos el resto del archivo.` },
    }),
    CARGO_COVERAGE_INCOMPLETE: (v) => ({
      exporter: { title: `El sensor no cubre ${v.hours}`, body: 'Explica cuándo se encendió o se retiró, y quién lo hizo.' },
      carrier: { title: '«Su sensor se perdió parte del viaje»', body: `Hay ${v.hours} bajo nuestra custodia que nunca registró.` },
    }),
    CONTAINER_CONFIRMS_CARGO: (v) => ({
      exporter: { title: 'Dos registros independientes coinciden', body: `El aire de retorno también salió de rango mientras la carga llegaba a ${v.peak}. Pide la descarga completa y el historial de alarmas.` },
      carrier: { title: 'El registro del contenedor muestra la misma alza', body: 'La discusión pasará de si ocurrió a qué la causó.' },
    }),
    DEPARTED_LATE: (v) => ({
      exporter: { title: `El barco zarpó ${v.days} después de la fecha reservada`, body: 'El conocimiento de embarque, con su fecha de puesta a bordo, prueba el zarpe. La reserva prueba la fecha que te prometieron.' },
      carrier: { title: `Zarpamos ${v.days} tarde`, body: 'Alegaremos clima, congestión del puerto o una cláusula que permite cambiar el itinerario. Pide la causa por escrito.' },
    }),
    HANDED_OVER_LATE: (v) => ({
      exporter: { title: 'Entregaste la carga después del zarpe reservado', body: `Fue ${v.days} más tarde. Busca el aviso que cambió el zarpe o la ventana de entrega.` },
      carrier: { title: '«Su carga no estaba cuando debíamos zarpar»', body: `La recibimos ${v.days} después del zarpe reservado.` },
    }),
    TRANSIT_EXCEEDED: (v) => ({
      exporter: { title: `El viaje duró ${v.days} más de lo que permite el contrato`, body: 'Según el artículo 985 del Código de Comercio, hay retraso cuando la entrega supera el plazo acordado. Muestra la cláusula y el perjuicio que causó.' },
      carrier: { title: `El viaje superó en ${v.days} el tránsito acordado`, body: 'La discusión será si ese tránsito era un compromiso o solo una estimación.' },
    }),
    EXCURSION_IN_EXTRA_TIME: (v) => ({
      exporter: { title: 'El frío falló durante los días extra', body: `La carga pasó ${v.hours} fuera de rango cuando ya debía haber llegado, con un máximo de ${v.peak}. Reclama juntos el atraso y la falla de frío.` },
      carrier: { title: 'La falla ocurrió después de la fecha acordada', body: `Esas ${v.hours} no existirían si la carga hubiera llegado a tiempo.` },
    }),
    DELIVERED_LATE: (v) => ({
      exporter: { title: `Se entregó ${v.days} tarde`, body: 'Reúne la reserva con el tránsito anunciado, el aviso de llegada y los precios de venta antes y después de esa fecha.' },
      carrier: { title: `El barco llegó ${v.days} tarde`, body: 'La fecha está registrada. La discusión será sobre la causa, el contrato y los límites de responsabilidad.' },
    }),
  },
  custody: 'Quién tenía la carga',
  custodyHelp: 'Elige una etapa para verla en el gráfico.',
  degreeHours: '°C·h sobre el límite',
  deadlines: 'Aviso por escrito en Chile',
  visible: 'Daño visible',
  hidden: 'Daño no visible',
  delayed: 'Perjuicios por el atraso',
  delayNote: 'El atraso tiene su propio aviso: si no se da en 60 días consecutivos, el derecho a indemnización caduca (artículo 1029).',
  deadlineNote: (d) => `Se cuenta desde la entrega del ${d}. Considera los feriados chilenos. Código de Comercio, artículo 1027. Confirma qué ley rige tu contrato.`,
  readings: 'Lecturas en tabla',
  readingsNote: (s, t) => `Se muestran ${s} de ${t} momentos de esta parte del viaje.`,
  time: 'Hora (UTC)',
  footer: 'Estos embarques son inventados. Sus límites de temperatura son los publicados para cada alimento; tu contrato puede fijar otros. Reefer Witness muestra cuándo la temperatura salió de rango. No prueba qué causó el daño ni es asesoría legal.',
  replay: 'Reproducir el viaje',
  pause: 'Pausar',
  resume: 'Continuar',
  seeAnalysis: 'Ver el análisis',
  tripTime: 'Momento del viaje',
  quiet: 'Todo en rango hasta ahora',
  dayOf: (d, n, leg) => `Día ${d} de ${n}. ${leg}.`,
  connections: 'Dos fuentes conectadas',
  simulated: 'Conexión simulada. Los mensajes se generan en esta página; no participa ninguna naviera ni sensor.',
  formats: { carrier: 'Formato neutro de esta app. Las navieras solo muestran el suyo a clientes con contrato.', pallet: 'Formato que un fabricante de sensores publica para sus webhooks.' },
  receiving: 'Recibiendo',
  stored: 'Sin cobertura móvil. El sensor está guardando sus lecturas.',
  waiting: 'Esperando el primer mensaje',
  lastReading: 'Última temperatura',
  measured: 'Medida',
  messagesReceived: 'Mensajes',
  showMessage: 'Último mensaje recibido',
  log: 'Lo que informa la app',
  logEmpty: 'Nada que informar todavía.',
  alert: 'Alerta',
  events: {
    handover: () => ({ title: 'La naviera recibe el contenedor', body: 'Desde aquí hay dos registros para comparar.' }),
    sailed: () => ({ title: 'El barco zarpa del puerto de origen', body: 'La naviera tiene la carga hasta la entrega.' }),
    offline: () => ({ title: 'El sensor del pallet pierde cobertura móvil', body: 'Es lo esperable en altamar. Sus lecturas se guardan, no se pierden.' }),
    online: (v) => ({ title: 'El sensor del pallet vuelve a conectarse', body: `Entrega de una vez ${v.count} lecturas guardadas.` }),
    delivered: () => ({ title: 'Contenedor entregado en destino', body: 'Empieza a correr el plazo de aviso.' }),
    plannedPassed: () => ({ title: 'Pasó la fecha prevista de llegada', body: 'Pide por escrito a la naviera la causa y la nueva fecha.' }),
    containerOut: (v) => ({ title: 'El propio registro del contenedor salió de rango', body: `Aire de retorno a ${v.temp}. Avisa ahora a la naviera, cuando todavía puede actuar.` }),
    cargoEarly: (v) => ({ title: 'A la carga le falta frío antes de la entrega', body: `El pallet llegó a ${v.temp}. Enfríala antes de que la naviera reciba el contenedor.` }),
    cargoConfirms: (v) => ({ title: 'El pallet confirma lo que informó el contenedor', body: `Llegó a ${v.temp}. Dos registros independientes coinciden.` }),
    cargoAlone: (v) => ({ title: 'Los dos registros se contradicen', body: `El pallet está a ${v.temp} y el contenedor no informa un alza sostenida. Pide una inspección antes del zarpe.` }),
  },
  seal: 'Copia sellada',
  sealHelp: 'Cada mensaje se sella junto con el anterior. Comparte esta huella con la otra parte el día de la entrega y cualquier cambio posterior quedará a la vista.',
  sealing: 'Sellando los mensajes',
  sealUnavailable: 'El sello necesita una dirección segura (https o localhost).',
  intact: (n) => `${n} mensajes, ninguno alterado`,
  broken: (n, m) => `Se alteró el mensaje ${n} (lectura del ${m})`,
  tamper: 'Probar a cambiar una lectura',
  restore: 'Deshacer el cambio',
};

export const texts: Record<Lang, Texts> = { en, es };

/** The names that change from one shipment to another. */
export function tripTexts(t: Texts, lang: Lang, { cargo, route: { from, to } }: { cargo: Cargo; route: { from: string; to: string } }): Texts {
  const spanish = lang === 'es';
  const name = cargoName(cargo, lang);
  const way = from && to ? (spanish ? `de ${from} a ${to}` : `from ${from} to ${to}`) : '';
  const route = [name, way].filter(Boolean).join(name && way ? (spanish ? ', ' : ' ') : '');
  return {
    ...t,
    legs: { ...t.legs, ...(from && { port: spanish ? `Puerto ${from}` : `Port of ${from}` }), ...(to && { destination: to }) },
    route: route && `${route[0]!.toUpperCase()}${route.slice(1)}.`,
  };
}

export function formatters(lang: Lang) {
  const locale = lang === 'es' ? 'es-CL' : 'en-GB';
  const one = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const upToOne = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const moment = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  const longDay = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
  const degrees = (c: number) => upToOne.format(c).replace('-', '−');
  return {
    lang,
    /** A published range. Without a lower end, it reads "or colder". */
    range: (low: number | null, high: number) =>
      low === null ? `${degrees(high)}\u00a0°C ${lang === 'es' ? 'o menos' : 'or colder'}`
        : low === high ? `${degrees(high)}\u00a0°C`
          : `${degrees(low)} ${lang === 'es' ? 'a' : 'to'} ${degrees(high)}\u00a0°C`,
    number: (n: number) => upToOne.format(n),
    temp: (c: number) => `${one.format(Math.abs(c) < 0.05 ? 0 : c).replace('-', '−')}\u00a0°C`,
    hours: (minutes: number) => `${upToOne.format(minutes / 60)}\u00a0h`,
    days: (minutes: number) => `${upToOne.format(minutes / 1440)}\u00a0${lang === 'es' ? 'días' : 'days'}`,
    day: (t: number) => day.format(t),
    moment: (t: number) => moment.format(t),
    longDay: (t: number) => longDay.format(t),
  };
}
export type Formatters = ReturnType<typeof formatters>;
