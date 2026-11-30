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
  /** The search box of the top bar, turned into "test a line of your résumé" (teste-de-linha.ts). */
  busca: {
    rotulo: string;
    placeholder: string;
    testar: string;
    limpar: string;
    exemplosTitulo: string;
    exemplos: string[];
    privado: string;
    perguntasTitulo: string;
    /** One per kind of finding; `{x}` is the stretch of the line it asks about. */
    perguntas: Record<'verbo' | 'porcento' | 'vago' | 'semNumero', string>;
    tudoCerto: string;
    chamada: string;
    verComo: string;
  };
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
    legenda: [string, string];
    limpar: string;
    gerar: string;
    gerando: string;
    nota: string;
    log: [string, string, string, string];
    pronto: string;
    esbocoAria: string;
    vazio: string;
    abasAria: string;
    abas: { cv: string; ats: string; emBreve: string; gap: string };
    cv: { persona: string; experiencia: string; versao: string; legendaTil: string; estimadoTitle: string };
    ats: {
      /** The app does not do it yet: said before the example. */
      aviso: string;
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
  emBreve: {
    titulo: string;
    itens: {
      b: string;
      d: string;
      /** What "Veja mais" opens: how the flow will work; `animacao` is the animation's text for screen readers. */
      modal: { texto: string; passos: string[]; animacao: string };
    }[];
    tag: string;
    vejaMais: string;
    fechar: string;
    deNovo: string;
    /** Under the steps, in every modal: none of this is in the app yet. */
    aviso: string;
    /** The pitch animation: the job, Rodrigo's stories, the three that match it, and the pitch they become. */
    pitch: {
      vaga: string;
      requisitos: [string, string, string];
      carreira: string;
      historias: string[];
      /** For each requirement, in order, the index of the story that answers it. */
      casam: [number, number, number];
      cartao: string;
      rotulos: [string, string, string];
      /** The pitch, a sentence per label; a "~N" in it is marked as estimated, with `origem`. */
      frases: [string, string, string];
      origem: string;
      tempo: string;
    };
    /** The practice animation: a question, the story that answers it in STAR, its opening line, the follow-up. */
    treino: {
      entrevistador: string;
      voce: string;
      cava: string;
      voltas: {
        pergunta: string;
        tipo: string;
        historia: string;
        star: [string, string, string, string];
        /** The number `star` states, word for word, if it states one. */
        afirmado?: string;
        abertura: string;
        seguinte: string;
      }[];
    };
  };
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
  busca: {
    rotulo: 'Teste uma linha do seu currículo',
    placeholder: 'Cole uma linha do seu currículo',
    testar: 'Testar',
    limpar: 'Limpar',
    exemplosTitulo: 'Ou teste um destes:',
    exemplos: [
      'Implementei melhorias na API de pagamentos',
      'Melhorei significativamente a performance do sistema em 40%',
      'Responsável pela migração para microsserviços',
    ],
    privado: 'Fica no seu navegador: nada do que você cola é enviado.',
    perguntasTitulo: 'O que a Clio perguntaria',
    perguntas: {
      verbo: '“{x}”, e o que ficou diferente depois? O recrutador quer o resultado, não a tarefa.',
      porcento: '{x} de quê? Era quanto antes, e passou para quanto?',
      vago: '“{x}” é quanto? Um número aqui diz mais que o adjetivo.',
      semNumero: 'Quanto mudou? Se você não sabe o número, vocês chegam nele juntos: era mais perto de 5 ou de 50?',
    },
    tudoCerto:
      'Essa linha já conta o que mudou, com número. A Clio ainda perguntaria de onde ele veio, para você saber responder na entrevista.',
    chamada: 'A Clio faz isso com o currículo inteiro, uma pergunta por vez.',
    verComo: 'Ver como funciona',
  },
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
    lado: 'Os três bullets são do Rodrigo, uma persona de teste: ele não existe. Os números são inventados, só para mostrar o formato.',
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
    titulo: 'Para cada vaga, você cola o anúncio e recebe duas coisas.',
    pasta: 'vagas',
    tag: 'exemplo: vaga e pessoa inventadas',
    anuncio: 'anúncio colado',
    requisitos: '12 requisitos',
    empresa: 'Lumen Ledger (empresa fictícia)',
    legendaAria: 'Legenda das marcações',
    legenda: ['sua história mostra', 'não coberto'],
    limpar: 'Limpar e rodar de novo',
    gerar: 'Gerar para esta vaga',
    gerando: 'Gerando…',
    nota: 'a carreira usada é a do Rodrigo, persona de teste',
    log: [
      'lendo o anúncio: 12 requisitos, 1 desejável',
      'cruzando com a carreira do Rodrigo: 4 histórias servem',
      'escrevendo o currículo em inglês, só com o que o Rodrigo contou',
      '3 pedidos da vaga sem nada na história: marcados, nenhuma linha inventada',
    ],
    pronto: 'pronto. a Clio já conhece a carreira do Rodrigo.',
    esbocoAria: 'Esboço de um currículo ainda em branco',
    vazio: 'Saem duas coisas: o currículo para esta vaga e o que ficou sem cobertura.',
    abasAria: 'Resultado para esta vaga',
    abas: { cv: 'Currículo', ats: 'Leitura do ATS', emBreve: 'em breve', gap: 'Não coberto' },
    cv: {
      persona: 'persona de teste, não existe',
      experiencia: 'experiência, ordenada para esta vaga',
      versao: 'versão 1 de 3 desta vaga',
      legendaTil: '= número estimado com você',
      estimadoTitle: 'estimado junto com a Clio',
    },
    ats: {
      aviso: 'A leitura do ATS ainda não existe no app. Este exemplo inventado mostra como ela deve ficar.',
      caption: 'O que o ATS encontraria no currículo para esta vaga (exemplo inventado)',
      colunas: ['termo da vaga', 'leitura', 'por quê'],
      linhas: [
        { termo: 'idempotency', leitura: 'encontra e pontua', tipo: 'ok', porque: 'Está no bullet de maior resultado, com o número junto.' },
        { termo: 'payment APIs', leitura: 'encontra e pontua', tipo: 'ok', porque: 'No resumo e na primeira linha da experiência.' },
        { termo: 'Node.js, TypeScript', leitura: 'encontra e pontua', tipo: 'ok', porque: 'Escritos como a vaga escreve, não "Node" nem "TS".' },
        { termo: 'PostgreSQL, AWS', leitura: 'encontra', tipo: 'ok', porque: 'Aparecem só no resumo: contam, mas pesam menos.' },
        { termo: 'on-call', leitura: 'passaria batido', tipo: 'warn', porque: 'Se o currículo dissesse só "plantão", e a vaga pede "on-call".' },
        { termo: 'Kafka, Kubernetes, Go', leitura: 'não encontra', tipo: 'miss', porque: 'Nada na história do Rodrigo mostra isso. Ver "Não coberto".' },
      ],
      callout: 'A ideia é mostrar quando você tem a experiência, mas o currículo usa uma palavra diferente da que está na vaga.',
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
      {
        b: 'O seu pitch',
        d: 'Com as suas próprias histórias.',
        modal: {
          texto:
            'Toda entrevista começa com “Tell me about yourself”, e você tem uns dois minutos. A Clio vai montar essa resposta com o que você já contou para ela: em inglês, com as suas histórias e os seus números, nenhum inventado.',
          passos: [
            'Você cola a vaga, como no “por vaga”.',
            'A Clio escolhe, na sua carreira, as duas ou três histórias que aquela vaga mais quer ouvir.',
            'Ela escreve o pitch em inglês: quem você é, o que você mudou e por que esta vaga.',
            'Você lê, troca o que não soa como você, e cada número continua com a origem dele.',
          ],
          animacao:
            'Animação: uma vaga da Brightloop pede APIs de pagamento, menos chamados de suporte e plantão. Das cinco histórias do Rodrigo, as três que respondem a isso acendem e viram um pitch de três frases em inglês, de uns dois minutos, com o “~30” marcado como estimado.',
        },
      },
      {
        b: 'Treino para a entrevista',
        d: 'Com as suas próprias histórias.',
        modal: {
          texto:
            'A entrevista vai cavar o que está no seu currículo. A Clio vai treinar você com as perguntas que aquela vaga deve fazer, e a resposta de cada uma sai de uma história sua, não de um modelo pronto.',
          passos: [
            'Para cada vaga, a Clio levanta as perguntas que o entrevistador deve fazer, comportamentais e técnicas.',
            'Liga cada pergunta a uma história sua, no formato STAR, com a frase de abertura em inglês.',
            'Você responde, e ela mostra o que o entrevistador vai perguntar em seguida.',
          ],
          animacao:
            'Animação: o entrevistador pergunta, em inglês, sobre uma vez em que você melhorou um sistema sob pressão. A história da fila de suporte responde em quatro partes (situação, tarefa, ação, resultado), com a frase de abertura em inglês, e o entrevistador já cava o “~30”: como você mediu isso?',
        },
      },
    ],
    tag: 'em breve',
    vejaMais: 'Veja mais',
    fechar: 'Fechar',
    deNovo: 'Ver de novo',
    aviso: 'Ainda não está no app. Hoje a Clio faz o interrogatório e o currículo por vaga.',
    pitch: {
      vaga: 'Brightloop · Backend Engineer',
      requisitos: ['Payments APIs', 'Reduce support load', 'On-call experience'],
      carreira: 'A carreira do Rodrigo',
      historias: ['API de cobranças', 'Painel de pedidos', 'Fila de suporte', 'Migração do frete', 'Plantão da API'],
      casam: [0, 2, 4],
      cartao: 'Pitch · EN',
      rotulos: ['quem você é', 'o que você mudou', 'por que esta vaga'],
      frases: [
        'I’m a backend engineer who builds payment APIs in Brazil.',
        'I fixed the charges API behind ~30 support calls a week, and ran its on-call rotation.',
        'Brightloop has the same problem, at a bigger scale.',
      ],
      origem: 'estimado',
      tempo: '~2 min',
    },
    treino: {
      entrevistador: 'Entrevistador',
      voce: 'Sua história',
      cava: 'ele vai cavar',
      voltas: [
        {
          pergunta: 'Tell me about a time you improved a system under pressure.',
          tipo: 'comportamental',
          historia: 'Fila de suporte',
          star: [
            '~30 chamados por semana de cobrança falha',
            'achar a causa na API de cobranças',
            'reescrevi a validação e o retry',
            'os chamados quase sumiram',
          ],
          abertura: 'At my last job, support was getting ~30 calls a week about failed charges…',
          seguinte: 'How did you measure that?',
        },
        {
          pergunta: 'How would you design retries for a payments API?',
          tipo: 'técnica',
          historia: 'API de cobranças',
          star: [
            'o retry cobrava duas vezes',
            'nenhuma cobrança em dobro',
            'chave de idempotência em cada cobrança',
            'zero cobrança duplicada desde então',
          ],
          afirmado: 'zero',
          abertura: 'On our charges API, I added idempotency keys so a retry never charged twice…',
          seguinte: 'What if the provider times out?',
        },
      ],
    },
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
  busca: {
    rotulo: 'Test a line from your résumé',
    placeholder: 'Paste a line from your résumé',
    testar: 'Test',
    limpar: 'Clear',
    exemplosTitulo: 'Or try one of these:',
    exemplos: [
      'Implemented improvements to the payments API',
      'Significantly improved system performance by 40%',
      'Responsible for the migration to microservices',
    ],
    privado: 'It stays in your browser: nothing you paste is sent anywhere.',
    perguntasTitulo: 'What Clio would ask',
    perguntas: {
      verbo: '“{x}”, and what was different afterwards? The recruiter wants the result, not the task.',
      porcento: '{x} of what? What was it before, and what did it become?',
      vago: 'How much is “{x}”? A number says more here than the adjective.',
      semNumero: 'How much did it change? If you don’t know the number, you and Clio get to it together: closer to 5 or to 50?',
    },
    tudoCerto:
      'This line already tells what changed, with a number. Clio would still ask where it came from, so you can answer in the interview.',
    chamada: 'Clio does this with your whole résumé, one question at a time.',
    verComo: 'See how it works',
  },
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
    lado: 'All three bullets belong to Rodrigo, a test persona: he doesn’t exist. The numbers are made up, just to show the format.',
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
    titulo: 'For each job, you paste the ad and get two things back.',
    pasta: 'jobs',
    tag: 'example: made-up job and person',
    anuncio: 'pasted job ad',
    requisitos: '12 requirements',
    empresa: 'Lumen Ledger (fictional company)',
    legendaAria: 'Highlight legend',
    legenda: ['your story shows it', 'not covered'],
    limpar: 'Clear and run again',
    gerar: 'Generate for this job',
    gerando: 'Generating…',
    nota: 'uses the career of Rodrigo, a test persona',
    log: [
      'reading the ad: 12 requirements, 1 nice-to-have',
      'matching against Rodrigo’s career: 4 stories fit',
      'writing the résumé in English, only with what Rodrigo told',
      '3 asks with nothing in the story: flagged, no line made up',
    ],
    pronto: 'ready. Clio already knows Rodrigo’s career.',
    esbocoAria: 'Sketch of a résumé that is still blank',
    vazio: 'Two things come out: the résumé for this job and what’s not covered.',
    abasAria: 'Result for this job',
    abas: { cv: 'Résumé', ats: 'ATS check', emBreve: 'coming soon', gap: 'Not covered' },
    cv: {
      persona: 'test persona, not a real person',
      experiencia: 'experience, ordered for this job',
      versao: 'version 1 of 3 for this job',
      legendaTil: '= number estimated with you',
      estimadoTitle: 'estimated together with Clio',
    },
    ats: {
      aviso: 'The ATS check isn’t in the app yet. This made-up example shows what it should look like.',
      caption: 'What an ATS would find in the résumé for this job (made-up example)',
      colunas: ['term in the ad', 'result', 'why'],
      linhas: [
        { termo: 'idempotency', leitura: 'found and scored', tipo: 'ok', porque: 'It’s in the bullet with the biggest result, number included.' },
        { termo: 'payment APIs', leitura: 'found and scored', tipo: 'ok', porque: 'In the summary and the first experience line.' },
        { termo: 'Node.js, TypeScript', leitura: 'found and scored', tipo: 'ok', porque: 'Written the way the ad writes them, not "Node" or "TS".' },
        { termo: 'PostgreSQL, AWS', leitura: 'found', tipo: 'ok', porque: 'Only in the summary: they count, but weigh less.' },
        {
          termo: 'on-call',
          leitura: 'would slip by',
          tipo: 'warn',
          porque: 'If the résumé only said "plantão", Portuguese for on-call, and the job asks for "on-call".',
        },
        { termo: 'Kafka, Kubernetes, Go', leitura: 'not found', tipo: 'miss', porque: 'Nothing in Rodrigo’s story shows this. See "Not covered".' },
      ],
      callout: 'The idea is to show when you have the experience, but your résumé uses a different word from the one in the ad.',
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
      {
        b: 'Your pitch',
        d: 'Built from your own stories.',
        modal: {
          texto:
            'Every interview opens with “Tell me about yourself”, and you get about two minutes. Clio will build that answer from what you’ve already told her: in English, with your stories and your numbers, none of them made up.',
          passos: [
            'You paste the job, as in “Per job”.',
            'Clio picks, from your career, the two or three stories that job most wants to hear.',
            'She writes the pitch in English: who you are, what you changed, and why this job.',
            'You read it, change what doesn’t sound like you, and every number keeps its source.',
          ],
          animacao:
            'Animation: a Brightloop job asks for payments APIs, less support load and on-call. Of Rodrigo’s five stories, the three that answer it light up and become a three-sentence pitch in English, about two minutes long, with the “~30” marked as estimated.',
        },
      },
      {
        b: 'Interview practice',
        d: 'Built from your own stories.',
        modal: {
          texto:
            'The interview will dig into what’s on your résumé. Clio will train you with the questions that job is likely to ask, and each answer comes from a story of yours, not from a template.',
          passos: [
            'For each job, Clio lists the questions the interviewer is likely to ask, behavioral and technical.',
            'She ties each question to one of your stories, in STAR form, with the opening line in English.',
            'You answer, and she shows what the interviewer will ask next.',
          ],
          animacao:
            'Animation: the interviewer asks about a time you improved a system under pressure. The support-queue story answers in four parts (situation, task, action, result), with its opening line in English, and the interviewer is already digging into the “~30”: how did you measure that?',
        },
      },
    ],
    tag: 'coming soon',
    vejaMais: 'See more',
    fechar: 'Close',
    deNovo: 'Play again',
    aviso: 'Not in the app yet. Today Clio asks the questions and writes the résumé for each job.',
    pitch: {
      vaga: 'Brightloop · Backend Engineer',
      requisitos: ['Payments APIs', 'Reduce support load', 'On-call experience'],
      carreira: 'Rodrigo’s career',
      historias: ['Charges API', 'Orders dashboard', 'Support queue', 'Shipping migration', 'API on-call'],
      casam: [0, 2, 4],
      cartao: 'Pitch · EN',
      rotulos: ['who you are', 'what you changed', 'why this job'],
      frases: [
        'I’m a backend engineer who builds payment APIs in Brazil.',
        'I fixed the charges API behind ~30 support calls a week, and ran its on-call rotation.',
        'Brightloop has the same problem, at a bigger scale.',
      ],
      origem: 'estimated',
      tempo: '~2 min',
    },
    treino: {
      entrevistador: 'Interviewer',
      voce: 'Your story',
      cava: 'he’ll dig in',
      voltas: [
        {
          pergunta: 'Tell me about a time you improved a system under pressure.',
          tipo: 'behavioral',
          historia: 'Support queue',
          star: [
            '~30 calls a week about failed charges',
            'find the cause in the charges API',
            'rewrote the validation and the retry',
            'the calls nearly stopped',
          ],
          abertura: 'At my last job, support was getting ~30 calls a week about failed charges…',
          seguinte: 'How did you measure that?',
        },
        {
          pergunta: 'How would you design retries for a payments API?',
          tipo: 'technical',
          historia: 'Charges API',
          star: [
            'a retry charged customers twice',
            'no double charges, ever',
            'an idempotency key on every charge',
            'zero duplicate charges since',
          ],
          afirmado: 'zero',
          abertura: 'On our charges API, I added idempotency keys so a retry never charged twice…',
          seguinte: 'What if the provider times out?',
        },
      ],
    },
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
