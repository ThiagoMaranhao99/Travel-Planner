export const SUPPORT_EMAIL = 'suporte@seudominio.com'

export const FAQ_TOPICS = {
  inicio: 'Primeiros passos',
  roteiro: 'Roteiro automático',
  calendario: 'Calendário e agenda',
  dados: 'Dados e privacidade',
}

export const FAQ = [
  {
    topic: 'inicio',
    q: 'Como escolho um destino?',
    a: 'Digite o nome de qualquer cidade na busca da página inicial e escolha uma das sugestões. Você também pode começar por um dos destinos em destaque.',
  },
  {
    topic: 'inicio',
    q: 'Por que a primeira busca de uma cidade demora alguns segundos?',
    a: 'Na primeira vez, as atrações são consultadas ao vivo no Wikidata, o que leva de 2 a 12 segundos dependendo do tamanho da cidade. Depois disso, o resultado fica guardado no seu navegador por 7 dias e abre na hora.',
  },
  {
    topic: 'inicio',
    q: 'Posso usar no celular?',
    a: 'Sim. O site se adapta a telas pequenas e, no celular, o calendário abre automaticamente no modo lista, mais fácil de ler.',
  },
  {
    topic: 'inicio',
    q: 'Como ativo o modo escuro?',
    a: 'Use o botão com o ícone de lua ou sol no canto superior direito. Sem uma escolha sua, o site acompanha o tema do sistema.',
  },
  {
    topic: 'roteiro',
    q: 'Como o roteiro automático escolhe os horários?',
    a: 'Cada tipo de atração tem uma janela ideal: pontos turísticos e parques pela manhã, museus durante o dia, mirantes no pôr do sol calculado para cada data e espetáculos à noite. O roteiro também evita atividades ao ar livre em dias com previsão de chuva, agrupa atrações próximas no mesmo dia e reserva o horário de almoço.',
  },
  {
    topic: 'roteiro',
    q: 'Por que algumas atrações não couberam no roteiro?',
    a: 'Cada dia tem no máximo 9 horas de atividades, com 30 minutos de deslocamento entre elas. Se não houver espaço, selecione apenas suas atrações favoritas antes de gerar o roteiro ou aumente a duração da viagem.',
  },
  {
    topic: 'roteiro',
    q: 'Os horários de funcionamento são oficiais?',
    a: 'Não. As fontes de dados usadas não informam horários de funcionamento, então os horários sugeridos são estimativas. Sempre confirme funcionamento e ingressos nos canais oficiais de cada atração.',
  },
  {
    topic: 'roteiro',
    q: 'O que significa o aviso amarelo em uma atividade?',
    a: 'Indica que a atividade está fora do melhor horário, cai num dia pouco recomendado (como museus às segundas) ou é ao ar livre num dia com previsão de chuva.',
  },
  {
    topic: 'calendario',
    q: 'Posso adicionar compromissos próprios, como voos e hotel?',
    a: 'Sim. No calendário, clique em um horário vazio ou em "Novo evento". Esses compromissos são mantidos quando você gera o roteiro de novo, e as atrações são encaixadas ao redor deles.',
  },
  {
    topic: 'calendario',
    q: 'Como levo o roteiro para o Google Agenda ou Outlook?',
    a: 'No calendário, clique em "Exportar .ics" e importe o arquivo baixado. No Google Agenda: Configurações > Importar e exportar > Importar. No Outlook: Adicionar calendário > Carregar do arquivo.',
  },
  {
    topic: 'calendario',
    q: 'Por que a previsão do tempo não aparece?',
    a: 'A previsão está disponível apenas para os próximos 16 dias. Para viagens mais distantes, o calendário mostra só o horário do pôr do sol.',
  },
  {
    topic: 'dados',
    q: 'De onde vêm as informações?',
    a: 'As atrações, fotos e descrições vêm do Wikidata e da Wikipédia; a busca de cidades e a previsão do tempo, do Open-Meteo. São fontes abertas e gratuitas.',
  },
  {
    topic: 'dados',
    q: 'Onde meus roteiros ficam salvos?',
    a: 'Somente no seu navegador, neste dispositivo. Nada é enviado para um servidor. Por isso, os roteiros não aparecem em outros aparelhos e são apagados se você limpar os dados do navegador. Exporte o .ics para guardar uma cópia.',
  },
  {
    topic: 'dados',
    q: 'Encontrei uma atração errada ou faltando. O que faço?',
    a: 'Os dados vêm do Wikidata, que é colaborativo: correções feitas lá aparecem aqui após a atualização do cache. Você também pode nos avisar pelo formulário de contato abaixo.',
  },
]
