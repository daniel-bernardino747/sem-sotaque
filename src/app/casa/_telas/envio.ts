// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { unstable_isUnrecognizedActionError, unstable_rethrow } from 'next/navigation';
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from 'react';

/** Why no answer came: nothing got through, or the page is from before a deploy, which no retry fixes. */
export type FalhaDoEnvio = 'sem_resposta' | 'pagina_antiga';

type Enviar<Estado> = (anterior: Estado, form: FormData) => Promise<Estado>;

/** Sends the form. If no answer comes, the state says why; a redirect still goes through. */
export async function tentar<Estado extends { erro: string | null }>(
  enviar: Enviar<Estado>,
  anterior: Estado,
  form: FormData,
): Promise<Estado> {
  try {
    return await enviar(anterior, form);
  } catch (falha) {
    unstable_rethrow(falha);
    const erro: FalhaDoEnvio = unstable_isUnrecognizedActionError(falha) ? 'pagina_antiga' : 'sem_resposta';
    return { ...anterior, erro };
  }
}

/**
 * The state of an import form, and the props of its `<form>`. `mudar` is for
 * what the form finds out on its own, such as a file that is too big. Without
 * JavaScript, it is the plain action. With it, the send is here, for two
 * reasons: an action that fails replaces the page with the error screen, and
 * one that answers makes React reset the form. Either one loses what the
 * person filled in, the chosen file included.
 */
export function useEnvio<Estado extends { erro: string | null }>(enviar: Enviar<Estado>, inicial: Estado) {
  // React's type awaits the state, and a form's state is never a promise.
  const [semJavaScript, action] = useActionState(enviar as Enviar<unknown>, inicial);
  const [estado, setEstado] = useState(semJavaScript as Estado);
  const [enviando, comecar] = useTransition();

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const form = new FormData(e.currentTarget);
    // A transition in a prevented submit is what `useFormStatus` waits for.
    comecar(async () => {
      const novo = await tentar(enviar, estado, form);
      comecar(() => setEstado(novo));
    });
  }

  return { estado, enviando, mudar: setEstado, form: { action, onSubmit } };
}

/**
 * For a file input: each time `estado` says the file was refused, it is let
 * go. Left there, a refused PDF would go again in place of the pasted text.
 */
export function useArquivo(estado: unknown, recusado: boolean) {
  const arquivo = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (recusado && arquivo.current) arquivo.current.value = '';
  }, [estado, recusado]);
  return arquivo;
}
