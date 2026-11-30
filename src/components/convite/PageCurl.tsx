import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import type { InvitationPage } from "@/data/convite";
import { Page } from "./Page";
import { Dots } from "./Dots";
import { END, HEIGHT, REST, WIDTH, fold, shouldComplete, type Point } from "./geometry";

interface Turn {
  direction: 1 | -1;
  target: number;
  point: Point;
}
interface Gesture {
  start: Point;
  last: Point;
  corner: boolean;
  direction: 1 | -1;
  moved: boolean;
}

export function PageCurl({
  enabled,
  reducedMotion,
  pages,
  initials,
}: {
  enabled: boolean;
  reducedMotion: boolean;
  pages: InvitationPage[];
  initials: string;
}) {
  const [index, setIndex] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [busy, setBusy] = useState(false);
  const turnRef = useRef<Turn | null>(null);
  const frame = useRef(0);
  const gesture = useRef<Gesture | null>(null);
  const update = useCallback((value: Turn | null) => {
    turnRef.current = value;
    setTurn(value);
  }, []);

  const animate = useCallback(
    (value: Turn, destination: Point, duration: number, complete: boolean) => {
      cancelAnimationFrame(frame.current);
      setBusy(true);
      const origin = value.point;
      let started: number | null = null;
      function tick(now: number) {
        if (started === null) started = now;
        const t = reducedMotion ? 1 : Math.min((now - started) / duration, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
        update({
          ...value,
          point: {
            x: origin.x + (destination.x - origin.x) * eased,
            y: origin.y + (destination.y - origin.y) * eased,
          },
        });
        if (t < 1) frame.current = requestAnimationFrame(tick);
        else {
          if (complete) setIndex(value.target);
          update(null);
          setBusy(false);
        }
      }
      frame.current = requestAnimationFrame(tick);
    },
    [reducedMotion, update],
  );

  const go = useCallback(
    (target: number) => {
      if (
        !enabled ||
        busy ||
        gesture.current ||
        target === index ||
        target < 0 ||
        target >= pages.length
      )
        return;
      const direction = target > index ? 1 : -1;
      const value: Turn = { direction, target, point: direction === 1 ? REST : END };
      update(value);
      animate(value, direction === 1 ? END : REST, 750, true);
    },
    [enabled, busy, index, pages.length, update, animate],
  );

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        go(index + (event.key === "ArrowRight" ? 1 : -1));
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, index]);
  useEffect(() => {
    setIndex((current) => Math.min(current, Math.max(pages.length - 1, 0)));
  }, [pages.length]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function local(event: PointerEvent<HTMLDivElement>): Point {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(WIDTH, ((event.clientX - rect.left) * WIDTH) / rect.width)),
      y: Math.max(0, Math.min(HEIGHT, ((event.clientY - rect.top) * HEIGHT) / rect.height)),
    };
  }
  function down(event: PointerEvent<HTMLDivElement>) {
    if (
      !enabled ||
      busy ||
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target as HTMLElement).closest("button")
    )
      return;
    const p = local(event);
    const direction = p.x < WIDTH / 2 ? -1 : 1;
    const target = index + direction;
    const corner =
      p.y >= HEIGHT - 560 &&
      (direction === 1 ? p.x >= WIDTH - 380 : p.x <= 380) &&
      target >= 0 &&
      target < pages.length;
    gesture.current = { start: p, last: p, corner, direction, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    if (corner)
      update({
        direction,
        target,
        point:
          direction === 1
            ? { x: Math.min(p.x, WIDTH - 1), y: Math.min(p.y, HEIGHT - 1) }
            : { x: -WIDTH + 2 * p.x, y: p.y },
      });
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g) return;
    const p = local(event);
    g.last = p;
    g.moved ||= Math.hypot(p.x - g.start.x, p.y - g.start.y) > 15;
    if (g.corner)
      update({
        direction: g.direction,
        target: index + g.direction,
        point:
          g.direction === 1
            ? { x: Math.min(p.x, WIDTH - 1), y: Math.min(p.y, HEIGHT - 1) }
            : { x: -WIDTH + 2 * p.x, y: p.y },
      });
  }
  function release(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const g = gesture.current;
    if (!g) return;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    const value = turnRef.current;
    if (g.corner && value && g.moved) {
      const complete =
        !cancelled &&
        shouldComplete(g.start, g.last) &&
        (g.direction === 1 ? g.last.x < g.start.x : g.last.x > g.start.x);
      const destination = complete
        ? g.direction === 1
          ? END
          : REST
        : g.direction === 1
          ? REST
          : END;
      animate(value, destination, complete ? 450 : 350, complete);
    } else {
      update(null);
      if (cancelled) return;
      const delta = g.last.x - g.start.x;
      if (!g.moved) go(index + g.direction);
      else if (Math.abs(delta) > 100 && Math.abs(delta) > Math.abs(g.last.y - g.start.y))
        go(index + (delta < 0 ? 1 : -1));
    }
  }

  const backward = turn?.direction === -1;
  const topIndex = backward ? (turn?.target ?? index) : index;
  const underIndex = backward ? index : (turn?.target ?? Math.min(index + 1, pages.length - 1));
  const topPage = pages[topIndex];
  const underPage = pages[underIndex];
  if (!topPage || !underPage) return null;
  const curling = turn !== null || index < pages.length - 1;
  const geometry = fold(turn?.point ?? REST);
  const angle = (Math.atan2(geometry.n.y, geometry.n.x) * 180) / Math.PI + 90;
  const shadeStyle = {
    "--fold-angle": `${angle}deg`,
    "--fold-x": `${geometry.m.x}px`,
    "--fold-y": `${geometry.m.y}px`,
  } as CSSProperties;

  return (
    <div
      className="page-book"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={(e) => release(e, true)}
    >
      <div className={`curl-layers ${backward ? "curl-backward" : ""}`}>
        <div className="curl-under">
          <Page page={underPage} number={underIndex + 1} initials={initials} mirrored={backward} />
        </div>
        {curling && <div className="curl-shadow" style={shadeStyle} aria-hidden="true" />}
        <div className="curl-top" style={{ clipPath: curling ? geometry.top : undefined }}>
          <Page page={topPage} number={topIndex + 1} initials={initials} mirrored={backward} />
        </div>
        {curling && (
          <div className="curl-flap-wrapper" aria-hidden="true">
            <div
              className="curl-flap"
              style={{ clipPath: geometry.flap, transform: `matrix(${geometry.matrix.join(",")})` }}
            >
              <div className="flap-ghost">
                <Page
                  page={topPage}
                  number={topIndex + 1}
                  initials={initials}
                  mirrored={backward}
                />
              </div>
              <div className="flap-light" style={shadeStyle} />
            </div>
          </div>
        )}
      </div>
      {enabled && (
        <>
          <Dots current={index} count={pages.length} onSelect={go} disabled={busy} />
          <span className="page-counter" aria-live="polite">
            {String(index + 1).padStart(2, "0")} / {String(pages.length).padStart(2, "0")}
          </span>
        </>
      )}
    </div>
  );
}
