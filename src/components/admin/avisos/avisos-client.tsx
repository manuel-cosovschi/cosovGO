'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, Mail, MailOpen } from 'lucide-react';
import { AVISOS, guardarAvisosLeidos, leerAvisosLeidos } from '@/lib/avisos';
import type { TareaPendiente } from '@/actions/avisos';

function fechaCorta(iso: string) {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

function LinkBoton({ href, label }: { href: string; label: string }) {
  const externo = href.startsWith('http');
  const cls =
    'inline-flex items-center rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50';
  return externo ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>
      {label} <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
    </a>
  ) : (
    <Link href={href} className={cls}>
      {label}
    </Link>
  );
}

export function AvisosClient({ tareas }: { tareas: TareaPendiente[] }) {
  const [leidos, setLeidos] = useState<string[]>([]);
  const [listo, setListo] = useState(false);

  useEffect(() => {
    setLeidos(leerAvisosLeidos());
    setListo(true);
  }, []);

  const toggle = (id: string) => {
    const next = leidos.includes(id) ? leidos.filter((x) => x !== id) : [...leidos, id];
    setLeidos(next);
    guardarAvisosLeidos(next);
  };

  const marcarTodos = () => {
    const next = AVISOS.map((a) => a.id);
    setLeidos(next);
    guardarAvisosLeidos(next);
  };

  const noLeidos = AVISOS.filter((a) => !leidos.includes(a.id));

  return (
    <div className="space-y-8">
      {/* Para hacer: lo detecta el sistema solo */}
      <section className="space-y-3">
        <h2 className="font-semibold text-stone-900">
          Para hacer {tareas.length > 0 && <span className="text-stone-400">({tareas.length})</span>}
        </h2>
        <p className="text-xs text-stone-500">
          Esto lo revisa el sistema solo. Cuando lo corregís, desaparece de la lista.
        </p>
        {tareas.length === 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> No hay nada pendiente. ¡Todo en orden!
          </div>
        ) : (
          <div className="space-y-2">
            {tareas.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex gap-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-medium text-stone-900">{t.titulo}</p>
                    <p className="text-sm text-stone-600">{t.detalle}</p>
                  </div>
                </div>
                <div className="shrink-0 pl-7 sm:pl-0">
                  <LinkBoton href={t.href} label="Ir a corregir" />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Mensajes de Manu */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-stone-900">
            Mensajes {listo && noLeidos.length > 0 && <span className="text-stone-400">({noLeidos.length} sin leer)</span>}
          </h2>
          {listo && noLeidos.length > 0 && (
            <button onClick={marcarTodos} className="text-sm text-stone-500 hover:text-stone-900">
              Marcar todos como leídos
            </button>
          )}
        </div>
        <div className="space-y-3">
          {AVISOS.map((a) => {
            const leido = listo && leidos.includes(a.id);
            return (
              <article
                key={a.id}
                className={`rounded-lg border bg-white px-5 py-4 ${
                  leido ? 'border-stone-200 opacity-70' : 'border-stone-300 shadow-sm'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex gap-3">
                    {leido ? (
                      <MailOpen className="mt-0.5 h-4 w-4 shrink-0 text-stone-400" />
                    ) : (
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-stone-900" />
                    )}
                    <div>
                      <p className="text-xs text-stone-400">{fechaCorta(a.fecha)}</p>
                      <h3 className="font-medium text-stone-900">{a.titulo}</h3>
                    </div>
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line pl-7 text-sm text-stone-600">{a.texto}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 pl-7">
                  {a.link && <LinkBoton href={a.link.href} label={a.link.label} />}
                  <button
                    onClick={() => toggle(a.id)}
                    className="text-sm text-stone-500 hover:text-stone-900"
                  >
                    {leido ? 'Marcar como no leído' : 'Marcar como leído'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
