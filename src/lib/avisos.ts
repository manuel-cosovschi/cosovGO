/**
 * Mensajes para Valen sobre cosas que tiene que hacer ella en el sistema.
 * Para mandarle uno nuevo, agregalo ARRIBA de la lista con un id nuevo.
 * Ella los marca como leídos (se guarda en su navegador).
 *
 * Además de estos, /admin/avisos detecta solo algunas tareas pendientes
 * (recetas con cantidades raras, pedidos con costo inflado, productos sin costo).
 */
import { SPREADSHEET_URL } from './sheets-url';

export interface AvisoManual {
  id: string;
  fecha: string; // YYYY-MM-DD
  titulo: string;
  texto: string;
  link?: { href: string; label: string };
}

export const AVISOS: AvisoManual[] = [
  {
    id: '2026-12-13-hoja-diciembre',
    fecha: '2026-12-13',
    titulo: 'La hoja de Diciembre se crea sola',
    texto:
      'La hoja de Diciembre no se había creado porque antes solo se creaba si alguien abría el panel en la última semana del mes anterior. Ya está arreglado: al abrir el Dashboard, si falta la hoja del mes, se crea sola (con el formato del mes anterior) y se cargan todos los pedidos del mes. En el cuadro de Google Sheets del Dashboard te dice si la creó. Si no la ves, tocá "Sincronizar pedidos faltantes": también la crea si falta.',
    link: { href: '/admin', label: 'Ir al Dashboard' },
  },
  {
    id: '2026-12-13-planilla',
    fecha: '2026-12-13',
    titulo: '¿Dónde está la planilla de Google Sheets?',
    texto:
      'La planilla que conectamos sigue conectada: cada pedido que se aprueba se carga solo ahí, en la hoja del mes (ej: "Diciembre"), y la hoja del mes siguiente se crea sola en los últimos días del mes. No hace falta volver a conectar nada. Para verla, tocá "Abrir planilla" (también está en el Dashboard, en el cuadro de Google Sheets). Si Google te dice que no tenés acceso, entrá con la cuenta de Google con la que la compartimos o pedile acceso a Manu. Los botones del Dashboard ("Sincronizar pedidos faltantes" y "Recalcular resumen") son solo por si ves que falta algún pedido.',
    link: { href: SPREADSHEET_URL, label: 'Abrir planilla' },
  },
  {
    id: '2026-12-13-pedidos-costo',
    fecha: '2026-12-13',
    titulo: 'Recalculá el costo de los pedidos cargados con la receta mal',
    texto:
      'Cada pedido guarda el costo que tenía el producto cuando se cargó. Los pedidos que se cargaron mientras la receta tenía cantidades mal (ej: 990 kg de queso) quedaron con el costo inflado, y eso también infla el "Costo de ventas" del inicio. Primero corregí las recetas; después abrí cada pedido, tocá editar productos y guardá sin cambiar nada: el costo se recalcula con la receta nueva. Más abajo en "Para hacer" te aparecen los pedidos que tienen el costo más alto que lo cobrado.',
    link: { href: '/admin/pedidos', label: 'Ir a Pedidos' },
  },
  {
    id: '2026-12-13-recetas-coma',
    fecha: '2026-12-13',
    titulo: 'Corregí las recetas: ya se pueden poner decimales con coma',
    texto:
      'Ya se arregló el campo de cantidad de la receta: ahora acepta 0,033 o 1,125. Antes el 0 de adelante se borraba y "1,125" se guardaba como 1125. Las recetas que cargaste antes pueden tener cantidades mal (ej: Manteca 1125 → 1,125 · Queso sardo 1260 → 1,26 · Queso tybo 990 → 0,99). Las cantidades van en la unidad del ingrediente: si el ingrediente está en kg, 33 gramos son 0,033. Más abajo en "Para hacer" te aparecen las recetas con cantidades sospechosas.',
    link: { href: '/admin/productos', label: 'Ir a Productos' },
  },
];

export const AVISOS_LEIDOS_KEY = 'cosov-avisos-leidos';

export function leerAvisosLeidos(): string[] {
  try {
    const raw = localStorage.getItem(AVISOS_LEIDOS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function guardarAvisosLeidos(ids: string[]) {
  try {
    localStorage.setItem(AVISOS_LEIDOS_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event('cosov-avisos'));
  } catch {
    /* sin storage: no pasa nada */
  }
}
