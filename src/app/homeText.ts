/** Words for the front page. It promises only what the app does. */
import type { Alert } from './alerts.ts';
import type { Lang } from './text.ts';

interface HomeTexts {
  nav: { samples: string; analyze: string; login: string; mine: string; menu: string };
  title: string;
  lead: string;
  start: string;
  see: string;
  noAccount: string;
  proofTitle: string;
  proofHelp: string;
  openThis: string;
  clockTitle: string;
  clockBody: string;
  clock: { when: string; what: string; law: string }[];
  stepsTitle: string;
  steps: { title: string; body: string }[];
  linkTitle: string;
  linkBody: string;
  linkNow: string;
  linkSee: string;
  carriers: { name: string; body: string }[];
  linkNote: string;
  findTitle: string;
  findBody: string;
  finds: Record<Alert, { title: string; body: string }>;
  open: (container: string) => string;
  trustTitle: string;
  trust: { title: string; body: string }[];
  foodTitle: string;
  foodBody: (products: number) => string;
  endTitle: string;
  endBody: string;
  create: string;
  small: string;
  loginTitle: string;
  loginBody: string;
  signupBody: string;
}

const en: HomeTexts = {
  nav: { samples: 'Examples', analyze: 'Analyze', login: 'Sign in', mine: 'My containers', menu: 'Main' },
  title: 'Build your claim knowing what the carrier will answer',
  lead: 'Reefer Witness compares your cargo recorder with the container’s own log, shows who had the cargo when the cold failed or the ship ran late, and drafts the notice to the carrier.',
  start: 'Analyze a container',
  see: 'See a finished analysis',
  noAccount: 'You need no account to analyze. Your files stay in your browser until you choose to save them.',
  proofTitle: 'One trip, two readings',
  proofHelp: 'Switch sides: first what you need to gather, then what the carrier would answer.',
  openThis: 'Open this container',
  clockTitle: 'The clock starts at delivery',
  clockBody: 'Without written notice of damage in time, the law presumes that the cargo was delivered as documented, unless you prove otherwise. Without notice of delay, the right to compensation lapses. The app counts the days and writes the draft.',
  clock: [
    { when: 'Next working day', what: 'Damage you can see', law: 'Chilean Commercial Code, article 1027' },
    { when: '15 days', what: 'Damage you cannot see', law: 'Chilean Commercial Code, article 1027' },
    { when: '60 days', what: 'Losses caused by delay', law: 'Chilean Commercial Code, article 1029' },
  ],
  stepsTitle: 'From two files to a claim',
  steps: [
    { title: 'Upload the records', body: 'The recorder that travelled with the cargo and, if you have it, the container’s log. CSV or Excel, with the dates and documents of the shipment.' },
    { title: 'Read both sides', body: 'See what supports your claim, what weakens it and which documents are missing, before the carrier points it out.' },
    { title: 'Notify, estimate and share', body: 'Complete the notice, compare your loss with the legal limits, and send the sealed evidence with a link that you can disable.' },
  ],
  linkTitle: 'Ready to integrate with your carrier’s API',
  linkBody: 'If your company has contracted container telemetry from the carrier, Reefer Witness can be integrated with that API to receive the readings without uploading the log by hand.',
  linkNow: 'The connection is set up for each client, with the access that the carrier gives you. No carrier is connected in this version: meanwhile, upload the log as CSV or Excel.',
  linkSee: 'See a trip with simulated messages',
  carriers: [
    { name: 'Maersk', body: 'Captain Peter, in its package with API integration.' },
    { name: 'Hapag-Lloyd', body: 'Hapag-Lloyd LIVE, in its API packages.' },
    { name: 'MSC', body: 'iReefer, in its package with a direct connection by API.' },
  ],
  linkNote: 'Services published by each carrier. Reefer Witness is not affiliated with them.',
  findTitle: 'Four alerts worth a look',
  findBody: 'Each one opens a sample container, with invented shipments and the published limits of each food.',
  finds: {
    temperature: { title: 'Temperature out of range', body: 'When it happened, for how long, and who had the cargo.' },
    delay: { title: 'Late delivery', body: 'Against the booked departure, the agreed arrival or the transit in the contract.' },
    sensors: { title: 'Sensors that disagree', body: 'Your recorder warms up and the container’s log does not. The carrier will use it.' },
    data: { title: 'Missing readings', body: 'Gaps that the other side can use to question the whole file.' },
  },
  open: (c) => `See it in ${c}`,
  trustTitle: 'Evidence that can be checked',
  trust: [
    { title: 'Fixed rules, no guesses', body: 'The analysis does not use a language model. The same files always give the same answer, and every finding points to its readings.' },
    { title: 'Sealed when you save', body: 'The database dates each file and computes its fingerprint. If one character changes, the fingerprint no longer matches.' },
    { title: 'Private by default', body: 'Only your account sees your saved cases. A link opens a single case, expires after 90 days and can be disabled earlier.' },
  ],
  foodTitle: 'For companies that export food',
  foodBody: (n) => `Fruit, vegetables, meat, fish and seafood, dairy and frozen food: ${n} products with their published temperature. The limits of your contract always come first.`,
  endTitle: 'Do you have a container to review?',
  endBody: 'Start with its temperature file. Create an account only when you want to save and seal the case.',
  create: 'Create an account',
  small: 'Reefer Witness organizes evidence and prepares drafts under Chilean law. It does not prove what caused the damage and is not legal advice.',
  loginTitle: 'Your containers and claims',
  loginBody: 'Sign in to open your sealed cases, search them by alert and share them.',
  signupBody: 'Create an account to save and seal your cases, search them by alert and share them.',
};

const es: HomeTexts = {
  nav: { samples: 'Ejemplos', analyze: 'Analizar', login: 'Ingresar', mine: 'Mis contenedores', menu: 'Principal' },
  title: 'Prepara tu reclamo sabiendo qué responderá la naviera',
  lead: 'Reefer Witness compara el sensor de tu carga con el registro del contenedor, muestra quién la tenía cuando falló el frío o se atrasó el barco, y redacta el aviso a la naviera.',
  start: 'Analizar un contenedor',
  see: 'Ver un análisis terminado',
  noAccount: 'Analizar no requiere cuenta. Tus archivos se quedan en tu navegador hasta que decidas guardarlos.',
  proofTitle: 'Un viaje, dos lecturas',
  proofHelp: 'Cambia de lado: primero lo que te conviene reunir, después lo que respondería la naviera.',
  openThis: 'Abrir este contenedor',
  clockTitle: 'El plazo corre desde la entrega',
  clockBody: 'Sin aviso escrito del daño a tiempo, la ley presume que la carga se entregó como dicen los documentos, salvo que pruebes lo contrario. Sin aviso del atraso, se pierde el derecho a indemnización. La app cuenta los días y redacta el borrador.',
  clock: [
    { when: 'Día hábil siguiente', what: 'Daño visible', law: 'Código de Comercio de Chile, artículo 1027' },
    { when: '15 días', what: 'Daño no visible', law: 'Código de Comercio de Chile, artículo 1027' },
    { when: '60 días', what: 'Perjuicios por el atraso', law: 'Código de Comercio de Chile, artículo 1029' },
  ],
  stepsTitle: 'De dos archivos a un reclamo',
  steps: [
    { title: 'Sube los registros', body: 'El sensor que viajó con la carga y, si lo tienes, el registro del contenedor. En CSV o Excel, junto con las fechas y los documentos del embarque.' },
    { title: 'Revisa los dos lados', body: 'Mira qué respalda tu reclamo, qué lo debilita y qué documentos faltan, antes de que la naviera te lo señale.' },
    { title: 'Avisa, calcula y comparte', body: 'Completa el aviso, compara tu pérdida con los límites legales y envía la evidencia sellada con un enlace que puedes desactivar.' },
  ],
  linkTitle: 'Preparada para integrarse con la API de tu naviera',
  linkBody: 'Si tu empresa tiene contratada la telemetría de los contenedores con la naviera, Reefer Witness se puede integrar a esa API para recibir las lecturas sin subir el registro a mano.',
  linkNow: 'La conexión se configura para cada cliente, con el acceso que le entrega su naviera. Esta versión no tiene ninguna naviera conectada: mientras tanto, sube el registro en CSV o Excel.',
  linkSee: 'Ver un viaje con mensajes simulados',
  carriers: [
    { name: 'Maersk', body: 'Captain Peter, en su paquete con integración por API.' },
    { name: 'Hapag-Lloyd', body: 'Hapag-Lloyd LIVE, en sus paquetes de API.' },
    { name: 'MSC', body: 'iReefer, en su paquete con conexión directa por API.' },
  ],
  linkNote: 'Servicios publicados por cada naviera. Reefer Witness no está afiliada a ellas.',
  findTitle: 'Cuatro alertas que conviene revisar',
  findBody: 'Cada una abre un contenedor de ejemplo, con embarques inventados y los límites publicados para cada alimento.',
  finds: {
    temperature: { title: 'Temperatura fuera de rango', body: 'Cuándo ocurrió, cuánto duró y quién tenía la carga.' },
    delay: { title: 'Entrega atrasada', body: 'Frente al zarpe reservado, la llegada acordada o el tránsito del contrato.' },
    sensors: { title: 'Sensores en desacuerdo', body: 'Tu sensor se calienta y el registro del contenedor no. La naviera lo va a usar.' },
    data: { title: 'Faltan lecturas', body: 'Vacíos que la otra parte puede usar para cuestionar todo el archivo.' },
  },
  open: (c) => `Verla en ${c}`,
  trustTitle: 'Evidencia que se puede comprobar',
  trust: [
    { title: 'Reglas fijas, sin adivinar', body: 'El análisis no usa un modelo de lenguaje. Los mismos archivos dan siempre la misma respuesta, y cada argumento apunta a sus lecturas.' },
    { title: 'Sellada al guardar', body: 'La base de datos pone la fecha y calcula la huella de cada archivo. Si cambia un solo carácter, la huella deja de coincidir.' },
    { title: 'Privada desde el inicio', body: 'Solo tu cuenta ve tus casos guardados. Un enlace abre un único caso, vence a los 90 días y puedes desactivarlo antes.' },
  ],
  foodTitle: 'Para empresas que exportan alimentos',
  foodBody: (n) => `Fruta, verduras, carnes, pescados y mariscos, lácteos y congelados: ${n} productos con su temperatura publicada. Los límites de tu contrato siempre mandan.`,
  endTitle: '¿Tienes un contenedor por revisar?',
  endBody: 'Empieza con su archivo de temperatura. Crea una cuenta solo cuando quieras guardar y sellar el caso.',
  create: 'Crear una cuenta',
  small: 'Reefer Witness ordena evidencia y prepara borradores según la ley chilena. No prueba qué causó el daño ni es asesoría legal.',
  loginTitle: 'Tus contenedores y reclamos',
  loginBody: 'Ingresa para abrir tus casos sellados, buscarlos por alerta y compartirlos.',
  signupBody: 'Crea una cuenta para guardar y sellar tus casos, buscarlos por alerta y compartirlos.',
};

export const homeTexts: Record<Lang, HomeTexts> = { en, es };
