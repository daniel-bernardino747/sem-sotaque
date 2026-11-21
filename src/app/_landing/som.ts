// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The landing's "ding" (step 29, the prototype's `window.clioSom`): a bell
 * synthesised with Web Audio, never a file. It is off until a gesture turns it
 * on (the sound button, or "Receber de novo"), so the page never plays sound on
 * its own, and it never exists with reduced motion. One per page, shared by the
 * inbox, the chat and the replies. Browser only: call `som()` from an effect or
 * an event handler.
 */
export type Som = {
  disponivel: boolean;
  ding(): void;
  ligar(valor: boolean, pelaPessoa: boolean): void;
  ligado(): boolean;
  /** Whether the person has used the button: then "Receber de novo" leaves the sound as they set it. */
  mexeu(): boolean;
  assinar(f: (ligado: boolean) => void): () => void;
};

let unico: Som | null = null;

export function semMovimento(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function som(): Som {
  if (unico) return unico;
  const reduzido = semMovimento();
  const AC: typeof AudioContext | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  let ctx: AudioContext | null = null;
  let ligado = false;
  let mexeu = false;
  const assinantes = new Set<(ligado: boolean) => void>();

  function garantir(): AudioContext | null {
    if (reduzido || !AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  unico = {
    disponivel: !reduzido && !!AC,
    ding() {
      if (!ligado || !ctx) return;
      try {
        const t = ctx.currentTime + 0.01;
        const saida = ctx.createGain();
        saida.gain.setValueAtTime(0.0001, t);
        saida.gain.exponentialRampToValueAtTime(0.16, t + 0.012);
        saida.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        saida.connect(ctx.destination);
        for (const [freq, volume] of [
          [1318.5, 1],
          [2637, 0.22],
          [3951, 0.07],
        ]) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq, t);
          g.gain.value = volume;
          o.connect(g);
          g.connect(saida);
          o.start(t);
          o.stop(t + 0.95);
        }
      } catch {
        // No sound is fine.
      }
    },
    ligar(valor, pelaPessoa) {
      if (pelaPessoa) mexeu = true;
      ligado = valor && !!garantir();
      for (const f of assinantes) f(ligado);
    },
    ligado: () => ligado,
    mexeu: () => mexeu,
    assinar(f) {
      assinantes.add(f);
      return () => assinantes.delete(f);
    },
  };
  return unico;
}
