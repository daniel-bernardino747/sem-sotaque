// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/** Up to this visible height, in px, the question and the field share one block. */
const ALTURA_APERTADA = 520;
/** Covered by at least this much, in px, it is a keyboard, not a browser bar. */
const TECLADO_MINIMO = 120;

/** What is visible of a screen with little room. */
export interface Espaco {
  altura: number;
  /** How much the keyboard covers of the foot of the page. */
  teclado: number;
  /** How far down the page the visible part starts. */
  topo: number;
}

/** Zoomed in with two fingers: what is visible is small by choice. */
export const ampliada = ({ scale }: Pick<VisualViewport, 'scale'>) => scale > 1.01;

/**
 * The visible part of the screen, when a keyboard or a short screen leaves
 * little of it; null with room to spare. Android shrinks the page itself
 * (`interactiveWidget`, layout.tsx), but iOS only covers it, so the keyboard's
 * height comes from the visual viewport.
 */
export function espacoApertado(
  visivel: Pick<VisualViewport, 'height' | 'offsetTop' | 'scale'>,
  alturaDaPagina: number,
): Espaco | null {
  if (ampliada(visivel)) return null;
  const coberto = alturaDaPagina - visivel.height;
  if (visivel.height > ALTURA_APERTADA && coberto < TECLADO_MINIMO) return null;
  return {
    altura: Math.round(visivel.height),
    teclado: Math.max(0, Math.round(coberto - visivel.offsetTop)),
    topo: Math.max(0, Math.round(visivel.offsetTop)),
  };
}
