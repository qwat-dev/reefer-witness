/** Words for the notice, the amount and the shared link. */
import type { Limit } from './claim.ts';
import type { Lang } from './text.ts';

interface ClaimTexts {
  notice: string;
  noticeHelp: string;
  noticeLink: string;
  consignee: string;
  covers: string;
  damage: string;
  delay: string;
  chooseOne: string;
  sendBy: (visible: string, hidden: string) => string;
  sendDelayBy: (day: string) => string;
  visibleOverdue: (visible: string) => string;
  onlyHidden: (hidden: string) => string;
  damageOverdue: (hidden: string) => string;
  presumed: string;
  delayOverdue: (day: string) => string;
  lapsed: string;
  pulp: string;
  pulpHelp: string;
  pulpField: string;
  optional: string;
  pulpEmpty: string;
  pulpInvalid: string;
  pulpMeasured: string;
  pulpPeak: string;
  pulpDelivery: string;
  allowed: string;
  pulpIn: string;
  pulpOut: (degrees: string, above: boolean) => string;
  pulpReading: Record<'in' | 'out', Record<'agrees' | 'differs', string>>;
  pulpJump: (degrees: string) => string;
  verify: string;
  verifyHelp: string;
  verifyField: string;
  verifyInvalid: string;
  verifyMatch: (count: string) => string;
  verifyPart: (position: string, count: string) => string;
  verifyFile: (file: string) => string;
  verifyNone: string;
  weak: string;
  carrier: string;
  sender: string;
  capacity: string;
  isConsignee: string;
  onBehalf: string;
  consigneeName: string;
  nature: string;
  natureHelp: string;
  language: string;
  copy: string;
  copied: string;
  copyFailed: string;
  print: string;
  review: string;
  amount: string;
  amountHelp: string;
  cause: string;
  currency: string;
  expected: string;
  obtained: string;
  extra: string;
  packages: string;
  packagesHelp: string;
  grossKg: string;
  unitValue: string;
  unitHelp: string;
  unitLink: string;
  freight: string;
  contractFreight: string;
  sameFreight: string;
  loss: string;
  limit: string;
  claimable: string;
  basis: Record<Limit['basis'], string>;
  over: (amount: string) => string;
  incomplete: string;
  amountNote: string;
  share: string;
  shareHelp: string;
  recipient: string;
  createLink: string;
  onlyFor: (email: string) => string;
  linkUntil: (day: string) => string;
  revoke: string;
  linkField: string;
  sharedTitle: (name: string) => string;
  sharedIntro: string;
  sharedGone: (email: string) => string;
  ownLink: (email: string) => string;
  locked: string;
  sendPin: string;
  pinSent: (email: string) => string;
  pin: string;
  openCase: string;
  opening: string;
  sealedCase: string;
  home: string;
  integrity: string;
  integrityHelp: string;
  intact: string;
  changed: string;
  compare: string;
  compareHelp: string;
  matches: (file: string) => string;
  noMatch: string;
  availableUntil: (day: string) => string;
  original: (name: string) => string;
}

const en: ClaimTexts = {
  notice: 'Notice to the carrier',
  noticeHelp: 'Fill in what is missing, then copy or print it. Nothing you write here is sent or saved.',
  noticeLink: 'Write the notice',
  consignee: 'Article 1027 speaks of a notice given by the consignee, usually your buyer. Have them sign it, or sign on their behalf with their authorization.',
  covers: 'What the notice covers',
  damage: 'Damage',
  delay: 'Delay',
  chooseOne: 'Choose damage, delay or both.',
  sendBy: (v, h) => `Damage: by ${v} if it is visible, or by ${h} if it is not.`,
  sendDelayBy: (d) => `Delay: by ${d}.`,
  visibleOverdue: (v) => `The deadline for visible damage passed on ${v}.`,
  onlyHidden: (h) => `Only a notice of non-visible damage is still on time, until ${h}.`,
  damageOverdue: (h) => `Both deadlines for damage have passed. The last one was ${h}.`,
  presumed: 'Without notice in time, the law presumes that the cargo was delivered as documented, unless you prove otherwise.',
  delayOverdue: (d) => `The deadline for delay passed on ${d}.`,
  lapsed: 'Without notice in time, the right to compensation for delay lapses (article 1029).',
  pulp: 'Pulp temperature at destination',
  pulpHelp: 'Compare what was measured in the product on arrival with the cargo recorder. The figure stays on this page and is not added to the notice.',
  pulpField: 'Pulp temperature (°C)',
  optional: 'optional',
  pulpEmpty: 'Enter the temperature to compare it.',
  pulpInvalid: 'Write a temperature in °C, such as 4.7 or -0.5.',
  pulpMeasured: 'Pulp at destination',
  pulpPeak: 'Recorder’s peak',
  pulpDelivery: 'Recorder at delivery',
  allowed: 'Allowed range',
  pulpIn: 'The pulp was in range when measured',
  pulpOut: (d, above) => `The pulp was ${d} ${above ? 'above' : 'below'} the limit`,
  pulpReading: {
    in: { agrees: 'The recorder did not leave its range either.', differs: 'This does not rule out the earlier deviation: the cargo may have returned to its temperature during the trip.' },
    out: { agrees: 'The recorder also left the range in that direction. Keep the surveyor’s record with the time, the boxes sampled and the thermometer used.', differs: 'The recorder shows no lasting deviation in that direction. Check where it was placed, its calibration and how the pulp was measured.' },
  },
  pulpJump: (d) => `There is a difference of ${d} from what the recorder showed at delivery. Expect to be asked about it.`,
  verify: 'Verify a fingerprint',
  verifyHelp: 'Paste the SHA-256 fingerprint that you received by another route, such as an email from the day of delivery. Copying the one on this page proves nothing.',
  verifyField: 'SHA-256 fingerprint',
  verifyInvalid: 'A SHA-256 fingerprint has 64 characters, from 0 to 9 and from a to f.',
  verifyMatch: (n) => `It matches: ${n} messages, none altered`,
  verifyPart: (p, n) => `It matches the chain up to message ${p} of ${n}. To verify all of it, use the final fingerprint.`,
  verifyFile: (n) => `It matches the sealed file: ${n}`,
  verifyNone: 'It does not match. This copy has changed since it was sealed, or the fingerprint belongs to something else.',
  weak: 'The analysis found a serious weak point. The notice does not mention it, but the carrier may. Read it above before you send this.',
  carrier: 'Carrier',
  sender: 'Who signs',
  capacity: 'Signs as',
  isConsignee: 'The consignee',
  onBehalf: 'On behalf of the consignee',
  consigneeName: 'Consignee',
  nature: 'Describe the damage',
  natureHelp: 'The law asks for the nature of the damage: for example, how many boxes, what was found and who checked it.',
  language: 'Language of the notice',
  copy: 'Copy the text',
  copied: 'Copied',
  copyFailed: 'The browser did not allow copying. Select the text and copy it.',
  print: 'Print or save as PDF',
  review: 'This is a draft based on Chilean law. Have a lawyer review it, and check which law governs your contract.',
  amount: 'How much you could claim',
  amountHelp: 'An estimate with the limits of the Chilean Commercial Code. These figures stay on this page and are not saved.',
  cause: 'Cause of the loss',
  currency: 'Currency',
  expected: 'What the cargo should have sold for',
  obtained: 'What it sold for',
  extra: 'Other costs',
  packages: 'Packages listed in the bill of lading',
  packagesHelp: 'If the bill of lading does not list them, the whole container counts as one.',
  grossKg: 'Gross weight of the damaged goods (kg)',
  unitValue: 'Value of 1 SDR in that currency',
  unitHelp: 'The SDR is the unit of account of the International Monetary Fund, which publishes its value every working day.',
  unitLink: 'See today’s value on the IMF site',
  freight: 'Freight of the delayed goods',
  contractFreight: 'Total freight of the contract',
  sameFreight: 'blank if it is the same',
  loss: 'Your loss',
  limit: 'Legal limit',
  claimable: 'You could claim up to',
  basis: { packages: '835 SDR per package (article 992)', weight: '2.5 SDR per gross kilogram (article 992)', freight: '2.5 times the freight, up to the total freight of the contract (article 993)' },
  over: (a) => `${a} of your loss is above the limit. Check it against your cargo insurance.`,
  incomplete: 'Fill in the figures to see the estimate. Write them like 25000 or 25,000.50.',
  amountNote: 'A contract may set higher limits (article 997). The limits do not apply if the carrier caused the loss on purpose or recklessly (article 1001). Interest and court costs are separate (article 995).',
  share: 'Share this sealed case',
  shareHelp: 'Creates a link for one person. They open it with a PIN that the app sends to their email, so it does not work if it is forwarded. They can see the files, dates, references and document details of this case, including the contract number. The page leaves out your email, your weak points and the amounts, but anyone with the files can analyze them.',
  recipient: 'Email of the person who will open it',
  createLink: 'Create a link',
  onlyFor: (e) => `Send it to ${e}. Only that address can open it.`,
  linkUntil: (d) => `Works until ${d}. You can disable it before then.`,
  revoke: 'Disable the link',
  linkField: 'Link to the case',
  sharedTitle: (n) => `Sealed evidence: ${n}`,
  sharedIntro: 'You received a read-only copy. It shows the records as they were sealed, without the sender’s own assessment.',
  sharedGone: (e) => `This link does not open with ${e}. It may be for another address, or it expired or was disabled.`,
  ownLink: (e) => `It opened without a PIN because you are signed in as its owner. ${e} will need the PIN sent to that address.`,
  locked: 'This case is protected. Enter the email address that the sender shared it with, and you will receive a PIN.',
  sendPin: 'Send me the PIN',
  pinSent: (e) => `We sent a six-digit PIN to ${e}. It works for ten minutes. Check your spam folder too.`,
  pin: 'PIN',
  openCase: 'Open the case',
  opening: 'Opening the sealed case',
  sealedCase: 'Sealed case',
  home: 'Go to Reefer Witness',
  integrity: 'Has anything changed?',
  integrityHelp: 'This browser recalculated the SHA-256 fingerprint of the files it received and compared it with the one sealed on that date.',
  intact: 'The files match their sealed fingerprints',
  changed: 'The files do not match their sealed fingerprints. Do not rely on this copy.',
  compare: 'Check a file you received',
  compareHelp: 'Choose a file that someone sent you separately. It is compared here and never uploaded.',
  matches: (n) => `“${n}” is identical to the sealed file`,
  noMatch: 'That file is not identical to any sealed file.',
  availableUntil: (d) => `This link works until ${d}.`,
  original: (n) => `Original .xlsx file: ${n}`,
};

const es: ClaimTexts = {
  notice: 'Aviso a la naviera',
  noticeHelp: 'Completa lo que falta y luego cópialo o imprímelo. Nada de lo que escribas aquí se envía ni se guarda.',
  noticeLink: 'Escribir el aviso',
  consignee: 'El artículo 1027 habla de un aviso que da el consignatario, normalmente tu comprador. Pídele que lo firme, o firma en su nombre con su autorización.',
  covers: 'Qué cubre el aviso',
  damage: 'Daño',
  delay: 'Atraso',
  chooseOne: 'Elige daño, atraso o ambos.',
  sendBy: (v, h) => `Daño: hasta el ${v} si es visible, o hasta el ${h} si no lo es.`,
  sendDelayBy: (d) => `Atraso: hasta el ${d}.`,
  visibleOverdue: (v) => `El plazo para daño visible venció el ${v}.`,
  onlyHidden: (h) => `Solo estás a tiempo de avisar por daño no visible, hasta el ${h}.`,
  damageOverdue: (h) => `Los dos plazos por daño vencieron. El último fue el ${h}.`,
  presumed: 'Sin aviso a tiempo, la ley presume que la carga se entregó como dicen los documentos, salvo que pruebes lo contrario.',
  delayOverdue: (d) => `El plazo por atraso venció el ${d}.`,
  lapsed: 'Sin aviso a tiempo, caduca el derecho a indemnización por el atraso (artículo 1029).',
  pulp: 'Temperatura de pulpa en destino',
  pulpHelp: 'Compara lo que se midió en el producto al llegar con el sensor de la carga. La cifra queda en esta página y no se agrega al aviso.',
  pulpField: 'Temperatura de pulpa (°C)',
  optional: 'opcional',
  pulpEmpty: 'Ingresa la temperatura para compararla.',
  pulpInvalid: 'Escribe una temperatura en °C, como 4,7 o -0,5.',
  pulpMeasured: 'Pulpa en destino',
  pulpPeak: 'Pico del sensor',
  pulpDelivery: 'Sensor al entregar',
  allowed: 'Rango permitido',
  pulpIn: 'La pulpa estaba en rango al medirla',
  pulpOut: (d, above) => `La pulpa estaba ${d} ${above ? 'sobre' : 'bajo'} el límite`,
  pulpReading: {
    in: { agrees: 'El sensor tampoco salió de rango.', differs: 'Esto no descarta la desviación anterior: la carga pudo volver a su temperatura durante el viaje.' },
    out: { agrees: 'El sensor también salió de rango en ese sentido. Guarda el registro del surveyor con la hora, las cajas muestreadas y el termómetro usado.', differs: 'El sensor no muestra una desviación sostenida en ese sentido. Revisa dónde iba, su calibración y cómo se midió la pulpa.' },
  },
  pulpJump: (d) => `Hay ${d} de diferencia con lo que marcaba el sensor al entregar. Es probable que te pregunten por eso.`,
  verify: 'Verificar huella',
  verifyHelp: 'Pega la huella SHA-256 que recibiste por otra vía, como un correo del día de la entrega. Copiar la de esta misma página no prueba nada.',
  verifyField: 'Huella SHA-256',
  verifyInvalid: 'Una huella SHA-256 tiene 64 caracteres, del 0 al 9 y de la a a la f.',
  verifyMatch: (n) => `Coincide: ${n} mensajes, ninguno alterado`,
  verifyPart: (p, n) => `Coincide con la cadena hasta el mensaje ${p} de ${n}. Para verificarla completa, usa la huella final.`,
  verifyFile: (n) => `Coincide con el archivo sellado: ${n}`,
  verifyNone: 'No coincide. Esta copia cambió después de sellarse, o la huella es de otra cosa.',
  weak: 'El análisis encontró un punto débil grave. El aviso no lo menciona, pero la naviera podría hacerlo. Léelo más arriba antes de enviarlo.',
  carrier: 'Naviera',
  sender: 'Quién firma',
  capacity: 'Firma como',
  isConsignee: 'El consignatario',
  onBehalf: 'En nombre del consignatario',
  consigneeName: 'Consignatario',
  nature: 'Describe el daño',
  natureHelp: 'La ley pide indicar la naturaleza del daño: por ejemplo, cuántas cajas, qué se encontró y quién lo revisó.',
  language: 'Idioma del aviso',
  copy: 'Copiar el texto',
  copied: 'Copiado',
  copyFailed: 'El navegador no permitió copiar. Selecciona el texto y cópialo.',
  print: 'Imprimir o guardar en PDF',
  review: 'Es un borrador basado en la ley chilena. Pide a un abogado que lo revise y confirma qué ley rige tu contrato.',
  amount: 'Cuánto podrías reclamar',
  amountHelp: 'Una estimación con los límites del Código de Comercio chileno. Estas cifras quedan en esta página y no se guardan.',
  cause: 'Causa de la pérdida',
  currency: 'Moneda',
  expected: 'En cuánto debía venderse la carga',
  obtained: 'En cuánto se vendió',
  extra: 'Otros costos',
  packages: 'Bultos indicados en el B/L',
  packagesHelp: 'Si el B/L no los indica, todo el contenedor cuenta como uno.',
  grossKg: 'Peso bruto de la carga dañada (kg)',
  unitValue: 'Valor de 1 DEG en esa moneda',
  unitHelp: 'El DEG es la unidad de cuenta del Fondo Monetario Internacional, que publica su valor cada día hábil.',
  unitLink: 'Ver el valor de hoy en el sitio del FMI',
  freight: 'Flete de la carga atrasada',
  contractFreight: 'Flete total del contrato',
  sameFreight: 'en blanco si es el mismo',
  loss: 'Tu pérdida',
  limit: 'Límite legal',
  claimable: 'Podrías reclamar hasta',
  basis: { packages: '835 DEG por bulto (artículo 992)', weight: '2,5 DEG por kilo bruto (artículo 992)', freight: '2,5 veces el flete, sin superar el flete total del contrato (artículo 993)' },
  over: (a) => `${a} de tu pérdida superan el límite. Revísalo con tu seguro de carga.`,
  incomplete: 'Completa las cifras para ver la estimación. Escríbelas como 25000 o 25.000,50.',
  amountNote: 'El contrato puede fijar límites mayores (artículo 997). Los límites no se aplican si la naviera causó la pérdida con intención o temerariamente (artículo 1001). Los intereses y las costas van aparte (artículo 995).',
  share: 'Comparte este caso sellado',
  shareHelp: 'Crea un enlace para una persona. Lo abre con un PIN que la app envía a su correo, así que no sirve si alguien lo reenvía. Verá los archivos, las fechas, las claves y los datos de los documentos de este caso, incluido el número de contrato. La página no muestra tu correo, tus puntos débiles ni los montos, pero quien tenga los archivos puede analizarlos.',
  recipient: 'Correo de la persona que lo abrirá',
  createLink: 'Crear un enlace',
  onlyFor: (e) => `Envíaselo a ${e}. Solo se abre con ese correo.`,
  linkUntil: (d) => `Funciona hasta el ${d}. Puedes desactivarlo antes.`,
  revoke: 'Desactivar el enlace',
  linkField: 'Enlace al caso',
  sharedTitle: (n) => `Evidencia sellada: ${n}`,
  sharedIntro: 'Recibiste una copia de solo lectura. Muestra los registros tal como se sellaron, sin la evaluación propia de quien los envía.',
  sharedGone: (e) => `Este enlace no se abre con ${e}. Puede ser para otro correo, haber vencido o estar desactivado.`,
  ownLink: (e) => `Se abrió sin PIN porque iniciaste sesión como dueño del caso. A ${e} sí se le pedirá el PIN que llega a ese correo.`,
  locked: 'Este caso está protegido. Escribe el correo con el que te lo compartieron y recibirás un PIN.',
  sendPin: 'Enviarme el PIN',
  pinSent: (e) => `Enviamos un PIN de seis dígitos a ${e}. Sirve durante diez minutos. Revisa también el correo no deseado.`,
  pin: 'PIN',
  openCase: 'Abrir el caso',
  opening: 'Abriendo el caso sellado',
  sealedCase: 'Caso sellado',
  home: 'Ir a Reefer Witness',
  integrity: '¿Cambió algo?',
  integrityHelp: 'Este navegador volvió a calcular la huella SHA-256 de los archivos recibidos y la comparó con la que se selló en esa fecha.',
  intact: 'Los archivos coinciden con sus huellas selladas',
  changed: 'Los archivos no coinciden con sus huellas selladas. No confíes en esta copia.',
  compare: 'Comprobar un archivo que recibiste',
  compareHelp: 'Elige un archivo que te hayan enviado por otra vía. Se compara aquí y no se sube.',
  matches: (n) => `«${n}» es idéntico al archivo sellado`,
  noMatch: 'Ese archivo no es idéntico a ninguno de los sellados.',
  availableUntil: (d) => `Este enlace funciona hasta el ${d}.`,
  original: (n) => `Archivo .xlsx original: ${n}`,
};

export const claimTexts: Record<Lang, ClaimTexts> = { en, es };
