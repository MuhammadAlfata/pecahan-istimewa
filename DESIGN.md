---
name: Math Master
description: Color-coded flashcard classroom on cool chalk-white canvas with Iris Bolt accent.
colors:
  iris-bolt: "#4255ff"
  iris-deep: "#3244eb"
  ink-charcoal: "#282e3e"
  deep-indigo: "#2e3856"
  slate-veil: "#586380"
  fog-mist: "#939bb4"
  chalk-canvas: "#f6f7fb"
  paper-white: "#ffffff"
  lilac-wash: "#edefff"
  mist-border: "#d9dde8"
  pastel-cyan: "#c8f2f8"
  pastel-violet: "#dbdfff"
  pastel-peach: "#ffe2cc"
  pastel-magenta: "#ffd6ec"
typography:
  display:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Nunito Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  sm: "4px"
  md: "8px"
  feature: "24px"
  pill: "200px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.iris-bolt}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.pill}"
    padding: "10px 24px"
  button-primary-hover:
    backgroundColor: "{colors.iris-deep}"
---

## Overview

Math Master follows a Quizlet-inspired **color-coded classroom on cool chalk canvas (`#f6f7fb`)**: a calm, distraction-free workspace where four pastel flashcard feature cards (cyan, violet, peach, magenta) spotlight the four core math modes against `#ffffff` surfaces and a single `#4255ff` Iris Bolt interactive accent.

## Colors

- **Chalk Canvas (`#f6f7fb`) & Paper White (`#ffffff`)**: Primary two-level surface hierarchy.
- **Lilac Wash (`#edefff`)**: Tinted highlight zones and banners (cards inside use `#ffffff`).
- **Iris Bolt (`#4255ff`)**: Single saturated UI accent for filled pill primary CTAs, links, and active states.
- **Ink Charcoal (`#282e3e`) & Slate Veil (`#586380`)**: Primary and secondary text (verified >= 5.59:1 WCAG AA).
- **Feature Card Pastels (`#c8f2f8`, `#dbdfff`, `#ffe2cc`, `#ffd6ec`)**: Decorative category backgrounds exclusively for the four prominent practice-mode flashcard cards.

## Typography

- **Single-family geometric sans (`Nunito Sans` as Hurme Geometric Sans substitute)**: Weight `400` for body and navigation, `600` for buttons and emphasis, `700` reserved for feature card titles and flashcard math expressions (`tabular-nums`).

## Layout

- Centered `max-w-[1200px]` rail on `#f6f7fb`.
- Sticky `56px` `#ffffff` top navigation bar on desktop, paired with a thumb-friendly `64px` fixed bottom bar on mobile.
- Practice home spotlights the 4 pastel flashcard mode cards immediately at the top for 1-tap access.

## Elevation & Depth

- Single soft shadow `rgba(40, 46, 62, 0.1) 0px 4px 16px 0px` on nav bar and elevated study cards; `rgba(40, 46, 62, 0.1) 0px 2px 4px 0px` on pill buttons.

## Shapes

- `200px` pill on primary `#4255ff` buttons, `24px` on the 4 hero pastel feature cards (with `8px` white inner flashcard panels), `8px` on content cards, and `4px` on utility buttons and inputs.

## Components

- **Feature Category Flashcards**: 4 pastel cards with interactive mini flashcard inner panels and `#4255ff` pill CTAs.
- **Study Flashcard Stage**: 3D GSAP card flip with `40px` circular border-#d9dde8 navigation arrows.
- **Motion & Lenis**: `motion/react` `layoutId` active pills, GSAP `AnimatedNumber` counters, and `Lenis` smooth scrolling synced to `gsap.ticker`.

## Do's and Don'ts

- **Do** keep `#4255ff` as the sole saturated interface accent and `200px` pill on primary filled CTAs.
- **Don't** spread pastel feature colors onto buttons, nav bars, or inputs.
