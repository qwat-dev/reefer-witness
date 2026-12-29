/** Writes the notice of damage or delay that the carrier must receive. States facts from the files; decides nothing. */
import type { DemoCase } from './cases.ts';
import { cargoName } from './products.ts';
import { formatters } from './text.ts';
import type { Lang } from './text.ts';

export interface NoticeForm {
  damage: boolean;
  delay: boolean;
  carrier: string;
  sender: string;
  /** Empty when the sender is the consignee. */
  onBehalfOf: string | null;
  nature: string;
}

export interface CarrierExcursion {
  start: number;
  end: number;
  peakC: number;
  confirmed: boolean;
}

/** Only the part of each excursion that happened while the carrier had the cargo. */
export function carrierExcursions({ input, analysis }: DemoCase): CarrierExcursion[] {
  const legs = input.legs.filter((l) => l.custodian === 'carrier');
  const from = legs[0]!.start;
  const to = legs.at(-1)!.end;
  return analysis.cargoExcursions.flatMap((e) => {
    const start = Math.max(e.start, from);
    const end = Math.min(e.end, to);
    const during = input.cargo.filter((r) => r.t >= start && r.t <= end).map((r) => r.c);
    if (end <= start || during.length === 0) return [];
    return [{
      start, end,
      peakC: e.kind === 'warm' ? Math.max(...during) : Math.min(...during),
      confirmed: analysis.findings.some((x) => x.code === 'CONTAINER_CONFIRMS_CARGO' && x.start === start),
    }];
  });
}

const DELAYS = ['DEPARTED_LATE', 'TRANSIT_EXCEEDED', 'DELIVERED_LATE'] as const;
export const delaysOf = ({ analysis }: DemoCase) => analysis.findings.filter((x) => (DELAYS as readonly string[]).includes(x.code));

export function suggestedKinds(shipment: DemoCase): { damage: boolean; delay: boolean } {
  const delay = shipment.analysis.findings.some((x) => x.code === 'DELIVERED_LATE' || x.code === 'TRANSIT_EXCEEDED');
  return { delay, damage: !delay || carrierExcursions(shipment).length > 0 };
}

export function writeNotice(shipment: DemoCase, form: NoticeForm, lang: Lang, today: number): string {
  const es = lang === 'es';
  const f = formatters(lang);
  const locale = es ? 'es-CL' : 'en-GB';
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  const at = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });
  const moment = (t: number) => `${at.format(t)} UTC`;
  const blank = (value: string, en: string, spanish: string) => value.trim() || `[${es ? spanish : en}]`;
  const { references: r } = shipment.papers;
  const { damage, delay } = form;

  const subject = damage && delay ? (es ? 'Aviso de daño y de atraso' : 'Notice of damage and delay')
    : delay ? (es ? 'Aviso de atraso en la entrega' : 'Notice of delay in delivery')
      : es ? 'Aviso de daño de la carga' : 'Notice of damage to cargo';
  const facts: [string, string][] = [
    [es ? 'Contenedor' : 'Container', r.container.toUpperCase()],
    [es ? 'Conocimiento de embarque (B/L)' : 'Bill of lading', r.billOfLading],
    ['Booking', r.booking],
    [es ? 'Contrato' : 'Contract', r.contract],
    [es ? 'Nave y viaje' : 'Vessel and voyage', [r.vessel, r.voyage].filter((s) => s.trim()).join(' / ')],
    [es ? 'Sello' : 'Seal', r.seal],
    [es ? 'Carga' : 'Cargo', cargoName(shipment.cargo, lang)],
    [es ? 'Ruta' : 'Route', [shipment.route.from, shipment.route.to].filter(Boolean).join(' – ')],
    [es ? 'Entrega' : 'Delivered', moment(shipment.delivery)],
  ];

  const out: string[] = [
    day.format(today),
    `${es ? 'Señores' : 'To'}: ${blank(form.carrier, 'carrier', 'naviera')}`,
    `${es ? 'Asunto' : 'Subject'}: ${subject}${r.container.trim() ? `, ${es ? 'contenedor' : 'container'} ${r.container.trim().toUpperCase()}` : ''}${r.billOfLading.trim() ? `, B/L ${r.billOfLading.trim()}` : ''}`,
    form.onBehalfOf === null
      ? es ? 'Como consignatarios de este embarque, les damos aviso por escrito de lo siguiente.' : 'As consignee of this shipment, we give you written notice of the following.'
      : es ? `En nombre de ${blank(form.onBehalfOf, '', 'consignatario')}, consignatario de este embarque, les damos aviso por escrito de lo siguiente.` : `On behalf of ${blank(form.onBehalfOf, 'consignee', '')}, consignee of this shipment, we give you written notice of the following.`,
    facts.filter(([, v]) => v.trim() !== '').map(([k, v]) => `${k}: ${v.trim()}`).join('\n'),
  ];

  if (damage) {
    out.push(`${es ? 'Daño' : 'Damage'}\n${blank(form.nature, 'describe the damage: what, how much and how it was found', 'describe el daño: qué, cuánto y cómo se comprobó')}`);
    const excursions = carrierExcursions(shipment);
    if (excursions.length > 0) {
      out.push(`${es ? 'Temperatura mientras la carga estuvo a su cargo' : 'Temperature while the cargo was in your charge'}\n${excursions.map((e) => {
        const hours = f.hours((e.end - e.start) / 60_000);
        const peak = f.temp(e.peakC);
        const main = es
          ? `- Entre el ${moment(e.start)} y el ${moment(e.end)}, el sensor de la carga estuvo ${hours} fuera del rango permitido y llegó a ${peak}.`
          : `- Between ${moment(e.start)} and ${moment(e.end)}, the cargo recorder was outside the allowed range for ${hours} and reached ${peak}.`;
        return e.confirmed ? `${main} ${es ? 'El registro de su contenedor también salió de rango en ese período.' : 'Your container’s own log also left the range during that period.'}` : main;
      }).join('\n')}`);
    }
  }
  const delays = delay ? delaysOf(shipment) : [];
  if (delay) {
    const lines = delays.map((x) => {
      const days = f.days(Number(x.data.minutes));
      if (x.code === 'DEPARTED_LATE') return es ? `- La nave zarpó ${days} después de la fecha reservada.` : `- The vessel departed ${days} after the booked date.`;
      if (x.code === 'TRANSIT_EXCEEDED') return es ? `- El viaje duró ${days} más que el tránsito acordado.` : `- The voyage took ${days} longer than the agreed transit.`;
      return es ? `- La carga se entregó ${days} después de la fecha acordada.` : `- The cargo was delivered ${days} after the agreed date.`;
    });
    out.push(`${es ? 'Atraso' : 'Delay'}\n${lines.length ? lines.join('\n') : `- ${blank('', 'state the agreed date and the actual one', 'indica la fecha acordada y la real')}`}\n${es ? 'Este atraso causó perjuicios, cuyo monto informaremos por separado.' : 'This delay caused losses, and we will send their amount separately.'}`);
  }

  const asks = [
    es ? 'Confirmar por escrito que recibieron este aviso.' : 'Confirm in writing that you received this notice.',
    ...(damage ? [
      es ? 'Conservar y enviarnos la descarga completa del contenedor, su historial de alarmas y sus registros de inspección y reparación.' : 'Keep and send us the full download from the container, its alarm history, and its inspection and repair records.',
      es ? 'Acordar una inspección conjunta de la carga.' : 'Arrange a joint inspection of the cargo.',
    ] : []),
    ...(delay ? [es ? 'Informar por escrito la causa del atraso.' : 'State the cause of the delay in writing.'] : []),
  ];
  out.push(`${es ? 'Les pedimos' : 'We ask you to'}\n${asks.map((a, i) => `${i + 1}. ${a}`).join('\n')}`);
  const articles = damage && delay ? (es ? 'los artículos 1027 y 1029' : 'articles 1027 and 1029') : es ? `el artículo ${delay ? 1029 : 1027}` : `article ${delay ? 1029 : 1027}`;
  out.push(es
    ? `Damos este aviso según ${articles} del Código de Comercio de Chile, en lo que corresponda, y sin renunciar a ningún derecho.`
    : `We give this notice under ${articles} of the Chilean Commercial Code, where applicable, and without waiving any right.`);
  out.push(`${es ? 'Atentamente' : 'Yours faithfully'},\n\n${blank(form.sender, 'name, position and company', 'nombre, cargo y empresa')}`);
  return out.join('\n\n');
}
