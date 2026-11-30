// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

'use client';

import { useEffect } from 'react';

import { enviarRelato, relatoDoNavegador } from '@/erros/relato';

/**
 * The look of the app, by hand: whatever failed may be what brings the
 * tokens (tokens.css) or the fonts. If globals.css is still on the page,
 * each rule here wins over it.
 */
const ESTILO = `
html:has(.erro-geral) { background: #e8ebee; color-scheme: light; }
body.erro-geral {
  box-sizing: border-box;
  min-height: 100vh;
  margin: 0;
  padding: 48px 16px;
  background: #e8ebee;
  color: #13161b;
  font: 400 16px/1.5 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
}
.erro-geral main { display: block; max-width: 720px; min-height: 0; margin: 0 auto; padding: 0; }
.erro-geral h1 { margin: 0 0 16px; font: 800 28px/1.15 system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; letter-spacing: -0.02em; }
.erro-geral p { margin: 0 0 16px; }
.erro-geral a {
  display: inline-flex;
  align-items: center;
  min-height: 46px;
  box-sizing: border-box;
  padding: 10px 18px;
  border: 1px solid #0a6a5a;
  border-radius: 8px;
  background: #0a6a5a;
  color: #ffffff;
  font-weight: 600;
  text-decoration: none;
}
.erro-geral a:focus-visible { outline: 3px solid #0a6a5a; outline-offset: 2px; }
`;

/**
 * When the root layout itself broke (step 26): it replaces the whole
 * document, so it brings its own `<html>` and none of the layout's pieces.
 * It uses nothing that may have failed: no stylesheet, no font, and no
 * language, so it is always in Portuguese. It shows nothing of the error.
 */
export default function DeuErradoNoTodo({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    enviarRelato(relatoDoNavegador('limite', error, window.location.pathname));
  }, [error]);
  return (
    <html lang="pt-BR">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Clio</title>
        <style dangerouslySetInnerHTML={{ __html: ESTILO }} />
      </head>
      <body className="erro-geral">
        <main>
          <h1>Algo deu errado</h1>
          <p>O que você já tinha enviado está guardado. Recarregue a página daqui a pouco.</p>
          <p>
            <a href="/casa">Voltar para a minha página</a>
          </p>
        </main>
      </body>
    </html>
  );
}
