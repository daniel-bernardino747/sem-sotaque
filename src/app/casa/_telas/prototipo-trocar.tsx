// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

/* PROTÓTIPO — jogar fora. A barra de baixo que troca a variante (`?variante=`), com ← e →. */

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export function TrocarVariante({ variantes }: { variantes: readonly { chave: string; nome: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const atual = Math.max(
    0,
    variantes.findIndex((v) => v.chave === params.get('variante')),
  );

  const ir = (passo: number) => {
    const proxima = variantes[(atual + passo + variantes.length) % variantes.length];
    const novos = new URLSearchParams(params);
    novos.set('variante', proxima.chave);
    router.replace(`${pathname}?${novos}`, { scroll: false });
  };

  useEffect(() => {
    const ouvir = (e: KeyboardEvent) => {
      const alvo = e.target as HTMLElement;
      if (alvo.closest('input, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowLeft') ir(-1);
      if (e.key === 'ArrowRight') ir(1);
    };
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  });

  if (process.env.NODE_ENV === 'production') return null;
  const v = variantes[atual];
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 20,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        padding: 4,
        borderRadius: 999,
        background: '#111',
        color: '#fff',
        boxShadow: '0 6px 24px rgb(0 0 0 / 0.3)',
        font: '600 14px system-ui, sans-serif',
      }}
    >
      <button type="button" onClick={() => ir(-1)} style={botao} aria-label="Variante anterior">
        ←
      </button>
      <span style={{ padding: '0 10px', whiteSpace: 'nowrap' }}>
        {v.chave.toUpperCase()} — {v.nome}
      </span>
      <button type="button" onClick={() => ir(1)} style={botao} aria-label="Próxima variante">
        →
      </button>
    </div>
  );
}

const botao = {
  width: 36,
  height: 36,
  border: 0,
  borderRadius: 999,
  background: '#333',
  color: '#fff',
  cursor: 'pointer',
  font: 'inherit',
} as const;
