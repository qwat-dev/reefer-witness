import type { CsvError } from '../engine/index.ts';
import type { BackendProblem } from './backend.ts';
import type { DateField, FileField, OwnProblem } from './own.ts';
import type { DocumentKind, PaperProblem, Reference } from './papers.ts';
import type { Certificate, Group } from './products.ts';
import type { DemoCase } from './cases.ts';
import { tripTexts } from './text.ts';
import type { Lang, Texts } from './text.ts';

export interface OwnTexts {
  title: string;
  intro: string;
  sample: string;
  files: string;
  file: Record<FileField, string>;
  fileHelp: Record<FileField, string>;
  noFile: string;
  remove: string;
  timeColumn: string;
  dateOrder: string;
  chooseOrder: string;
  dayFirst: string;
  monthFirst: string;
  tempColumn: string;
  unit: string;
  trip: string;
  from: string;
  to: string;
  offset: string;
  offsetHelp: string;
  dates: Record<DateField, string>;
  optional: string;
  promise: string;
  promiseHelp: string;
  transit: string;
  papers: string;
  papersHelp: string;
  reference: Record<Reference, string>;
  document: Record<DocumentKind, { name: string; proves: string }>;
  route: string;
  vesselVoyage: string;
  short: Record<'container' | 'booking' | 'billOfLading' | 'seal', string>;
  product: string;
  chooseProduct: string;
  otherProduct: string;
  productName: string;
  groups: Record<Group, string>;
  certificate: Record<Certificate, string>;
  published: (name: string, range: string, varies: boolean, frozen: boolean) => string;
  sampleContainer: string;
  noContainer: string;
  documentCount: (have: number, needed: number) => string;
  docNumber: string;
  docDate: string;
  docFile: string;
  addFile: string;
  hashFailed: string;
  toCollect: string;
  toCollectHelp: string;
  have: string;
  missing: string;
  mismatch: string;
  paperProblem: Record<PaperProblem, string>;
  limits: string;
  setpoint: string;
  tolerance: string;
  limitsHelp: string;
  analyze: string;
  edit: string;
  tooBig: (name: string) => string;
  notText: (name: string) => string;
  chooseCargo: string;
  problem: (p: OwnProblem) => string;
  save: string;
  saving: string;
  caseName: string;
  saveTitle: string;
  saveHelp: string;
  toSave: string;
  sealedAt: (moment: string) => string;
  sealHelp: string;
  fingerprint: Record<FileField, string>;
  account: string;
  accountHelp: string;
  email: string;
  password: string;
  passwordHelp: string;
  signIn: string;
  create: string;
  haveAccount: string;
  noAccount: string;
  signOut: string;
  forgot: string;
  sendLink: string;
  linkSent: string;
  backToSignIn: string;
  code: string;
  codeSent: (email: string) => string;
  codeHelp: string;
  activate: string;
  sendAgain: string;
  otherEmail: string;
  newPassword: string;
  newPasswordTitle: string;
  changePassword: string;
  passwordChanged: string;
  signedInAs: (email: string) => string;
  checking: string;
  working: string;
  savedCases: string;
  noSaved: string;
  open: (name: string) => string;
  del: string;
  confirmDelete: (name: string) => string;
  keep: string;
  retry: string;
  backend: Record<BackendProblem, string>;
}

const enFile = { cargo: 'cargo recorder file', container: 'container file' };
const enDates: Record<DateField, string> = {
  loaded: 'Loading at the plant', handover: 'Handover to the carrier', sailed: 'Departure', delivered: 'Delivery', planned: 'Agreed delivery', plannedSailing: 'Booked departure',
};
const enCsv = (file: string, { problem, line, value }: CsvError) =>
  `In the ${file}${line === null ? '' : `, line ${line}`}: ${
    { EMPTY: 'there are no readings.', COLUMN_MISSING: `there is no column “${value}”.`, NOT_A_TEMPERATURE: `“${value}” is not a temperature.`,
      NOT_A_TIME: `“${value}” is not a date and time the app can read. Check the column and the date format. The safest is year-month-day, such as 2026-12-15 08:30.`,
      AMBIGUOUS_DATE: `“${value}” may start with the day or with the month, and nothing in the file proves which. Choose the date format next to that file.`,
      REPEATED_TIME: `two different temperatures share the time “${value}”.` }[problem]}`;

const en: OwnTexts = {
  title: 'Analyze the records of a container',
  intro: 'Add the recorder’s file and the dates of the trip. The analysis runs in this browser, and nothing is uploaded unless you save the case.',
  sample: 'Fill in with a sample',
  files: 'Files',
  file: { cargo: 'Cargo recorder (.csv or .xlsx)', container: 'Container log (.csv or .xlsx, optional)' },
  fileHelp: { cargo: 'The recorder that travelled with the cargo.', container: 'The download from the container unit. Ask the carrier for it.' },
  noFile: 'Choose a file',
  remove: 'Remove file',
  timeColumn: 'Time column',
  dateOrder: 'Date format',
  chooseOrder: 'Choose the order',
  dayFirst: 'Day/month/year',
  monthFirst: 'Month/day/year',
  tempColumn: 'Temperature column',
  unit: 'Unit',
  trip: 'Trip',
  from: 'Port of origin',
  to: 'Destination',
  offset: 'Time zone',
  offsetHelp: 'Applies to these dates, and to file times that carry no zone of their own.',
  dates: enDates,
  optional: 'optional',
  promise: 'What the carrier promised',
  promiseHelp: 'Copy these from the booking or the contract. Leave blank what was never agreed.',
  transit: 'Longest transit (days)',
  papers: 'Shipment references and documents',
  papersHelp: 'Optional. Documents never leave this browser: the app only keeps the fingerprint of the file.',
  reference: { contract: 'Service contract', booking: 'Booking number', billOfLading: 'Bill of lading number', container: 'Container number', seal: 'Seal number', vessel: 'Vessel', voyage: 'Voyage' },
  document: {
    bookingConfirmation: { name: 'Booking confirmation', proves: 'Proves the departure and arrival dates you were given.' },
    loadingRecord: { name: 'Temperature record at loading', proves: 'Shows that the product was at its temperature when it left your hands. It includes the cooling or freezing before that.' },
    sanitary: { name: 'Official export certificate', proves: 'Shows that the authority certified the product for the country of destination. It does not prove its temperature.' },
    dus: { name: 'DUS (Chilean export declaration)', proves: 'Shows customs had accepted your cargo for export. It does not prove when the ship left.' },
    billOfLading: { name: 'Bill of lading with on-board date', proves: 'The document that certifies loading on the ship, according to Chilean Customs.' },
    delayNotice: { name: 'Delay or rollover notice', proves: 'The carrier’s own words about the change and its cause.' },
    arrivalNotice: { name: 'Arrival notice or delivery receipt', proves: 'Proves the date on which the notice periods start.' },
    maintenance: { name: 'Container inspection, alarms and repairs', proves: 'Shows whether the unit was fit before the trip and what the crew did. Article 1028 gives the consignee access to electronic records about the cargo.' },
    survey: { name: 'Joint inspection at delivery', proves: 'Records the damage with both sides present. With it, no separate damage notice is needed (article 1027).' },
  },
  route: 'Route',
  vesselVoyage: 'Vessel / voyage',
  short: { container: 'Container', booking: 'Booking', billOfLading: 'B/L', seal: 'Seal' },
  product: 'Product',
  chooseProduct: 'Choose a product',
  otherProduct: 'Another product',
  productName: 'Name of the product',
  groups: { fruit: 'Fresh fruit', vegetables: 'Fresh vegetables', meat: 'Chilled meat', seafood: 'Fresh fish and seafood', dairy: 'Dairy', frozen: 'Frozen food' },
  certificate: {
    plant: 'Phytosanitary certificate. In Chile, the SAG issues it for plant products.',
    animal: 'Export animal health certificate. In Chile, the SAG issues it for meat and dairy.',
    sea: 'Official health certificate for fish and seafood. In Chile, Sernapesca issues it.',
    any: 'In Chile, the SAG issues it for plant and animal products, and Sernapesca for fish and seafood.',
  },
  published: (n, r, varies, frozen) => `${n}: published reference ${r} (${frozen ? 'Codex Alimentarius, CAC/RCP 8-1976' : 'USDA Handbook 669'})${varies ? ', depending on the variety and origin' : ''}.`,
  sampleContainer: 'Sample container',
  noContainer: 'No container number',
  documentCount: (h, n) => `${h} of ${n} ${n === 1 ? 'document' : 'documents'}`,
  docNumber: 'Number',
  docDate: 'Date on the document',
  docFile: 'File',
  addFile: 'Add the file',
  hashFailed: 'The file could not be read. Choose it again.',
  toCollect: 'Documents for this claim',
  toCollectHelp: 'Chosen from what the analysis found.',
  have: 'You have it',
  missing: 'Missing',
  mismatch: 'Check this before the carrier does',
  paperProblem: {
    CONTAINER_NUMBER: 'The container number has a typing error: its check digit does not match.',
    BILL_DATE: 'The date on the bill of lading is not the departure date you entered. Cargo can be loaded before the ship leaves, so confirm which date is which.',
    BILL_NUMBER: 'The bill of lading number differs from the one in the references.',
    BOOKING_NUMBER: 'The booking number differs from the one in the references.',
    DUS_LATE: 'The DUS is dated after the booked departure. The carrier could argue that the cargo was not cleared in time.',
  },
  limits: 'Allowed temperature',
  setpoint: 'Set point (°C)',
  tolerance: 'Tolerance (± °C)',
  limitsHelp: 'Use the limits in your contract. From −10 °C down, the cargo counts as frozen and only warming is a failure.',
  analyze: 'Analyze',
  edit: 'Edit the data',
  tooBig: (n) => `“${n}” is larger than 2 MB. Export it with fewer readings.`,
  notText: (n) => `“${n}” is not a UTF-8 text file or an .xlsx workbook with a table of readings. Export it again as “CSV UTF-8”.`,
  chooseCargo: 'Choose the cargo recorder file.',
  problem: (p) => {
    switch (p.code) {
      case 'DATE_MISSING': return `Complete the date and time of “${enDates[p.field]}”.`;
      case 'DATE_ORDER': return `“${enDates[p.field]}” must come after the previous stage.`;
      case 'LIMITS': return 'Check the set point and the tolerance: both must be numbers, and the tolerance cannot be negative.';
      case 'TRANSIT': return 'The longest transit must be a number of days above zero, or blank.';
      case 'OUTSIDE_TRIP': return `No reading in the ${enFile[p.field]} falls within the trip. Check the dates and the time zone.`;
      case 'CSV': return enCsv(enFile[p.field], p.error);
    }
  },
  save: 'Save and seal',
  saving: 'Saving',
  caseName: 'Name of the case',
  saveTitle: 'Seal this evidence',
  saveHelp: 'Keeps your files in your account. The database records the date and a fingerprint of each file, and the app never lets anyone edit them afterwards.',
  toSave: 'To save it, sign in or create an account.',
  sealedAt: (m) => `Sealed on ${m} UTC`,
  sealHelp: 'Share these SHA-256 fingerprints with the other side. If a file changes by a single character, its fingerprint will no longer match. They show the file has not changed since this date, not that its readings are true.',
  fingerprint: { cargo: 'Cargo recorder', container: 'Container log' },
  account: 'Your account',
  accountHelp: 'You only need one to save cases.',
  email: 'Email',
  password: 'Password',
  passwordHelp: 'At least 12 characters.',
  signIn: 'Sign in',
  create: 'Create account',
  haveAccount: 'I already have an account',
  noAccount: 'I don’t have an account',
  signOut: 'Sign out',
  forgot: 'I forgot my password',
  sendLink: 'Send me a link',
  linkSent: 'If that email has an account, a link is on its way. It works for one hour. Check your spam folder too.',
  backToSignIn: 'Back to sign in',
  code: 'Code',
  codeSent: (e) => `We sent a six-digit code to ${e}. Enter it to activate your account.`,
  codeHelp: 'It works for ten minutes. Check your spam folder too. If you also receive a link, either one works.',
  activate: 'Activate my account',
  sendAgain: 'Send another code',
  otherEmail: 'Use another email',
  newPassword: 'New password',
  newPasswordTitle: 'Choose a new password',
  changePassword: 'Change password',
  passwordChanged: 'Your password has been changed. Sign in with the new one.',
  signedInAs: (e) => `Signed in as ${e}`,
  checking: 'Checking your session',
  working: 'One moment',
  savedCases: 'Saved cases',
  noSaved: 'You have no saved cases yet.',
  open: (n) => `Open ${n}`,
  del: 'Delete',
  confirmDelete: (n) => `Delete “${n}” and its files? This cannot be undone.`,
  keep: 'Keep it',
  retry: 'Try again',
  backend: {
    OFFLINE: 'The server cannot be reached. Check your connection and try again.',
    CREDENTIALS: 'The email or the password is wrong.',
    EMAIL_TAKEN: 'That email already has an account. Sign in instead.',
    EMAIL_INVALID: 'That email address is not valid.',
    PASSWORD_SHORT: 'The password must have between 12 and 128 characters.',
    TOO_MANY: 'Too many attempts. Wait a minute and try again.',
    FULL: 'Your account is full: up to 20 cases or 20 MB. Delete one to save another.',
    SIGNED_OUT: 'Your session has ended. Sign in again.',
    LINK_EXPIRED: 'That link has expired or was already used. Ask for a new one.',
    NOT_VERIFIED: 'That email has not been verified yet.',
    BAD_CODE: 'That code is wrong or has expired. After three wrong tries it stops working: ask for another.',
    UNKNOWN: 'Something failed on the server. Your data is still on this page, so you can try again.',
  },
};

const esFile = { cargo: 'el archivo del sensor de la carga', container: 'el archivo del contenedor' };
const esDates: Record<DateField, string> = {
  loaded: 'Carga en la planta', handover: 'Entrega a la naviera', sailed: 'Zarpe', delivered: 'Entrega en destino', planned: 'Entrega acordada', plannedSailing: 'Zarpe reservado',
};
const esCsv = (file: string, { problem, line, value }: CsvError) =>
  `En ${file}${line === null ? '' : `, línea ${line}`}: ${
    { EMPTY: 'no hay lecturas.', COLUMN_MISSING: `no existe la columna «${value}».`, NOT_A_TEMPERATURE: `«${value}» no es una temperatura.`,
      NOT_A_TIME: `«${value}» no es una fecha con hora que la app pueda leer. Revisa la columna y el formato de fecha. Lo más seguro es año-mes-día, como 2026-12-15 08:30.`,
      AMBIGUOUS_DATE: `«${value}» puede empezar por el día o por el mes, y nada en el archivo lo aclara. Elige el formato de fecha junto a ese archivo.`,
      REPEATED_TIME: `dos temperaturas distintas comparten la hora «${value}».` }[problem]}`;

const es: OwnTexts = {
  title: 'Analiza los registros de un contenedor',
  intro: 'Agrega el archivo del sensor y las fechas del viaje. El análisis se hace en este navegador y nada se sube, a menos que guardes el caso.',
  sample: 'Llenar con un ejemplo',
  files: 'Archivos',
  file: { cargo: 'Sensor de la carga (.csv o .xlsx)', container: 'Registro del contenedor (.csv o .xlsx, opcional)' },
  fileHelp: { cargo: 'El sensor que viajó con la carga.', container: 'La descarga del equipo del contenedor. Pídesela a la naviera.' },
  noFile: 'Elegir un archivo',
  remove: 'Quitar archivo',
  timeColumn: 'Columna de hora',
  dateOrder: 'Formato de fecha',
  chooseOrder: 'Elige el orden',
  dayFirst: 'Día/mes/año',
  monthFirst: 'Mes/día/año',
  tempColumn: 'Columna de temperatura',
  unit: 'Unidad',
  trip: 'Viaje',
  from: 'Puerto de origen',
  to: 'Destino',
  offset: 'Zona horaria',
  offsetHelp: 'Se aplica a estas fechas y a las horas del archivo que no indiquen su zona.',
  dates: esDates,
  optional: 'opcional',
  promise: 'Lo que prometió la naviera',
  promiseHelp: 'Cópialo de la reserva o del contrato. Deja en blanco lo que nunca se acordó.',
  transit: 'Tránsito máximo (días)',
  papers: 'Claves y documentos del embarque',
  papersHelp: 'Opcional. Los documentos no salen de este navegador: la app solo guarda la huella del archivo.',
  reference: { contract: 'Contrato de servicio', booking: 'Número de reserva (booking)', billOfLading: 'Número de B/L', container: 'Número de contenedor', seal: 'Número de sello', vessel: 'Nave', voyage: 'Viaje' },
  document: {
    bookingConfirmation: { name: 'Confirmación de reserva (booking)', proves: 'Prueba las fechas de zarpe y llegada que te dieron.' },
    loadingRecord: { name: 'Registro de temperatura al cargar', proves: 'Muestra que el producto estaba a su temperatura cuando salió de tus manos. Incluye el enfriado o congelado previo.' },
    sanitary: { name: 'Certificado oficial de exportación', proves: 'Muestra que la autoridad certificó el producto para el país de destino. No prueba su temperatura.' },
    dus: { name: 'DUS (Documento Único de Salida)', proves: 'Muestra que Aduanas había aceptado tu carga para exportar. No prueba cuándo zarpó el barco.' },
    billOfLading: { name: 'Conocimiento de embarque (B/L) con fecha a bordo', proves: 'Es el documento que certifica el embarque, según la norma de Aduanas.' },
    delayNotice: { name: 'Aviso de atraso o cambio de nave', proves: 'Lo que la propia naviera dijo sobre el cambio y su causa.' },
    arrivalNotice: { name: 'Aviso de llegada o recibo de entrega', proves: 'Prueba la fecha desde la que corren los plazos de aviso.' },
    maintenance: { name: 'Inspección, alarmas y reparaciones del contenedor', proves: 'Muestra si el equipo estaba apto antes del viaje y qué hizo la tripulación. El artículo 1028 da al consignatario acceso a los registros electrónicos sobre la carga.' },
    survey: { name: 'Inspección conjunta en la entrega', proves: 'Deja constancia del daño con ambas partes presentes. Con ella no hace falta otro aviso de daño (artículo 1027).' },
  },
  route: 'Ruta',
  vesselVoyage: 'Nave / viaje',
  short: { container: 'Contenedor', booking: 'Booking', billOfLading: 'B/L', seal: 'Sello' },
  product: 'Producto',
  chooseProduct: 'Elige un producto',
  otherProduct: 'Otro producto',
  productName: 'Nombre del producto',
  groups: { fruit: 'Fruta fresca', vegetables: 'Verduras frescas', meat: 'Carne refrigerada', seafood: 'Pescados y mariscos frescos', dairy: 'Lácteos', frozen: 'Congelados' },
  certificate: {
    plant: 'Certificado fitosanitario. En Chile lo emite el SAG para productos vegetales.',
    animal: 'Certificado zoosanitario de exportación. En Chile lo emite el SAG para carnes y lácteos.',
    sea: 'Certificado sanitario oficial de productos pesqueros. En Chile lo emite Sernapesca.',
    any: 'En Chile lo emite el SAG para productos vegetales y pecuarios, y Sernapesca para los pesqueros.',
  },
  published: (n, r, varies, frozen) => `${n}: referencia publicada ${r} (${frozen ? 'Codex Alimentarius, CAC/RCP 8-1976' : 'USDA, manual 669'})${varies ? ', según variedad y origen' : ''}.`,
  sampleContainer: 'Contenedor de ejemplo',
  noContainer: 'Sin número de contenedor',
  documentCount: (h, n) => `${h} de ${n} ${n === 1 ? 'documento' : 'documentos'}`,
  docNumber: 'Número',
  docDate: 'Fecha del documento',
  docFile: 'Archivo',
  addFile: 'Agregar el archivo',
  hashFailed: 'No se pudo leer el archivo. Elígelo de nuevo.',
  toCollect: 'Documentos para este reclamo',
  toCollectHelp: 'Elegidos según lo que encontró el análisis.',
  have: 'Lo tienes',
  missing: 'Falta',
  mismatch: 'Revisa esto antes que la naviera',
  paperProblem: {
    CONTAINER_NUMBER: 'El número de contenedor tiene un error de escritura: su dígito verificador no coincide.',
    BILL_DATE: 'La fecha del B/L no es la del zarpe que ingresaste. La carga puede subir a bordo antes de zarpar, así que confirma qué fecha es cada una.',
    BILL_NUMBER: 'El número del B/L es distinto del que pusiste en las claves.',
    BOOKING_NUMBER: 'El número de la reserva es distinto del que pusiste en las claves.',
    DUS_LATE: 'El DUS tiene fecha posterior al zarpe reservado. La naviera podría alegar que la carga no estaba autorizada a tiempo.',
  },
  limits: 'Temperatura permitida',
  setpoint: 'Consigna (°C)',
  tolerance: 'Tolerancia (± °C)',
  limitsHelp: 'Usa los límites de tu contrato. Desde −10 °C hacia abajo, la carga se considera congelada y solo cuenta como falla que se caliente.',
  analyze: 'Analizar',
  edit: 'Editar los datos',
  tooBig: (n) => `«${n}» pesa más de 2 MB. Expórtalo con menos lecturas.`,
  notText: (n) => `«${n}» no es un archivo de texto UTF-8 ni un libro .xlsx con una tabla de lecturas. Expórtalo de nuevo como «CSV UTF-8».`,
  chooseCargo: 'Elige el archivo del sensor de la carga.',
  problem: (p) => {
    switch (p.code) {
      case 'DATE_MISSING': return `Completa la fecha y la hora de «${esDates[p.field]}».`;
      case 'DATE_ORDER': return `«${esDates[p.field]}» debe ser posterior a la etapa anterior.`;
      case 'LIMITS': return 'Revisa la consigna y la tolerancia: ambas deben ser números y la tolerancia no puede ser negativa.';
      case 'TRANSIT': return 'El tránsito máximo debe ser un número de días mayor que cero, o quedar en blanco.';
      case 'OUTSIDE_TRIP': return `Ninguna lectura de ${esFile[p.field]} cae dentro del viaje. Revisa las fechas y la zona horaria.`;
      case 'CSV': return esCsv(esFile[p.field], p.error);
    }
  },
  save: 'Guardar y sellar',
  saving: 'Guardando',
  caseName: 'Nombre del caso',
  saveTitle: 'Sella esta evidencia',
  saveHelp: 'Guarda tus archivos en tu cuenta. La base de datos registra la fecha y una huella de cada archivo, y la app no permite que nadie los edite después.',
  toSave: 'Para guardarlo, inicia sesión o crea una cuenta.',
  sealedAt: (m) => `Sellado el ${m} UTC`,
  sealHelp: 'Comparte estas huellas SHA-256 con la otra parte. Si un archivo cambia en un solo carácter, su huella ya no coincidirá. Muestran que el archivo no cambió desde esta fecha, no que sus lecturas sean verdaderas.',
  fingerprint: { cargo: 'Sensor de la carga', container: 'Registro del contenedor' },
  account: 'Tu cuenta',
  accountHelp: 'Solo la necesitas para guardar casos.',
  email: 'Correo',
  password: 'Contraseña',
  passwordHelp: 'Al menos 12 caracteres.',
  signIn: 'Iniciar sesión',
  create: 'Crear cuenta',
  haveAccount: 'Ya tengo una cuenta',
  noAccount: 'No tengo cuenta',
  signOut: 'Cerrar sesión',
  forgot: 'Olvidé mi contraseña',
  sendLink: 'Enviarme un enlace',
  linkSent: 'Si ese correo tiene una cuenta, el enlace va en camino. Funciona durante una hora. Revisa también el correo no deseado.',
  backToSignIn: 'Volver a iniciar sesión',
  code: 'Código',
  codeSent: (e) => `Enviamos un código de seis dígitos a ${e}. Escríbelo para activar tu cuenta.`,
  codeHelp: 'Sirve durante diez minutos. Revisa también el correo no deseado. Si además te llega un enlace, sirve cualquiera de los dos.',
  activate: 'Activar mi cuenta',
  sendAgain: 'Enviar otro código',
  otherEmail: 'Usar otro correo',
  newPassword: 'Contraseña nueva',
  newPasswordTitle: 'Elige una contraseña nueva',
  changePassword: 'Cambiar contraseña',
  passwordChanged: 'Tu contraseña cambió. Inicia sesión con la nueva.',
  signedInAs: (e) => `Sesión iniciada como ${e}`,
  checking: 'Comprobando tu sesión',
  working: 'Un momento',
  savedCases: 'Casos guardados',
  noSaved: 'Todavía no tienes casos guardados.',
  open: (n) => `Abrir ${n}`,
  del: 'Eliminar',
  confirmDelete: (n) => `¿Eliminar «${n}» y sus archivos? No se puede deshacer.`,
  keep: 'Conservarlo',
  retry: 'Reintentar',
  backend: {
    OFFLINE: 'No se puede conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.',
    CREDENTIALS: 'El correo o la contraseña no son correctos.',
    EMAIL_TAKEN: 'Ese correo ya tiene una cuenta. Inicia sesión.',
    EMAIL_INVALID: 'Ese correo no es válido.',
    PASSWORD_SHORT: 'La contraseña debe tener entre 12 y 128 caracteres.',
    TOO_MANY: 'Demasiados intentos. Espera un minuto e inténtalo de nuevo.',
    FULL: 'Tu cuenta está llena: hasta 20 casos o 20 MB. Elimina uno para guardar otro.',
    SIGNED_OUT: 'Tu sesión terminó. Inicia sesión de nuevo.',
    LINK_EXPIRED: 'Ese enlace venció o ya se usó. Pide uno nuevo.',
    NOT_VERIFIED: 'Ese correo todavía no está verificado.',
    BAD_CODE: 'Ese código es incorrecto o venció. Tras tres intentos fallidos deja de servir: pide otro.',
    UNKNOWN: 'Algo falló en el servidor. Tus datos siguen en esta página, así que puedes reintentar.',
  },
};

export const ownTexts: Record<Lang, OwnTexts> = { en, es };

/** The samples only warm up. A person's own cargo may also get too cold. */
export function ownCaseTexts(base: Texts, lang: Lang, shipment: DemoCase | null): Texts {
  const spanish = lang === 'es';
  const t = shipment ? tripTexts(base, lang, shipment) : base;
  const { exporter, carrier } = t.headline;
  return {
    ...t,
    lateFacts: (d) => (spanish ? `Se entregó ${d} después de lo acordado.` : `Delivered ${d} later than agreed.`),
    headline: {
      exporter: {
        ...exporter,
        holds: (w) => (spanish ? `La carga salió de rango ${w} y el registro del contenedor lo confirma` : `The cargo left its range ${w}, and the container’s own log confirms it`),
        contested: (w) => (spanish ? `La carga salió de rango ${w}, pero la evidencia es discutible` : `The cargo left its range ${w}, but the evidence can be disputed`),
      },
      carrier: {
        ...carrier,
        holds: (w) => (spanish ? `El registro del contenedor también salió de rango ${w}` : `The container’s log also left its range ${w}`),
      },
    },
    findings: {
      ...t.findings,
      CONTAINER_CONTRADICTS_CARGO: (v) => ({
        ...t.findings.CONTAINER_CONTRADICTS_CARGO(v),
        carrier: spanish
          ? { title: 'El aire de retorno no muestra un cambio sostenido', body: `El sensor de la carga llegó a ${v.peak} y el aire de retorno no lo acompañó en esas ${v.hours}. Revisa la ubicación y la calibración del sensor.` }
          : { title: 'The return air shows no lasting change', body: `The cargo recorder reached ${v.peak} and the return air did not follow it during those ${v.hours}. Check the recorder’s position and calibration.` },
      }),
      CONTAINER_DATA_MISSING: (v) => ({
        ...t.findings.CONTAINER_DATA_MISSING(v),
        carrier: spanish
          ? { title: 'Un solo registro cubre este cambio', body: 'El registro del contenedor no cubre este período, así que falta una confirmación independiente.' }
          : { title: 'Only one record covers this change', body: 'The container’s log does not cover this period, so it lacks independent confirmation.' },
      }),
      CONTAINER_CONFIRMS_CARGO: (v) => {
        const text = t.findings.CONTAINER_CONFIRMS_CARGO(v);
        return { ...text, carrier: { ...text.carrier, title: spanish ? 'El registro del contenedor muestra lo mismo' : 'The container’s log shows the same thing' } };
      },
    },
    deadlineNote: (d) => spanish
      ? `Se cuenta desde la entrega del ${d}. Considera los feriados de fecha fija y Semana Santa; si coincide otro feriado, el plazo real es posterior. Código de Comercio, artículo 1027. Confirma qué ley rige tu contrato.`
      : `Counted from delivery on ${d}. It considers fixed-date Chilean holidays and Easter; if another holiday applies, the real date is later. Commercial Code, article 1027. Confirm which law governs your contract.`,
    footer: spanish
      ? 'Reefer Witness muestra cuándo la temperatura salió de rango. No prueba qué causó el daño ni es asesoría legal.'
      : 'Reefer Witness shows when temperatures left the range. It does not prove what caused the damage, and it is not legal advice.',
  };
}
