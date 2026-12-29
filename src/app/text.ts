import type { Custodian, Finding, FindingCode } from '../engine/index.ts';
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
  deadlineNote: (delivery: string) => string;
  readings: string;
  readingsNote: (shown: number, total: number) => string;
  time: string;
  footer: string;
}

const en: Texts = {
  caseTitles: {
    '01-failure-at-sea': 'Cooling failure at sea',
    '02-warm-before-handover': 'Cherries loaded warm',
    '03-sensors-disagree': 'Sensors disagree at the port',
    '04-late-arrival': 'Cold, but 12 days late',
  },
  legs: { packhouse: 'Packhouse', port: 'Port of San Antonio', sea: 'Sea voyage', destination: 'Shanghai' },
  legShort: { port: 'Port', sea: 'Sea' },
  legWhere: { packhouse: 'at the packhouse', port: 'at the port', sea: 'at sea', destination: 'in Shanghai' },
  custodian: { shipper: 'Exporter', carrier: 'Carrier', consignee: 'Buyer' },
  headline: {
    exporter: {
      holds: (w) => `The cargo warmed up ${w}, and the container’s own log confirms it`,
      contested: (w) => `The cargo warmed up ${w}, but the evidence can be disputed`,
      weak: (w) => `The cargo left its range ${w}, and that weakens a claim against the carrier`,
      late: (_, d) => `The cherries arrived ${d} late, though they never lost their cold`,
      clean: () => 'The cargo stayed in range for the whole trip',
    },
    carrier: {
      holds: (w) => `Our own log shows the container warmed up ${w}`,
      contested: () => 'Your recorder and our container tell different stories',
      weak: () => 'The cherries were already warm before we received them',
      late: () => 'The ship was late, but the cold chain never broke',
      clean: () => 'The records show no temperature failure',
    },
  },
  route: 'Cherries from San Antonio to Shanghai.',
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
      exporter: { title: 'Out of range before handover', body: `It lasted ${v.hours} and peaked at ${v.peak}. Collect the precooling records and the pulp temperatures taken at loading.` },
      carrier: { title: '“You gave us warm cherries”', body: `The recorder shows ${v.hours} out of range, with a peak of ${v.peak}, before we received the cargo.` },
    }),
    OUT_OF_RANGE_AT_HANDOVER: (v) => ({
      exporter: { title: 'Out of range at handover', body: `The first reading was ${v.temp} against a set point of ${v.set}. Look for a loading inspection that explains it.` },
      carrier: { title: '“It was out of range when we received it”', body: `The first reading in our custody was ${v.temp}. The set point was ${v.set}.` },
    }),
    CONTAINER_CONTRADICTS_CARGO: (v) => ({
      exporter: { title: 'The container’s log looks normal', body: 'The two sensors measure different places. Collect the recorder’s position, its calibration certificate and the pulp temperatures on arrival.' },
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
  deadlineNote: (d) => `Counted from delivery on ${d}. Chilean public holidays are taken into account. Commercial Code, article 1027. Confirm which law governs your contract.`,
  readings: 'Readings as a table',
  readingsNote: (s, t) => `Showing ${s} of ${t} moments in this part of the trip.`,
  time: 'Time (UTC)',
  footer: 'These shipments are invented, and so are their limits. Reefer Witness shows when temperatures left the range. It does not prove what caused the damage, and it is not legal advice.',
};

const es: Texts = {
  caseTitles: {
    '01-failure-at-sea': 'Falla de frío en altamar',
    '02-warm-before-handover': 'Cerezas cargadas sin enfriar',
    '03-sensors-disagree': 'Sensores en desacuerdo',
    '04-late-arrival': 'Frías, pero 12 días tarde',
  },
  legs: { packhouse: 'Packing', port: 'Puerto San Antonio', sea: 'Viaje por mar', destination: 'Shanghái' },
  legShort: { port: 'Puerto', sea: 'Mar' },
  legWhere: { packhouse: 'en el packing', port: 'en el puerto', sea: 'en altamar', destination: 'en Shanghái' },
  custodian: { shipper: 'Exportador', carrier: 'Naviera', consignee: 'Comprador' },
  headline: {
    exporter: {
      holds: (w) => `La carga se calentó ${w} y el registro del contenedor lo confirma`,
      contested: (w) => `La carga se calentó ${w}, pero la evidencia es discutible`,
      weak: (w) => `La carga salió de rango ${w} y eso debilita un reclamo a la naviera`,
      late: (_, d) => `Las cerezas llegaron ${d} tarde, aunque nunca perdieron el frío`,
      clean: () => 'La carga se mantuvo en rango todo el viaje',
    },
    carrier: {
      holds: (w) => `Nuestro propio registro muestra que el contenedor se calentó ${w}`,
      contested: () => 'Tu sensor y nuestro contenedor cuentan historias distintas',
      weak: () => 'Las cerezas ya venían calientes antes de que las recibiéramos',
      late: () => 'El barco se atrasó, pero la cadena de frío nunca se cortó',
      clean: () => 'Los registros no muestran fallas de temperatura',
    },
  },
  route: 'Cerezas de San Antonio a Shanghái.',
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
      exporter: { title: 'Fuera de rango antes de la entrega a la naviera', body: `Duró ${v.hours} y llegó a ${v.peak}. Reúne los registros de preenfriado y las temperaturas de pulpa al cargar.` },
      carrier: { title: '«Nos entregaron cerezas calientes»', body: `El sensor muestra ${v.hours} fuera de rango, con un máximo de ${v.peak}, antes de que recibiéramos la carga.` },
    }),
    OUT_OF_RANGE_AT_HANDOVER: (v) => ({
      exporter: { title: 'Fuera de rango al entregarla a la naviera', body: `La primera lectura fue de ${v.temp}, con una consigna de ${v.set}. Busca una inspección de carga que lo explique.` },
      carrier: { title: '«Venía fuera de rango cuando la recibimos»', body: `La primera lectura bajo nuestra custodia fue de ${v.temp}. La consigna era de ${v.set}.` },
    }),
    CONTAINER_CONTRADICTS_CARGO: (v) => ({
      exporter: { title: 'El registro del contenedor se ve normal', body: 'Los dos sensores miden lugares distintos. Reúne la ubicación del sensor, su certificado de calibración y las temperaturas de pulpa al llegar.' },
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
  deadlineNote: (d) => `Se cuenta desde la entrega del ${d}. Considera los feriados chilenos. Código de Comercio, artículo 1027. Confirma qué ley rige tu contrato.`,
  readings: 'Lecturas en tabla',
  readingsNote: (s, t) => `Se muestran ${s} de ${t} momentos de esta parte del viaje.`,
  time: 'Hora (UTC)',
  footer: 'Estos embarques son inventados, igual que sus límites. Reefer Witness muestra cuándo la temperatura salió de rango. No prueba qué causó el daño ni es asesoría legal.',
};

export const texts: Record<Lang, Texts> = { en, es };

export function formatters(lang: Lang) {
  const locale = lang === 'es' ? 'es-CL' : 'en-GB';
  const one = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const upToOne = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const moment = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  const longDay = new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' });
  return {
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
