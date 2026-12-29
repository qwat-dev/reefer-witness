/** Words for the notice, the amount and the shared link. */
import type { Limit } from './claim.ts';
import type { Lang } from './text.ts';

export interface ClaimTexts {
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
  createLink: string;
  linkUntil: (day: string) => string;
  revoke: string;
  linkField: string;
  sharedTitle: (name: string) => string;
  sharedIntro: string;
  sharedGone: string;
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
  shareHelp: 'Creates a link that opens without an account. Whoever has it can see the files, dates, references and document details of this case, including the contract number. The page leaves out your email, your weak points and the amounts, but anyone with the files can analyze them.',
  createLink: 'Create a link',
  linkUntil: (d) => `Works until ${d}. You can disable it before then.`,
  revoke: 'Disable the link',
  linkField: 'Link to the case',
  sharedTitle: (n) => `Sealed evidence: ${n}`,
  sharedIntro: 'You received a read-only copy. It shows the records as they were sealed, without the sender’s own assessment.',
  sharedGone: 'This link does not work. It may have expired, or the sender disabled it.',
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
  original: (n) => `Original Excel file: ${n}`,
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
  shareHelp: 'Crea un enlace que se abre sin cuenta. Quien lo tenga verá los archivos, las fechas, las claves y los datos de los documentos de este caso, incluido el número de contrato. La página no muestra tu correo, tus puntos débiles ni los montos, pero quien tenga los archivos puede analizarlos.',
  createLink: 'Crear un enlace',
  linkUntil: (d) => `Funciona hasta el ${d}. Puedes desactivarlo antes.`,
  revoke: 'Desactivar el enlace',
  linkField: 'Enlace al caso',
  sharedTitle: (n) => `Evidencia sellada: ${n}`,
  sharedIntro: 'Recibiste una copia de solo lectura. Muestra los registros tal como se sellaron, sin la evaluación propia de quien los envía.',
  sharedGone: 'Este enlace no funciona. Puede haber vencido, o quien lo envió lo desactivó.',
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
  original: (n) => `Archivo Excel original: ${n}`,
};

export const claimTexts: Record<Lang, ClaimTexts> = { en, es };
