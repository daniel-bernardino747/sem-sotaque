// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

/**
 * The cleanup of the free round (step 30, docs/decisoes.md R11), run once a
 * day: warns by e-mail, then erases, who accepted the round's consent and
 * never subscribed. The dates and who is in it are in `src/db/rodada.ts`.
 */
import { urlDoApp, type Cobranca } from '@/assinatura/stripe';
import { apagarSessao, marcarAvisoDaRodada, primeiraDataDaLimpeza, rodadasParaApagar, rodadasParaAvisar } from '@/db';
import { registrarErro } from '@/erros';
import { modo } from '@/modo';

export interface Mensagem {
  para: string;
  assunto: string;
  texto: string;
}

export interface Limpeza {
  /** Sends one e-mail; throws unless the service took it. */
  enviar: (mensagem: Mensagem) => Promise<void>;
  cobranca: Pick<Cobranca, 'fecharCheckouts'>;
  agora?: Date;
  /** Only counts: sends and erases nothing. */
  simular?: boolean;
}

export interface Resultado {
  avisadas: number;
  apagadas: number;
  falhas: number;
}

/** The warning (the text Daniel approved on 2026-11-30): nothing of the person in it. */
function aviso(para: string, data: Date): Mensagem {
  const dia = data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
  return {
    para,
    assunto: `Seus dados da rodada grátis serão apagados em ${dia}`,
    texto: `Oi!

Você fez ou começou a rodada grátis do sem-sotaque e não assinou. Como combinado no aceite, a partir de ${dia} eu apago a sua conta e tudo o que está nela, inclusive a página do resultado, se houver.

Para guardar o que você contou, entre com a mesma conta e baixe o seu Corpus antes dessa data: ${urlDoApp()}/casa/exportar

Para continuar de onde parou, assine antes dessa data, e nada é apagado: ${urlDoApp()}/casa

Se você não quer guardar nada, não precisa fazer nada.

Daniel, do sem-sotaque
hello@teamdbsolutions.com
`,
  };
}

export async function limparRodadas({ enviar, cobranca, agora = new Date(), simular = false }: Limpeza): Promise<Resultado> {
  const resultado: Resultado = { avisadas: 0, apagadas: 0, falhas: 0 };
  // R13: one person, on their own machine, and no round.
  if (modo() === 'local') return resultado;

  /** One account: a failure is recorded and the others go on; the next run tries it again. */
  async function tentar(sessaoId: string, onde: string, fazer: () => Promise<void>) {
    try {
      await fazer();
    } catch (erro) {
      resultado.falhas += 1;
      await registrarErro({ origem: 'servidor', onde, erro, sessaoId });
    }
  }

  for (const { sessaoId, email, consentiuEm } of await rodadasParaAvisar(agora)) {
    await tentar(sessaoId, 'rodada_aviso', async () => {
      if (!email) throw new Error('no e-mail to warn');
      if (!simular) {
        await enviar(aviso(email, primeiraDataDaLimpeza(consentiuEm, agora)));
        // Only once the service took it: the 7 days count from here.
        await marcarAvisoDaRodada(sessaoId, agora);
      }
      resultado.avisadas += 1;
    });
  }

  for (const { sessaoId, contaId } of await rodadasParaApagar(agora)) {
    await tentar(sessaoId, 'rodada_limpeza', async () => {
      if (!simular) {
        // Paid, and the webhook is on its way: the next run sees the subscription.
        if (await cobranca.fecharCheckouts(contaId)) return;
        if (!(await apagarSessao(sessaoId, { limpeza: agora }))) return;
      }
      resultado.apagadas += 1;
    });
  }

  return resultado;
}
