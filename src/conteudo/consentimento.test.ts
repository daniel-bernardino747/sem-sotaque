// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { describe, expect, it } from 'vitest';

import {
  aceitouAvaliador,
  comLingua,
  CONSENTIMENTO_RODADA_VERSAO,
  CONSENTIMENTO_VAGAS_VERSAO,
  CONSENTIMENTO_VERSAO,
  ERROS_VALEM_A_PARTIR,
  gravaErrosEAtritos,
  mostraAvisoDaPolitica,
  MUDOU_NO_V2,
  paragrafos,
  REACEITE_VERSAO,
  separarLingua,
  textoDaRodada,
  textoDoConsentimento,
  textoIncluiLeitura,
} from './consentimento';

describe('paragrafos', () => {
  it('splits on blank lines and marks the bold runs', () => {
    expect(paragrafos('Um **dois** três.\ncontinua\n\n**Só negrito**\n')).toEqual([
      [
        { texto: 'Um ', negrito: false },
        { texto: 'dois', negrito: true },
        { texto: ' três.\ncontinua', negrito: false },
      ],
      [{ texto: 'Só negrito', negrito: true }],
    ]);
  });
});

describe('textoDoConsentimento', () => {
  const lido = (versao?: string) =>
    textoDoConsentimento(versao)
      .flat()
      .map((s) => s.texto)
      .join('');

  it('keeps v2 as it was accepted: what step 03 required', () => {
    for (const trecho of ['currículo', 'respostas', 'tempo', 'lê tudo', 'Anthropic', 'divulgação', 'apagar', '24 h']) {
      expect(lido('v2')).toContain(trecho);
    }
  });

  it('the current version says nobody reads without the box, and where the data goes (step 22)', () => {
    expect(CONSENTIMENTO_VERSAO).toBe('v4');
    for (const trecho of ['currículo', 'respostas', 'tempo', 'ninguém', 'Pode ler', 'só números', 'Anthropic', 'divulgação', 'Apagar meus dados', 'hello@teamdbsolutions.com', 'cancela a assinatura']) {
      expect(lido()).toContain(trecho);
    }
    expect(lido()).not.toContain('lê tudo');
  });

  it('v2 and the current version name the TypeSafe, what goes to it and that it publishes no retention period', () => {
    for (const versao of ['v2', CONSENTIMENTO_VERSAO]) {
      for (const trecho of ['TypeSafe', 'sem o seu nome nem o nome das empresas', 'não publica por quanto tempo guarda']) {
        expect(lido(versao)).toContain(trecho);
      }
    }
    expect(MUDOU_NO_V2.pt).toContain('TypeSafe');
  });

  it('the Vagas consent says what is kept, where it goes, that the link is never opened and how to erase', () => {
    for (const trecho of ['texto da vaga', 'Anthropic', 'nunca é aberto', 'Apagar esta vaga', 'Apagar meus dados', 'limite', 'Pode ler']) {
      expect(lido(CONSENTIMENTO_VAGAS_VERSAO)).toContain(trecho);
    }
  });

  it('v4 is v3 with the errors in what is kept, by their kind and screen, never the text (step 26)', () => {
    const v3 = lido('v3');
    const v4 = lido('v4');
    for (const trecho of ['tipo do erro', 'tela', 'nunca', '90 dias']) expect(v4).toContain(trecho);
    expect(v3).not.toContain('tipo do erro');
    // Every other paragraph stays as v3 said it.
    const outros = (versao: string) =>
      textoDoConsentimento(versao)
        .map((p) => p.map((t) => t.texto).join(''))
        .filter((p) => !p.startsWith('O que fica guardado:'));
    expect(outros('v4')).toEqual(outros('v3'));
    expect(outros('v4')).toHaveLength(textoDoConsentimento('v3').length - 1);
  });

  it('keeps v1 as it was accepted', () => {
    expect(lido('v1')).not.toContain('TypeSafe');
  });
});

describe('aceitouAvaliador', () => {
  it('lets the evaluator run only from v2 on', () => {
    expect([null, 'v1', 'v2', 'v3'].map(aceitouAvaliador)).toEqual([false, false, true, true]);
  });
});

describe('mostraAvisoDaPolitica', () => {
  const antes = new Date(ERROS_VALEM_A_PARTIR.getTime() - 1);

  it('warns a session of an older text until the date, and nobody after it', () => {
    for (const versao of ['v1', 'v2', 'v3']) {
      expect(mostraAvisoDaPolitica(versao, antes)).toBe(true);
      expect(mostraAvisoDaPolitica(versao, ERROS_VALEM_A_PARTIR)).toBe(false);
    }
  });

  it('never warns a session that accepted v4, or one that has not accepted anything yet', () => {
    expect(mostraAvisoDaPolitica('v4', antes)).toBe(false);
    expect(mostraAvisoDaPolitica(null, antes)).toBe(false);
  });
});

describe('gravaErrosEAtritos', () => {
  const antes = new Date(ERROS_VALEM_A_PARTIR.getTime() - 1);
  const depois = ERROS_VALEM_A_PARTIR;

  it('records a v4 session from the consent, before the date', () => {
    expect(gravaErrosEAtritos('v4', antes)).toBe(true);
  });

  it('records a session of an older text only from the date the banner announced', () => {
    for (const versao of ['v1', 'v2', 'v3', null]) {
      expect(gravaErrosEAtritos(versao, antes)).toBe(false);
      expect(gravaErrosEAtritos(versao, depois)).toBe(true);
    }
  });
});

describe('the language of an accepted version (V24)', () => {
  it('is Portuguese without a suffix, and English with -en', () => {
    expect(separarLingua('v4')).toEqual({ texto: 'v4', lingua: 'pt' });
    expect(separarLingua('v4-en')).toEqual({ texto: 'v4', lingua: 'en' });
    expect(separarLingua('rodada-v1')).toEqual({ texto: 'rodada-v1', lingua: 'pt' });
    expect(separarLingua('rodada-v1-en')).toEqual({ texto: 'rodada-v1', lingua: 'en' });
    expect(separarLingua('vagas-v2-en')).toEqual({ texto: 'vagas-v2', lingua: 'en' });
  });

  it('is only ever the -en of a numbered text: anything else stays whole', () => {
    // `local` is no text anyone reads, so it has no translation.
    for (const versao of ['local', 'local-en', 'v4-en-en', 'v4-fr', 'v4-pt', 'v4-EN', 'v4-en ', ' v4-en', '-en', 'en', '']) {
      expect(separarLingua(versao)).toEqual({ texto: versao, lingua: 'pt' });
    }
  });

  it('is written so that it reads back: Portuguese as it always was', () => {
    expect(comLingua('v4', 'pt')).toBe('v4');
    expect(comLingua('v4', 'en')).toBe('v4-en');
    expect(comLingua('rodada-v1', 'en')).toBe('rodada-v1-en');
  });
});

describe('what each accepted version allows', () => {
  const antes = new Date(ERROS_VALEM_A_PARTIR.getTime() - 1);

  /** What each version allowed before V24. `erros` is before the date; from it on, every version records them. */
  const PERMITE = [
    { texto: 'v1', avaliador: false, erros: false, leitura: true, rodada: false },
    { texto: 'v2', avaliador: true, erros: false, leitura: true, rodada: false },
    { texto: 'v3', avaliador: true, erros: false, leitura: false, rodada: false },
    { texto: 'v4', avaliador: true, erros: true, leitura: false, rodada: false },
    { texto: 'rodada-v1', avaliador: true, erros: true, leitura: false, rodada: true },
    { texto: 'vagas-v1', avaliador: true, erros: true, leitura: false, rodada: false },
    { texto: 'vagas-v2', avaliador: true, erros: true, leitura: false, rodada: false },
  ];

  const permite = (versao: string) => ({
    avaliador: aceitouAvaliador(versao),
    erros: gravaErrosEAtritos(versao, antes),
    leitura: textoIncluiLeitura(versao),
    rodada: textoDaRodada(versao),
  });

  for (const { texto, ...esperado } of PERMITE) {
    for (const versao of [texto, `${texto}-en`]) {
      it(`${versao}`, () => {
        expect(permite(versao)).toEqual(esperado);
        expect(mostraAvisoDaPolitica(versao, antes)).toBe(!esperado.erros);
        expect(gravaErrosEAtritos(versao, ERROS_VALEM_A_PARTIR)).toBe(true);
        expect(mostraAvisoDaPolitica(versao, ERROS_VALEM_A_PARTIR)).toBe(false);
      });
    }
  }

  it('an unknown version allows nothing of its own: errors wait for the date, as with no consent', () => {
    for (const versao of ['', 'x', 'v0', 'v5', 'v5-en', 'v10', 'v4-fr', 'v4-en-en', 'V4', 'local-en', 'vagas-v3', 'constructor', '__proto__']) {
      expect(permite(versao)).toEqual({ avaliador: false, erros: false, leitura: false, rodada: false });
      expect(gravaErrosEAtritos(versao, ERROS_VALEM_A_PARTIR)).toBe(true);
    }
  });

  it('an unknown text of the round is still the round, and allows nothing else', () => {
    for (const versao of ['rodada-v2', 'rodada-v2-en', 'rodada-v1-fr']) {
      expect(permite(versao)).toEqual({ avaliador: false, erros: false, leitura: false, rodada: true });
    }
  });

  it('every text offered now is a known one', () => {
    for (const versao of [CONSENTIMENTO_VERSAO, REACEITE_VERSAO, CONSENTIMENTO_RODADA_VERSAO, CONSENTIMENTO_VAGAS_VERSAO]) {
      expect(PERMITE.map((p) => p.texto)).toContain(versao);
    }
  });

  it('local, which is no text', () => {
    expect(permite('local')).toEqual({ avaliador: true, erros: true, leitura: false, rodada: false });
    expect(mostraAvisoDaPolitica('local', antes)).toBe(false);
  });
});
