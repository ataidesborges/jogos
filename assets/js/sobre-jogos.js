// ============================================================
// "Sobre o jogo": o que o jogo faz, para que serve, os níveis e as
// habilidades da BNCC que ele trabalha. Aparece no fim da página de cada
// jogo (shared-utils.js carrega este arquivo e monta a seção).
// BNCC: EI = Educação Infantil (crianças de 4 a 5 anos e 11 meses),
// EF = Ensino Fundamental (EF01 = 1º ano, EF12 = 1º e 2º anos, EF35 = 3º ao 5º...).
// ============================================================
window.SOBRE_JOGOS = {
  'silabas': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'A criança monta palavras juntando sílabas e vê a figura aparecer quando acerta. Ajuda a perceber que a escrita representa os sons da fala.',
    niveis: '3 níveis: Fácil, Médio e Difícil (com um desafio de palavras mais longas). A estrela vem ao descobrir todas as palavras do nível.',
    bncc: [
      ['EF01LP05', 'Reconhecer o sistema de escrita alfabética como representação dos sons da fala.'],
      ['EF01LP08', 'Relacionar elementos sonoros (sílabas, fonemas, partes de palavras) com sua representação escrita.'],
      ['EF02LP04', 'Ler e escrever corretamente palavras com sílabas CV, V, CVC, CCV.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita, realizando registros de palavras.'],
    ],
  },
  'caca-palavras': {
    ano: '1º ao 3º ano',
    bom: 'Treina a leitura atenta e o reconhecimento da palavra inteira, letra por letra, procurando na grade.',
    niveis: '3 níveis: Fácil, Médio e Difícil (grades maiores e mais palavras).',
    bncc: [
      ['EF12LP01', 'Ler palavras novas com precisão na decodificação; no caso de palavras de uso frequente, ler globalmente.'],
      ['EF01LP04', 'Distinguir as letras do alfabeto de outros sinais gráficos.'],
      ['EF01LP08', 'Relacionar elementos sonoros com sua representação escrita.'],
    ],
  },
  'desembaralhar': {
    ano: '1º e 2º ano',
    bom: 'A criança olha a figura e organiza as letras na ordem certa. Trabalha a ordem das letras dentro da palavra e a escrita alfabética.',
    niveis: '3 níveis: Fácil, Médio e Difícil (palavras maiores).',
    bncc: [
      ['EF01LP02', 'Escrever palavras de forma alfabética, usando letras que representem fonemas.'],
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF02LP04', 'Ler e escrever corretamente palavras com sílabas CV, V, CVC, CCV.'],
    ],
  },
  'cipo-das-letras': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'Um jogo de movimento em que a criança precisa pegar as letras da palavra. Junta diversão, atenção e a relação entre letra e som.',
    niveis: '3 níveis: Fácil, Médio e Difícil (palavras maiores e mais rápido).',
    bncc: [
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP08', 'Relacionar elementos sonoros com sua representação escrita.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita.'],
    ],
  },
  'flappy-letras': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'O passarinho voa pegando as letras da palavra da figura. Treina o reconhecimento das letras e a coordenação, com 5 palavras para ganhar a estrela.',
    niveis: '3 níveis: Fácil (palavras curtas, de dia), Médio (palavras longas, no entardecer) e Difícil (mais rápido, de noite).',
    bncc: [
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP04', 'Distinguir as letras do alfabeto de outros sinais gráficos.'],
      ['EF01LP02', 'Escrever palavras de forma alfabética.'],
    ],
  },
  'macaco-market': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'A criança cuida do Mercadinho do Macaco: o macaquinho Chico colhe, abastece as prateleiras, atende os clientes no caixa e faz o mercado crescer, com a ajuda da Macaca, do Cachorro, do Gato, da Coelha e da Capivara. As letras que ela pega pelo caminho servem para formar palavras no Desafio das Palavras (a barraquinha ABC), com as dicas do Robô tutor, e cada palavra dá gemas e prêmios que ajudam o mercado. Treina o reconhecimento das letras, das vogais e consoantes, a formação de palavras, as sílabas e a leitura de palavras com figura.',
    niveis: '7 níveis no Desafio das Palavras, um de cada vez: vogais, consoantes, palavras curtas, palavras de 4 e 5 letras, palavras maiores, sílabas e vocabulário (ler o nome da figura). Também tem o Monte as Sílabas, à parte. Há dicas (ouvir a palavra, primeira letra, próxima letra, ver a figura grande), errar não tira nada e dá para trocar de palavra. O painel mostra as palavras formadas, as letras coletadas, as vogais e consoantes já vistas e as palavras aprendidas. O jogo salva sozinho neste aparelho.',
    bncc: [
      ['EF01LP04', 'Distinguir as letras do alfabeto de outros sinais gráficos.'],
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP02', 'Escrever palavras de forma alfabética.'],
      ['EF01LP08', 'Relacionar elementos sonoros (sílabas, fonemas, partes de palavras) com sua representação escrita.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita, realizando registros de palavras.'],
    ],
  },
  'moto-letras': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'A criança pilota uma moto pela praia, pula rampas e pega as letras da palavra da figura, em qualquer ordem. Treina o reconhecimento das letras, a formação de palavras e a coordenação.',
    niveis: 'Praia, em 7 fases com palavras curtas: cada fase ensina uma coisa nova (pulos, ponte que balança, gangorra, ilhas e elevador, freio, impulso e looping) e a 7ª junta tudo. Terminar uma fase libera a próxima. Cada palavra vale até 3 estrelas: chegar, pegar a maioria das letras e pegar todas sozinho. O tempo vira recorde. Se cair, a moto volta para a bandeirinha e as letras já pegas continuam.',
    bncc: [
      ['EF01LP04', 'Distinguir as letras do alfabeto de outros sinais gráficos.'],
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP02', 'Escrever palavras de forma alfabética.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita, realizando registros de palavras.'],
    ],
  },
  'memoria': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'Junta a figura com a palavra escrita. Exercita a memória e a leitura de palavras conhecidas.',
    niveis: '3 níveis: Fácil, Médio e Difícil (mais cartas).',
    bncc: [
      ['EF12LP01', 'Ler palavras com precisão na decodificação; palavras de uso frequente, ler globalmente.'],
      ['EI03ET05', 'Classificar objetos e figuras de acordo com suas semelhanças e diferenças.'],
    ],
  },
  'letra-que-falta': {
    ano: '1º e 2º ano',
    bom: 'A criança descobre qual letra completa a palavra. Ajuda a pensar no som que está faltando.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP08', 'Relacionar elementos sonoros com sua representação escrita.'],
      ['EF02LP04', 'Ler e escrever corretamente palavras com sílabas CV, V, CVC, CCV.'],
    ],
  },
  'vogais': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'A criança ouve a palavra e encontra as vogais. Mostra que toda sílaba tem vogal.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF02LP04', 'Ler e escrever palavras identificando que existem vogais em todas as sílabas.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita.'],
    ],
  },
  'ligue': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'Ligar a figura ao nome treina a leitura de palavras e a atenção.',
    niveis: '3 níveis: Fácil, Médio e Difícil (mais pares).',
    bncc: [
      ['EF12LP01', 'Ler palavras com precisão na decodificação.'],
      ['EF01LP08', 'Relacionar elementos sonoros com sua representação escrita.'],
    ],
  },
  'ditado': {
    ano: '1º e 2º ano',
    bom: 'A voz fala a palavra e a criança encontra a figura ou a palavra escrita. É um ditado sem lápis, ótimo para quem está começando a ler.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF01LP02', 'Escrever, espontaneamente ou por ditado, palavras de forma alfabética.'],
      ['EF12LP01', 'Ler palavras com precisão na decodificação.'],
      ['EF01LP05', 'Reconhecer o sistema de escrita alfabética como representação dos sons da fala.'],
    ],
  },
  'alfabeto': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'A criança ouve o nome da letra e encontra ela no meio das outras. Ajuda a conhecer o nome e a forma de cada letra.',
    niveis: '3 níveis: Fácil, Médio e Difícil (mais letras parecidas).',
    bncc: [
      ['EF01LP10', 'Nomear as letras do alfabeto e recitá-lo na ordem das letras.'],
      ['EF01LP04', 'Distinguir as letras do alfabeto de outros sinais gráficos.'],
      ['EI03EF09', 'Levantar hipóteses em relação à linguagem escrita.'],
    ],
  },
  'maiusculas': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'Liga a letra maiúscula à minúscula. Mostra que A e a são a mesma letra.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF01LP11', 'Conhecer, diferenciar e relacionar letras em formato imprensa e cursiva, maiúsculas e minúsculas.'],
      ['EF01LP10', 'Nomear as letras do alfabeto.'],
    ],
  },
  'rimas': {
    ano: 'Educação Infantil, 1º e 2º ano',
    bom: 'A criança ouve a palavra e encontra outra que rima. Desenvolve a consciência dos sons do fim das palavras, base para a alfabetização.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF12LP19', 'Reconhecer rimas, sonoridades e jogos de palavras.'],
      ['EF01LP13', 'Comparar palavras, identificando semelhanças e diferenças entre sons de sílabas iniciais, mediais e finais.'],
      ['EI03EF02', 'Inventar brincadeiras cantadas, poemas e canções, criando rimas, aliterações e ritmos.'],
    ],
  },
  'adivinhe': {
    ano: '1º e 2º ano',
    bom: 'Descobrir a palavra letra por letra, olhando a figura. Faz pensar em quais letras formam cada som.',
    niveis: '3 níveis: Fácil, Médio e Difícil (palavras maiores).',
    bncc: [
      ['EF01LP07', 'Identificar fonemas e sua representação por letras.'],
      ['EF01LP02', 'Escrever palavras de forma alfabética.'],
    ],
  },
  'sombras': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'Cada figura vira sombra e a criança liga a sombra ao nome. Treina observação de formas e a leitura do nome.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EI03ET05', 'Classificar objetos e figuras de acordo com suas semelhanças e diferenças.'],
      ['EF12LP01', 'Ler palavras com precisão na decodificação.'],
    ],
  },
  'r-ou-rr': {
    ano: '2º e 3º ano',
    bom: 'A criança escolhe entre R e RR para completar a palavra. Ajuda a fixar a regra do R forte entre vogais.',
    niveis: '3 níveis: Fácil (palavras curtas), Médio e Difícil (palavras longas). 10 palavras por partida.',
    bncc: [
      ['EF02LP03', 'Ler e escrever palavras com correspondências regulares contextuais (r e rr; s e ss...).'],
      ['EF03LP01', 'Ler e escrever palavras com correspondências regulares contextuais entre grafemas e fonemas – r/rr.'],
    ],
  },
  's-ou-ss': {
    ano: '2º e 3º ano',
    bom: 'A criança escolhe entre S e SS. Ajuda a fixar quando usar dois esses entre vogais.',
    niveis: '3 níveis: Fácil, Médio e Difícil. 10 palavras por partida.',
    bncc: [
      ['EF02LP03', 'Ler e escrever palavras com correspondências regulares contextuais (r e rr; s e ss...).'],
      ['EF03LP01', 'Ler e escrever palavras com correspondências regulares contextuais entre grafemas e fonemas – s/ss.'],
    ],
  },
  's-ou-z': {
    ano: '3º ao 5º ano',
    bom: 'A criança escolhe entre S e Z, que às vezes têm o mesmo som. Ajuda a memorizar a grafia das palavras.',
    niveis: '3 níveis: Fácil, Médio e Difícil. 10 palavras por partida.',
    bncc: [
      ['EF35LP13', 'Memorizar a grafia de palavras de uso frequente nas quais as relações fonema-grafema são irregulares.'],
      ['EF04LP01', 'Grafar palavras utilizando regras de correspondência fonema-grafema.'],
    ],
  },
  'g-ou-j': {
    ano: '3º ao 5º ano',
    bom: 'A criança escolhe entre G e J antes de E e I, onde os dois têm o mesmo som. Ajuda a memorizar a grafia.',
    niveis: '3 níveis: Fácil, Médio e Difícil. 10 palavras por partida.',
    bncc: [
      ['EF35LP13', 'Memorizar a grafia de palavras de uso frequente nas quais as relações fonema-grafema são irregulares.'],
      ['EF04LP01', 'Grafar palavras utilizando regras de correspondência fonema-grafema.'],
    ],
  },
  'ortografia': {
    ano: '3º ao 5º ano',
    bom: 'Um detetive de letras: S ou Z, X ou CH, SS ou Ç. Treina a ortografia das palavras mais usadas.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF35LP13', 'Memorizar a grafia de palavras de uso frequente nas quais as relações fonema-grafema são irregulares.'],
      ['EF04LP01', 'Grafar palavras utilizando regras de correspondência fonema-grafema regulares diretas e contextuais.'],
    ],
  },
  'separar': {
    ano: '1º e 2º ano',
    bom: 'A criança separa as sílabas da palavra ou conta quantas sílabas ela tem.',
    niveis: '3 modos: Separar, Classificar (quantas sílabas) e Difícil.',
    bncc: [
      ['EF01LP06', 'Segmentar oralmente palavras em sílabas.'],
      ['EF02LP02', 'Segmentar palavras em sílabas e remover e substituir sílabas para criar novas palavras.'],
    ],
  },
  'sinonimos': {
    ano: '2º ao 5º ano',
    bom: 'Encontrar a palavra de mesmo sentido ou de sentido contrário amplia o vocabulário.',
    niveis: '2 modos: Sinônimos e Antônimos.',
    bncc: [
      ['EF02LP10', 'Identificar sinônimos de palavras de texto lido e formar antônimos.'],
    ],
  },
  'contar': {
    ano: 'Educação Infantil e 1º ano',
    bom: 'Contar as figuras e tocar no número certo. Depois a voz conta junto, um por um.',
    niveis: '3 níveis: Fácil, Médio e Difícil (mais figuras).',
    bncc: [
      ['EI03ET07', 'Relacionar números às suas respectivas quantidades.'],
      ['EF01MA01', 'Utilizar números naturais como indicador de quantidade.'],
      ['EF01MA02', 'Contar de maneira exata ou aproximada, utilizando diferentes estratégias.'],
    ],
  },
  'contas': {
    ano: 'Educação Infantil ao 3º ano',
    bom: 'As contas aparecem com figuras para a criança contar. No Livre as contas são pequenas; escolhendo a tabuada de 1 a 10, a partida vai até 10 acertos e vale a estrela daquela tabuada e uma ficha da Tabuada Aventura.',
    niveis: '3 operações (Somar, Subtrair e Multiplicar) × Livre e tabuadas do 1 ao 10.',
    bncc: [
      ['EF01MA06', 'Construir fatos básicos da adição e utilizá-los em procedimentos de cálculo.'],
      ['EF01MA08', 'Resolver problemas de adição e de subtração com o suporte de imagens e/ou material manipulável.'],
      ['EF02MA07', 'Resolver problemas de multiplicação com a ideia de adição de parcelas iguais, com suporte de imagens.'],
      ['EF01MA04', 'Contar a quantidade de objetos de coleções até 100 unidades.'],
    ],
  },
  'relampago': {
    ano: '2º ao 5º ano',
    bom: 'Quantas contas a criança acerta em 1 minuto? Treina o cálculo mental rápido.',
    niveis: '4 modos: Adição, Subtração, Tabuada e Divisão.',
    bncc: [
      ['EF02MA05', 'Construir fatos básicos da adição e subtração e utilizá-los no cálculo mental ou escrito.'],
      ['EF03MA03', 'Construir e utilizar fatos básicos da adição e da multiplicação para o cálculo mental ou escrito.'],
      ['EF03MA08', 'Resolver problemas de divisão de um número natural por outro (até 10).'],
    ],
  },
  'tabuada-aventura': {
    ano: '2º ao 5º ano',
    bom: 'A cada 10 contas certas a criança ganha uma ficha e joga uma fase da aventura. Tem história, mapa e um chefão no final. Motiva a treinar a tabuada.',
    niveis: '4 operações × tabuadas do 1 ao 10. O mapa tem 5 mundos e 12 fases, com o chefão no fim.',
    bncc: [
      ['EF03MA03', 'Construir e utilizar fatos básicos da adição e da multiplicação para o cálculo mental ou escrito.'],
      ['EF03MA07', 'Resolver problemas de multiplicação (por 2, 3, 4, 5 e 10) com o significado de adição de parcelas iguais.'],
      ['EF03MA08', 'Resolver problemas de divisão de um número natural por outro (até 10).'],
      ['EF02MA05', 'Construir fatos básicos da adição e subtração e utilizá-los no cálculo mental.'],
    ],
  },
  'problemas': {
    ano: '1º ao 3º ano',
    bom: 'Problemas curtos do dia a dia: a criança lê, pensa na conta e escolhe a resposta.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF01MA08', 'Resolver e elaborar problemas de adição e de subtração com os significados de juntar, acrescentar, separar e retirar.'],
      ['EF02MA06', 'Resolver e elaborar problemas de adição e de subtração.'],
      ['EF02MA07', 'Resolver problemas de multiplicação com a ideia de adição de parcelas iguais.'],
    ],
  },
  'fracoes': {
    ano: '3º ao 5º ano',
    bom: 'Pedaços de pizza pintados mostram a fração. Ajuda a entender metade, terço e quarto olhando a figura.',
    niveis: '3 níveis: Fácil, Médio e Difícil.',
    bncc: [
      ['EF03MA09', 'Associar o quociente de uma divisão às ideias de metade, terça, quarta, quinta e décima partes.'],
      ['EF04MA09', 'Reconhecer as frações unitárias mais usuais (1/2, 1/3, 1/4, 1/5, 1/10).'],
      ['EF05MA03', 'Identificar e representar frações.'],
    ],
  },
};
