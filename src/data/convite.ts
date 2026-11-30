export interface InvitationPage {
  image: string;
  title: string;
  text: string;
}

// Substitua as fotos em public/imagens e edite os textos abaixo.
// sealColor aceita qualquer cor CSS; prefira oklch para manter o tema.
export const cover = {
  image: '/imagens/capa.jpg',
  initials: 'M & L',
  sealColor: 'oklch(0.48 0.048 145)',
  hint: 'Toque no selo para abrir',
};

export const pages: InvitationPage[] = [
  {
    image: '/imagens/pagina1.jpg',
    title: 'Marcela e Leonardo',
    text: 'Você está recebendo\num convite especial',
  },
  {
    image: '/imagens/pagina2.jpg',
    title: 'Uma história que\no tempo não apague',
    text: 'Entre tantos caminhos, encontramos o nosso.\nAgora, queremos celebrar com você\no começo de um novo capítulo.',
  },
  {
    image: '/imagens/pagina3.jpg',
    title: '08 de dezembro',
    text: 'Um dia para guardar no coração.\nCom amor, convidamos você\na celebrar a nossa união.',
  },
  {
    image: '/imagens/pagina4.jpg',
    title: 'Confirme sua\npresença',
    text: 'Sua presença faz parte da nossa história.\nFale com os noivos para confirmar.\nEsperamos você, com todo o nosso amor.',
  },
];

export const socialCover = 'https://id-preview--f21254db-20ba-4cfe-92f9-5f9a1cf1e78c.lovable.app/imagens/capa.jpg';