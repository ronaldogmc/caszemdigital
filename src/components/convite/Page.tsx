import type { InvitationPage } from '@/data/convite';

export function Page({ page, number, mirrored = false }: { page: InvitationPage; number: number; mirrored?: boolean }) {
  return <article className={`invitation-page ${mirrored ? 'page-mirrored' : ''}`} aria-label={`Página ${number}: ${page.title.replaceAll('\n', ' ')}`}>
    <div className="page-copy"><div className="page-eyebrow">{number === 1 ? 'COM AMOR, CONVIDAMOS VOCÊ' : 'MARCELA & LEONARDO'}</div><h2>{page.title}</h2><div className="page-divider" aria-hidden="true"><span />✧<span /></div><p>{page.text}</p></div>
    <img className="page-photo" src={page.image} alt={number === 3 ? 'Jardim preparado para uma cerimônia de casamento' : number === 4 ? 'Arranjo de rosas brancas e folhagens' : 'Marcela e Leonardo juntos em um jardim florido — foto de exemplo'} width={1080} height={1440} loading={number === 1 ? 'eager' : 'lazy'} draggable={false} />
    <div className="page-bottom-shade" />
    <span className="page-signature">M <span>&</span> L</span>
  </article>;
}