/**
 * Chiama `step` a ogni fotogramma mentre si scorre, e dopo finché risponde `true`.
 * Da fermi non gira niente. Restituisce la funzione che lo spegne.
 */
export function followScroll(step: (seconds: number, idle: number) => boolean): () => void {
    let frame = 0;
    let last = 0;
    let idle = 0;
    let y = window.scrollY;

    function tick(now: number) {
        const seconds = Math.max(0, Math.min(0.05, (now - last) / 1000));
        last = now;
        idle = window.scrollY === y ? idle + seconds : 0;
        y = window.scrollY;
        frame = step(seconds, idle) ? requestAnimationFrame(tick) : 0;
    }

    function wake() {
        if (frame) return;
        last = performance.now();
        idle = 0;
        frame = requestAnimationFrame(tick);
    }

    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', wake);
    step(0, 0);

    return () => {
        window.removeEventListener('scroll', wake);
        window.removeEventListener('resize', wake);
        cancelAnimationFrame(frame);
    };
}
