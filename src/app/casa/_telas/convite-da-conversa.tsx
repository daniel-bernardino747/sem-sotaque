// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { linguaAtual } from '@/lingua/servidor';

import { conversarSobreAVaga } from '../acoes';
import { TEXTOS_DAS_VAGAS } from '../_textos/vagas';
import { BotaoEnviar } from './botao-enviar';

/**
 * How many questions a Vaga's conversation still has (step 16) and the way to
 * it, only while there is one: with none, the conversation leads straight
 * back. Only the button opens it (V6).
 */
export async function ConviteDaConversa({
  sessaoId,
  vagaId,
  emAberto,
  principal = false,
}: {
  sessaoId: string;
  vagaId: string;
  emAberto: number;
  /** It is the next step: before the first résumé. */
  principal?: boolean;
}) {
  const t = TEXTOS_DAS_VAGAS[await linguaAtual()].conferida;
  if (emAberto === 0) return <p className="c-suave">{t.emAberto(0)}</p>;
  return (
    <section className="c-cartao">
      <p>
        <strong>{t.emAberto(emAberto)}</strong>
      </p>
      <p className="c-suave c-pequeno">{t.conversarDica}</p>
      <form action={conversarSobreAVaga.bind(null, sessaoId, vagaId)} className="c-botoes c-empilha">
        <BotaoEnviar pendente={t.abrindo} className={principal ? 'c-botao c-primario' : 'c-botao'}>
          {t.conversar}
        </BotaoEnviar>
      </form>
    </section>
  );
}
