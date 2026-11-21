// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import type { ReactNode } from 'react';

import type { Lingua } from './lingua';

/**
 * The landing's words, one object per language (step 29), from the approved
 * prototypes `14-clio-avatar.html` and `14-clio-avatar-en.html`. What reads the
 * same in both (the job ad, the résumé lines, the rejection previews: all in
 * English already, as an inbox abroad would show them) lives in the components,
 * once. Everything on the page is an example: invented companies, an invented
 * job, and Rodrigo, the test persona of `scripts/personas.ts`.
 */
export type Textos = {
  htmlLang: string;
  pular: string;
  marcaAria: string;
  resultados: string;
  linguaAria: string;
  entrar: string;
  assinar: string;
  hero: { titulo: string; musaAlt: string; lede: string; ctaVirada: string };
  pastas: {
    aria: string;
    nomes: Record<'entrada' | 'rascunhos' | 'virada' | 'como' | 'vaga' | 'resposta' | 'em-breve' | 'preco', string>;
    emBreve: string;
    dono: string;
  };
  caixa: {
    aria: string;
    titulo: string;
    naoLidas: string;
    exemplo: string;
    ligarSom: string;
    somLigado: string;
    deNovo: string;
    novaMensagem: string;
    /** When each row arrived, top to bottom (the ghost row is the third). */
    quando: string[];
    fantasma: { de: string; semResposta: string; previa: string };
    traducao: string;
    nenhum: string;
  };
  rascunhos: { titulo: string; rotulo: string; para: string; itens: string[]; lede: string };
  virada: { assunto: string; titulo: string; corpo: ReactNode };
  antesDepois: {
    titulo: string;
    exemplo: string;
    abasAria: string;
    abas: string[];
    antes: string;
    depois: string;
    emIngles?: string;
    estimado: string;
    afirmado: string;
    origemAria: string;
    lado: string;
    reescrever: string;
    /** Per example: the English gloss of the Portuguese "before" (only on /en), and where each number came from. */
    exemplos: { glosa?: string; origem: [{ n: string; t: string }, { n: string; t: string }] }[];
  };
  como: {
    titulo: string;
    passos: [{ h: string; p: string }, { h: string; p: string }, { h: string; p: string }];
    anexo: { nome: string; rotulo: string };
    conversa: {
      aria: string;
      cabeca: string;
      verDeNovo: string;
      exemplo: string;
      voce: string;
      linha: string;
      estimadoTitle: string;
      mensagens: [string, string, string, string];
    };
  };
  vaga: {
    titulo: string;
    pasta: string;
    tag: string;
    anuncio: string;
    requisitos: string;
    empresa: string;
    legendaAria: string;
    legenda: [string, string, string];
    limpar: string;
    gerar: string;
    gerando: string;
    nota: string;
    log: [string, string, string, string];
    pronto: string;
    esbocoAria: string;
    vazio: string;
    abasAria: string;
    abas: { cv: string; ats: string; atsN: string; gap: string };
    cv: { persona: string; experiencia: string; versao: string; legendaTil: string; estimadoTitle: string };
    ats: {
      caption: string;
      colunas: [string, string, string];
      linhas: { termo: string; leitura: string; tipo: 'ok' | 'warn' | 'miss'; porque: string }[];
      callout: string;
    };
    lacunas: { nota: string; naoCoberto: string; itens: { termo: string; p: string }[] };
    rodape: string;
  };
  numero: { aria: string; citacao: string; titulo: string; texto: string };
  resposta: {
    titulo: string;
    exemplo: string;
    deNovo: string;
    aria: string;
    /** "para Rodrigo · agora" and the chip, per e-mail, in the order of the stage. */
    emails: { quando: string; chip: string }[];
    honesto: string;
  };
  emBreve: { titulo: string; itens: { b: string; d: string }[]; tag: string };
  preco: {
    titulo: string;
    porTrimestre: string;
    per: string;
    jaTem: string;
    termos: string[];
    oss: string;
  };
  rodape: { aria: string; termos: string; privacidade: string; codigo: string; feito: string };
};

const PT: Textos = {
  htmlLang: 'pt-BR',
  pular: 'Pular para o conteúdo',
  marcaAria: 'Clio, início',
  resultados: 'resultados',
  linguaAria: 'Idioma',
  entrar: 'Entrar',
  assinar: 'Assinar',
  hero: {
    titulo: 'Todo e-mail diz não. Nenhum diz por quê.',
    musaAlt: 'Musa Clio, a agente de carreira, espiando a caixa de entrada',
    lede: 'Você se candidata a vaga internacional, em inglês, e a resposta é sempre a mesma, quando vem. A Clio é um agente de carreira para dev brasileiro que começa por onde o problema costuma estar: no currículo, não na sua experiência.',
    ctaVirada: 'Descobrir por que não avancei',
  },
  pastas: {
    aria: 'Seções da página',
    nomes: {
      entrada: 'Entrada',
      rascunhos: 'Rascunhos',
      virada: 'Da Clio',
      como: 'Conversa',
      vaga: 'Por vaga',
      resposta: 'Resposta',
      'em-breve': 'Agendados',
      preco: 'Preço',
    },
    emBreve: 'em breve',
    dono: 'Agente de carreira para dev brasileiro que se candidata a vaga lá fora, em inglês.',
  },
  caixa: {
    aria: 'Exemplo de caixa de entrada cheia de recusas, com empresas inventadas',
    titulo: 'Entrada',
    naoLidas: 'não lidas',
    exemplo: 'exemplo: empresas inventadas',
    ligarSom: 'Ligar som',
    somLigado: 'Som ligado',
    deNovo: 'Receber de novo',
    novaMensagem: 'Nova mensagem',
    quando: ['09:41', 'ontem', '23 dias', 'seg', '12 nov', '9 nov', '4 nov'],
    fantasma: {
      de: 'Você → Corvid Systems',
      semResposta: 'sem resposta',
      previa: 'Candidatura enviada. Nenhum e-mail, nenhuma recusa, nada.',
    },
    traducao: 'Tradução livre de todos eles: “seguimos com outros candidatos”.',
    nenhum: 'Nenhum diz o que faltou.',
  },
  rascunhos: {
    titulo: 'Os rascunhos que você nunca manda.',
    rotulo: 'Rascunho',
    para: 'Para: ninguém',
    itens: ['Será que o ATS me filtrou?', 'O recrutador nem respondeu.', 'Mais um “seguimos com outros candidatos”…'],
    lede: 'E você não faz ideia do porquê não avançou. Ninguém devolve o currículo com nota. Então você ajusta uma vírgula, troca a fonte e manda o mesmo arquivo para a próxima vaga.',
  },
  virada: {
    assunto: 'para você · assunto: quase nunca é falta de experiência',
    titulo: 'Seu passado é rico em detalhes, e você nem sabe.',
    corpo: (
      <>
        <p>
          Quase nunca é falta de experiência. O currículo diz o que você fez, com <span className="verbs">implementei</span>,{' '}
          <span className="verbs">participei</span>, <span className="verbs">melhorei</span>, e não diz o que mudou.
        </p>
        <p>O que mudou está na sua história. Só não chegou ao papel.</p>
      </>
    ),
  },
  antesDepois: {
    titulo: 'Antes e depois de um bullet',
    exemplo: 'exemplo',
    abasAria: 'Escolha o bullet de exemplo',
    abas: ['Cobranças', 'Frete', 'Painel de pedidos'],
    antes: 'Antes',
    depois: 'Depois',
    estimado: '~estimado',
    afirmado: 'afirmado',
    origemAria: 'De onde vem cada número',
    lado: 'Os três bullets são do Rodrigo, uma persona de teste: ele não existe. Os números são os que ele deu no teste.',
    reescrever: 'Reescrever de novo',
    exemplos: [
      {
        origem: [
          { n: '~30 por mês', t: 'estimado junto, a partir de uma âncora.' },
          { n: 'nenhum em 3 meses', t: 'afirmado pelo Rodrigo.' },
        ],
      },
      {
        origem: [
          { n: '~2 dias por mês', t: 'estimado junto, a partir de uma âncora.' },
          { n: 'um clique', t: 'afirmado pelo Rodrigo.' },
        ],
      },
      {
        origem: [
          { n: '~30 por semana', t: 'estimado: “uns 30”, a partir de “5 ou 50?”.' },
          { n: '1–2', t: 'afirmado: “depois, um ou dois”.' },
        ],
      },
    ],
  },
  como: {
    titulo: 'Você conta uma vez. A Clio lembra.',
    passos: [
      {
        h: 'Você manda o currículo que já tem.',
        p: 'Em PDF ou colado do LinkedIn. Do jeito que está, com os “implementei” e tudo.',
      },
      {
        h: 'Ela pergunta, em português, uma coisa por vez.',
        p: 'O que era a empresa. Quanto melhorou. Comparado com quê. Se você não sabe o número, vocês estimam juntos a partir de uma âncora, e ele sai marcado com “~”.',
      },
      {
        h: 'Ela passa a conhecer sua carreira inteira.',
        p: 'Cada projeto, cada número, de onde ele veio. Na próxima vaga você não começa do zero nem responde tudo de novo.',
      },
    ],
    anexo: { nome: 'curriculo-atual.pdf', rotulo: 'anexado' },
    conversa: {
      aria: 'Conversa de exemplo, inventada, entre a Clio e você',
      cabeca: 'conversa',
      verDeNovo: 'Ver de novo',
      exemplo: 'exemplo inventado',
      voce: 'você',
      linha: 'linha que entra no currículo',
      estimadoTitle: 'estimado junto com a Clio',
      mensagens: [
        'Você escreveu que o painel de pedidos reduziu os chamados do suporte. Reduziu de quanto para quanto?',
        'não sei o número',
        'Pensa numa semana normal antes do painel: eram mais perto de 5 chamados ou de 50?',
        'uns 30 por semana. Depois, um ou dois',
      ],
    },
  },
  vaga: {
    titulo: 'Para cada vaga, você cola o anúncio e recebe três coisas.',
    pasta: 'vagas',
    tag: 'exemplo: vaga e pessoa inventadas',
    anuncio: 'anúncio colado',
    requisitos: '12 requisitos',
    empresa: 'Lumen Ledger (empresa fictícia)',
    legendaAria: 'Legenda das marcações',
    legenda: ['sua história mostra', 'você tem, o ATS não acha', 'não coberto'],
    limpar: 'Limpar e rodar de novo',
    gerar: 'Gerar para esta vaga',
    gerando: 'Gerando…',
    nota: 'a carreira usada é a do Rodrigo, persona de teste',
    log: [
      'lendo o anúncio: 12 requisitos, 1 desejável',
      'cruzando com a carreira do Rodrigo: 4 histórias servem',
      'trocando "plantão" por "on-call", que é o que o filtro procura',
      '3 pedidos da vaga sem nada na história: marcados, nenhuma linha inventada',
    ],
    pronto: 'pronto. a Clio já conhece a carreira do Rodrigo.',
    esbocoAria: 'Esboço de um currículo ainda em branco',
    vazio: 'Saem três coisas: o currículo para esta vaga, a leitura do ATS e o que ficou sem cobertura.',
    abasAria: 'Resultado para esta vaga',
    abas: { cv: 'Currículo', ats: 'Leitura do ATS', atsN: '9 de 12', gap: 'Não coberto' },
    cv: {
      persona: 'persona de teste, não existe',
      experiencia: 'experiência, ordenada para esta vaga',
      versao: 'versão 1 de 3 desta vaga',
      legendaTil: '= número estimado com você',
      estimadoTitle: 'estimado junto com a Clio',
    },
    ats: {
      caption: 'O que o ATS encontra no currículo para esta vaga (exemplo)',
      colunas: ['termo da vaga', 'leitura', 'por quê'],
      linhas: [
        { termo: 'idempotency', leitura: 'encontra e pontua', tipo: 'ok', porque: 'Está no bullet de maior resultado, com o número junto.' },
        { termo: 'payment APIs', leitura: 'encontra e pontua', tipo: 'ok', porque: 'No resumo e na primeira linha da experiência.' },
        { termo: 'Node.js, TypeScript', leitura: 'encontra e pontua', tipo: 'ok', porque: 'Escritos como a vaga escreve, não "Node" nem "TS".' },
        { termo: 'PostgreSQL, AWS', leitura: 'encontra', tipo: 'ok', porque: 'Aparecem só no resumo: contam, mas pesam menos.' },
        { termo: 'on-call', leitura: 'passava batido', tipo: 'warn', porque: 'No currículo antigo estava "plantão". O ATS procura "on-call".' },
        { termo: 'Kafka, Kubernetes, Go', leitura: 'não encontra', tipo: 'miss', porque: 'Nada na história do Rodrigo mostra isso. Ver "Não coberto".' },
      ],
      callout: 'O "plantão" já entrou como "on-call" nesta versão. Você tinha a experiência; só estava escrita num idioma que o filtro não lê.',
    },
    lacunas: {
      nota: 'Isto a vaga pede e nada do que você contou mostra. A Clio não escreveu linha sobre nenhum deles.',
      naoCoberto: 'não coberto',
      itens: [
        { termo: 'Kafka', p: 'Requisito. Se você já usou fila ou stream em algum projeto, conta para a Clio e ela vê se serve.' },
        { termo: 'Kubernetes', p: 'Requisito. Hoje o currículo mostra AWS e nada de orquestração.' },
        { termo: 'Go', p: 'Desejável. Pesa menos, mas o recrutador vai notar a ausência.' },
      ],
    },
    rodape: 'Tudo acima é exemplo: a vaga, a empresa e o Rodrigo foram inventados para mostrar o formato.',
  },
  numero: {
    aria: 'O número ~30, com uma anotação: estimado por você',
    citacao: '“uns 30 por semana”',
    titulo: 'Nenhum número inventado.',
    texto:
      'Cada número no seu currículo é algo que você disse ou que vocês estimaram juntos, marcado com “~”. Quando o entrevistador perguntar “30 de onde?”, você sabe responder.',
  },
  resposta: {
    titulo: 'Depois, o e-mail que você quer abrir.',
    exemplo: 'exemplo: empresas inventadas',
    deNovo: 'Receber de novo',
    aria: 'Exemplos de e-mails de resposta positiva, de empresas inventadas',
    emails: [
      { quando: 'para Rodrigo · agora', chip: 'entrevista' },
      { quando: 'para Rodrigo · há 2 h', chip: 'entrevista' },
      { quando: 'para Rodrigo · ontem', chip: 'próxima fase' },
      { quando: 'para Rodrigo · seg', chip: 'convite' },
    ],
    honesto:
      'Exemplo. A Clio não garante que esses e-mails cheguem. O que ela faz é o currículo contar o que você mudou, para cada vaga, sem número inventado.',
  },
  emBreve: {
    titulo: 'Agendados, ainda não enviados.',
    itens: [
      { b: 'O seu pitch', d: 'Com as suas próprias histórias.' },
      { b: 'Treino para a entrevista', d: 'Com as suas próprias histórias.' },
    ],
    tag: 'em breve',
  },
  preco: {
    titulo: 'Quanto custa',
    porTrimestre: 'por trimestre',
    per: 'O tempo de uma busca de vaga. Preço de beta, travado enquanto a assinatura estiver ativa.',
    jaTem: 'Já tem conta?',
    termos: [
      '15 vagas por trimestre, cada uma com até 3 versões.',
      'Cancela quando quiser.',
      '7 dias para desistir, com o dinheiro de volta.',
      'Entra com GitHub ou Google, sem senha.',
    ],
    oss: 'Prefere rodar na sua máquina? O código é aberto (AGPL):',
  },
  rodape: {
    aria: 'Rodapé',
    termos: 'Termos de uso',
    privacidade: 'Política de privacidade',
    codigo: 'Código-fonte',
    feito: 'Feito por Daniel Bernardino.',
  },
};

const EN: Textos = {
  htmlLang: 'en',
  pular: 'Skip to content',
  marcaAria: 'Clio, home',
  resultados: 'results',
  linguaAria: 'Language',
  entrar: 'Sign in',
  assinar: 'Subscribe',
  hero: {
    titulo: 'Every email says no. None of them says why.',
    musaAlt: 'Clio, the muse who is your career agent, peeking over the inbox',
    lede: 'You apply to jobs abroad, in English, and the answer is always the same, when one comes at all. Clio is a career agent for Brazilian developers. She starts where the problem usually is: your résumé, not your experience.',
    ctaVirada: 'See why I didn’t get through',
  },
  pastas: {
    aria: 'Page sections',
    nomes: {
      entrada: 'Inbox',
      rascunhos: 'Drafts',
      virada: 'From Clio',
      como: 'Chat',
      vaga: 'Per job',
      resposta: 'Reply',
      'em-breve': 'Scheduled',
      preco: 'Pricing',
    },
    emBreve: 'soon',
    dono: 'A career agent for Brazilian developers applying to jobs abroad, in English.',
  },
  caixa: {
    aria: 'Example inbox full of rejections, from made-up companies',
    titulo: 'Inbox',
    naoLidas: 'unread',
    exemplo: 'example: made-up companies',
    ligarSom: 'Turn sound on',
    somLigado: 'Sound on',
    deNovo: 'Replay',
    novaMensagem: 'New message',
    quando: ['09:41', 'yesterday', '23 days', 'Mon', 'Nov 12', 'Nov 9', 'Nov 4'],
    fantasma: {
      de: 'You → Corvid Systems',
      semResposta: 'no reply',
      previa: 'Application sent. No email, no rejection, nothing.',
    },
    traducao: 'All of them say the same thing: we’re moving forward with other candidates.',
    nenhum: 'None of them says what was missing.',
  },
  rascunhos: {
    titulo: 'The drafts you never send.',
    rotulo: 'Draft',
    para: 'To: no one',
    itens: ['Did the ATS filter me out?', 'The recruiter didn’t even reply.', 'Another “moving forward with other candidates”…'],
    lede: 'And you have no idea why you didn’t move forward. Nobody sends your résumé back with a grade. So you fix a comma, change the font and send the same file to the next job.',
  },
  virada: {
    assunto: 'to you · subject: it’s almost never a lack of experience',
    titulo: 'Your past is full of details you don’t even know you have.',
    corpo: (
      <>
        <p>
          It’s almost never a lack of experience. Your résumé says what you did, with <span className="verbs">implemented</span>,{' '}
          <span className="verbs">took part in</span>, <span className="verbs">improved</span>, and never says what changed.
        </p>
        <p>What changed is in your story. It just never made it onto the page.</p>
      </>
    ),
  },
  antesDepois: {
    titulo: 'A résumé bullet, before and after',
    exemplo: 'example',
    abasAria: 'Pick an example bullet',
    abas: ['Charges', 'Freight', 'Orders panel'],
    antes: 'Before',
    depois: 'After',
    emIngles: 'in English',
    estimado: '~estimated',
    afirmado: 'stated',
    origemAria: 'Where each number comes from',
    lado: 'All three bullets belong to Rodrigo, a test persona: he doesn’t exist. The numbers are the ones he gave in the test.',
    reescrever: 'Rewrite it again',
    exemplos: [
      {
        glosa: 'Implemented idempotency in the charges API, eliminating duplicate charges.',
        origem: [
          { n: '~30 a month', t: 'estimated together, from an anchor.' },
          { n: 'none in 3 months', t: 'stated by Rodrigo.' },
        ],
      },
      {
        glosa: 'Automated the freight reports that finance used to put together in a spreadsheet.',
        origem: [
          { n: '~2 days a month', t: 'estimated together, from an anchor.' },
          { n: 'one click', t: 'stated by Rodrigo.' },
        ],
      },
      {
        glosa: 'The orders panel reduced support tickets.',
        origem: [
          { n: '~30 a week', t: 'estimated: “about 30”, from “5 or 50?”.' },
          { n: '1–2', t: 'stated: “after that, one or two”.' },
        ],
      },
    ],
  },
  como: {
    titulo: 'You tell it once. Clio remembers.',
    passos: [
      { h: 'You send the résumé you already have.', p: 'A PDF, or pasted from LinkedIn. As it is, “implemented” and all.' },
      {
        h: 'Clio asks you in Portuguese, one question at a time.',
        p: 'What the company did. How much it improved. Compared to what. If you don’t know the number, you estimate it together from an anchor, and it gets marked with “~”. You answer in Portuguese; the line comes out in English.',
      },
      {
        h: 'Clio gets to know your whole career.',
        p: 'Every project, every number, and where it came from. For the next job, you don’t start from zero or answer everything again.',
      },
    ],
    anexo: { nome: 'my-resume.pdf', rotulo: 'attached' },
    conversa: {
      aria: 'Made-up example chat between Clio and you, translated from Portuguese',
      cabeca: 'chat · translated from Portuguese',
      verDeNovo: 'Replay',
      exemplo: 'made-up example',
      voce: 'you',
      linha: 'résumé line, in English',
      estimadoTitle: 'estimated together with Clio',
      mensagens: [
        'You wrote that the orders panel reduced support tickets. From how many to how many?',
        'i don’t know the number',
        'Think of a normal week before the panel: was it closer to 5 tickets or 50?',
        'about 30 a week. after that, one or two',
      ],
    },
  },
  vaga: {
    titulo: 'For each job, you paste the ad and get three things back.',
    pasta: 'jobs',
    tag: 'example: made-up job and person',
    anuncio: 'pasted job ad',
    requisitos: '12 requirements',
    empresa: 'Lumen Ledger (fictional company)',
    legendaAria: 'Highlight legend',
    legenda: ['your story shows it', 'you have it, the ATS misses it', 'not covered'],
    limpar: 'Clear and run again',
    gerar: 'Generate for this job',
    gerando: 'Generating…',
    nota: 'uses the career of Rodrigo, a test persona',
    log: [
      'reading the ad: 12 requirements, 1 nice-to-have',
      'matching against Rodrigo’s career: 4 stories fit',
      'swapping "plantão" for "on-call", the term the filter looks for',
      '3 asks with nothing in the story: flagged, no line made up',
    ],
    pronto: 'ready. Clio already knows Rodrigo’s career.',
    esbocoAria: 'Sketch of a résumé that is still blank',
    vazio: 'Three things come out: the résumé for this job, how an ATS reads it, and what’s not covered.',
    abasAria: 'Result for this job',
    abas: { cv: 'Résumé', ats: 'ATS check', atsN: '9 of 12', gap: 'Not covered' },
    cv: {
      persona: 'test persona, not a real person',
      experiencia: 'experience, ordered for this job',
      versao: 'version 1 of 3 for this job',
      legendaTil: '= number estimated with you',
      estimadoTitle: 'estimated together with Clio',
    },
    ats: {
      caption: 'What an ATS finds in the résumé for this job (example)',
      colunas: ['term in the ad', 'result', 'why'],
      linhas: [
        { termo: 'idempotency', leitura: 'found and scored', tipo: 'ok', porque: 'It’s in the bullet with the biggest result, number included.' },
        { termo: 'payment APIs', leitura: 'found and scored', tipo: 'ok', porque: 'In the summary and the first experience line.' },
        { termo: 'Node.js, TypeScript', leitura: 'found and scored', tipo: 'ok', porque: 'Written the way the ad writes them, not "Node" or "TS".' },
        { termo: 'PostgreSQL, AWS', leitura: 'found', tipo: 'ok', porque: 'Only in the summary: they count, but weigh less.' },
        {
          termo: 'on-call',
          leitura: 'used to slip by',
          tipo: 'warn',
          porque: 'The old résumé said "plantão", Portuguese for on-call. The ATS looks for "on-call".',
        },
        { termo: 'Kafka, Kubernetes, Go', leitura: 'not found', tipo: 'miss', porque: 'Nothing in Rodrigo’s story shows this. See "Not covered".' },
      ],
      callout: 'In this version, "plantão" already went in as "on-call". You had the experience; it was just written in a language the filter doesn’t read.',
    },
    lacunas: {
      nota: 'The job asks for these, and nothing you’ve told Clio shows them. Clio didn’t write a single line about any of them.',
      naoCoberto: 'not covered',
      itens: [
        { termo: 'Kafka', p: 'Required. If you’ve used a queue or a stream in any project, tell Clio and she will check whether that counts.' },
        { termo: 'Kubernetes', p: 'Required. Right now the résumé shows AWS and no orchestration at all.' },
        { termo: 'Go', p: 'Nice to have. It weighs less, but the recruiter will notice it’s missing.' },
      ],
    },
    rodape: 'Everything above is an example: the job, the company and Rodrigo were made up to show the format.',
  },
  numero: {
    aria: 'The number ~30, with a note: estimated by you',
    citacao: '“about 30 a week”',
    titulo: 'No made-up numbers.',
    texto:
      'Every number on your résumé is something you said, or something you and Clio estimated together, marked with “~”. When the interviewer asks “where does the 30 come from?”, you know the answer.',
  },
  resposta: {
    titulo: 'Then comes the email you actually want to open.',
    exemplo: 'example: made-up companies',
    deNovo: 'Replay',
    aria: 'Examples of positive reply emails, from made-up companies',
    emails: [
      { quando: 'to Rodrigo · now', chip: 'interview' },
      { quando: 'to Rodrigo · 2h ago', chip: 'interview' },
      { quando: 'to Rodrigo · yesterday', chip: 'next round' },
      { quando: 'to Rodrigo · Mon', chip: 'invite' },
    ],
    honesto:
      'Example. Clio doesn’t guarantee these emails will come. What she does is make your résumé tell what you changed, for each job, with no made-up numbers.',
  },
  emBreve: {
    titulo: 'Scheduled, not sent yet.',
    itens: [
      { b: 'Your pitch', d: 'Built from your own stories.' },
      { b: 'Interview practice', d: 'Built from your own stories.' },
    ],
    tag: 'coming soon',
  },
  preco: {
    titulo: 'What it costs',
    porTrimestre: 'per quarter',
    per: 'About the length of one job search. Beta price, locked in for as long as your subscription stays active.',
    jaTem: 'Already have an account?',
    termos: [
      '15 jobs per quarter, each with up to 3 versions.',
      'Cancel anytime.',
      '7 days to change your mind, with a full refund.',
      'Sign in with GitHub or Google. No password.',
    ],
    oss: 'Rather run it on your own machine? The code is open source (AGPL):',
  },
  rodape: {
    aria: 'Footer',
    termos: 'Terms of use',
    privacidade: 'Privacy policy',
    codigo: 'Source code',
    feito: 'Made by Daniel Bernardino.',
  },
};

export const TEXTOS: Record<Lingua, Textos> = { pt: PT, en: EN };
