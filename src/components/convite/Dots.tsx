import { Button } from '@/components/ui/button';
export function Dots({ current, count, onSelect, disabled }: { current: number; count: number; onSelect: (index: number) => void; disabled: boolean }) {
  return <nav className="page-dots" aria-label="Páginas do convite">{Array.from({ length: count }, (_, index) => <Button key={index} variant="dot" size="invitation" aria-label={`Ir para página ${index + 1}`} aria-current={index === current ? 'page' : undefined} disabled={disabled} onClick={() => onSelect(index)}><span /></Button>)}</nav>;
}