/** Words for finding a container and for its alerts. */
import type { Alert } from './alerts.ts';
import type { AlertFilter } from './finder.ts';
import type { Lang } from './text.ts';

interface FinderTexts {
  title: string;
  find: string;
  group: string;
  product: string;
  destination: string;
  container: string;
  allGroups: string;
  allProducts: string;
  allDestinations: string;
  pick: (n: number) => string;
  alertsButton: (n: number) => string;
  listTitle: string;
  close: string;
  clear: string;
  search: string;
  searchHint: string;
  filterLabel: string;
  filter: Record<AlertFilter, string>;
  alert: Record<Alert, string>;
  noAlerts: string;
  noticeBy: (day: string) => string;
  found: (n: number) => string;
  more: (n: number) => string;
  nothing: string;
}

const en: FinderTexts = {
  title: 'Sample containers',
  find: 'Find a container',
  group: 'Type of food', product: 'Product', destination: 'Destination', container: 'Container',
  allGroups: 'All types', allProducts: 'All products', allDestinations: 'All destinations',
  pick: (n) => (n === 1 ? 'Choose the container' : `Choose from ${n}`),
  alertsButton: (n) => (n === 1 ? '1 container with alerts' : `${n} containers with alerts`),
  listTitle: 'Containers and alerts', close: 'Close the list', clear: 'Clear filters',
  search: 'Search', searchHint: 'Container, booking, bill of lading, vessel or port',
  filterLabel: 'Alerts',
  filter: { all: 'All', any: 'With alerts', temperature: 'Temperature', delay: 'Delay', sensors: 'Sensors disagree', data: 'Missing readings', none: 'Without alerts' },
  alert: { temperature: 'Temperature', delay: 'Delay', sensors: 'Sensors disagree', data: 'Missing readings' },
  noAlerts: 'No alerts',
  noticeBy: (d) => `Notice by ${d}`,
  found: (n) => (n === 1 ? '1 container' : `${n} containers`),
  more: (n) => `Show ${n} more`,
  nothing: 'No container matches. Change the search or clear the filters.',
};

const es: FinderTexts = {
  title: 'Contenedores de ejemplo',
  find: 'Buscar un contenedor',
  group: 'Tipo de alimento', product: 'Producto', destination: 'Destino', container: 'Contenedor',
  allGroups: 'Todos los tipos', allProducts: 'Todos los productos', allDestinations: 'Todos los destinos',
  pick: (n) => (n === 1 ? 'Elige el contenedor' : `Elige entre ${n}`),
  alertsButton: (n) => (n === 1 ? '1 contenedor con alertas' : `${n} contenedores con alertas`),
  listTitle: 'Contenedores y alertas', close: 'Cerrar la lista', clear: 'Quitar filtros',
  search: 'Buscar', searchHint: 'Contenedor, booking, B/L, nave o puerto',
  filterLabel: 'Alertas',
  filter: { all: 'Todos', any: 'Con alertas', temperature: 'Temperatura', delay: 'Atraso', sensors: 'Sensores en desacuerdo', data: 'Faltan lecturas', none: 'Sin alertas' },
  alert: { temperature: 'Temperatura', delay: 'Atraso', sensors: 'Sensores en desacuerdo', data: 'Faltan lecturas' },
  noAlerts: 'Sin alertas',
  noticeBy: (d) => `Aviso hasta el ${d}`,
  found: (n) => (n === 1 ? '1 contenedor' : `${n} contenedores`),
  more: (n) => `Mostrar ${n} más`,
  nothing: 'Ningún contenedor coincide. Cambia la búsqueda o quita los filtros.',
};

export const finderTexts: Record<Lang, FinderTexts> = { en, es };
