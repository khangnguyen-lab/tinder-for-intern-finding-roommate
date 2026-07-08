---
name: apple-motion
description: Apple-grade motion and interaction standards for this project. Use whenever adding or changing animations, transitions, gestures, drag physics, page/view changes, hover states, or loading states in the UI.
---

# Apple-Grade Motion

Motion explains, never decorates. Everything must feel physical: things have mass,
they respond instantly to touch, and they settle with a spring — nothing linear ever.

## Curves & durations (the only ones allowed)

```css
--ease-out:    cubic-bezier(0.25, 0.1, 0.25, 1);   /* standard UI ease */
--ease-spring: cubic-bezier(0.34, 1.30, 0.64, 1);  /* overshoot pop — modals, matches */
--ease-swift:  cubic-bezier(0.4, 0.0, 0.2, 1);     /* nav/theme cross-fades */
```

| Interaction | Duration | Curve |
|---|---|---|
| Hover / press feedback | 150ms | ease-out |
| Control state change | 200ms | ease-out |
| View/page transition | 350ms | ease-swift |
| Modal / match pop | 450ms | ease-spring |
| Scroll reveal | 700ms | ease-out |
| Theme switch | 350ms | ease-swift (background-color, color only) |

Nothing over 800ms, ever. If it takes longer, it's a progress state, not an animation.

## Choreography rules

1. **Respond in <100ms.** Press states are instant (scale 0.96–0.97), release springs back.
2. **Stagger reveals 60–80ms apart**, max 6 items. Landing sections fade-up 16px with IntersectionObserver, `once: true`, threshold 0.15.
3. **Views cross-fade + 8px rise.** Never slide whole pages horizontally except the swipe deck.
4. **One hero moment per screen.** Landing = the floating card mock; swipe = the card physics; match = the spring pop. Everything else stays quiet.
5. **Animate transform + opacity only.** Never width/height/top/left. `will-change` only during an active gesture; remove after.

## Swipe deck physics (canonical spec)

- Drag: card follows pointer 1:1; rotation = `x * 0.06deg` clamped ±14°; next card scales 0.94→1 and rises as |x| grows.
- Stamps: LIKE/NOPE opacity = `|x| / 90`, capped 1, rotated ∓12°.
- Release below threshold (|x| < 90px): spring back 350ms ease-spring.
- Release past threshold: fling along exit vector 300ms ease-out, then remove; next card settles with spring.
- Buttons trigger the same fling (never a different animation for button vs drag).
- Keyboard ← → mirror buttons exactly.

## Match moment

Backdrop blurs in (250ms), card scales 0.9→1 with ease-spring, the two avatars slide together and slightly overlap, a soft radial accent glow breathes once. No confetti, no particle spam — restraint IS the wow.

## Chat

- New bubble: rise 8px + fade, 250ms ease-out.
- Typing indicator: three 6px dots, staggered 150ms bounce, loop.
- Read receipt swap ("Delivered" → "Read"): cross-fade 200ms.

## Loading

Skeletons shimmer (surface-2 → separator sweep, 1.4s loop) for content areas; a 20px 2px-stroke spinner for buttons. Never block the whole screen with a spinner if a skeleton can stand in.

## Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; }
}
```

Reveals still happen (opacity may transition ~instantly); nothing depends on motion to be usable.
