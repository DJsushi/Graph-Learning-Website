---
title: "The generalized greedy algorithm"
course: algorithms
chapter: mst
order: 5
lectures: [a01]
stage: split
priority: must
status: draft
---

All classical [[def:mst|MST]] algorithms are special cases of one edge-colouring process (due to Tarjan). Initially, all edges are uncoloured.

- **Blue rule:** given a [[def:cut|cut]] with no blue edges across it, select the minimum uncoloured [[def:cut|crossing edge]] and colour it **blue**. (Uses the
  cut property.)
- **Red rule:** given a cycle containing no red edges, select the maximum uncoloured edge on it and colour it **red**. (Uses the
  cycle property.)

Repeatedly apply the two rules, in any order, until all edges are coloured. (We may stop as soon as there are $n - 1$ blue edges.)

```graph id=a01-blue-red-rules widget=stepper
caption: The blue and red rules, applied in a mixed order. Blue edges are drawn as tree edges, red edges as rejected; the cut or cycle of each step is highlighted.
intent: New figure (the lecture, algorithms/01, has no picture of the rules). A made-up graph with distinct weights, MST {ac, bd, ab, de} of weight 12. Steps 4 and 5 show the side conditions: the cycle c d e may contain a blue edge but no red one, and the rule takes the maximum uncoloured edge; the cut ({b}, rest) is chosen because ({d}, rest) is already crossed by the blue de.
layout: fixed
a @(0, 0); b @(1.3, 1); c @(1.3, -1); d @(2.8, 1); e @(3, -0.8)
a -- b [w=3]; a -- c [w=1]; b -- c [w=4]; b -- d [w=2]; c -- d [w=5]; c -- e [w=7]; d -- e [w=6]
step: All edges are uncoloured.
step: Blue rule on the cut $(\set{e}, V \setminus \set{e})$: no blue edge crosses it, and the lightest crossing edge is $de$ ($6 < 7$). Colour it blue.
class highlight: e
class cut: c--e d--e
class tree: d--e
step: Red rule on the cycle $a\,b\,c$: no red edge on it, and its heaviest edge is $bc$ ($4$). Colour it red.
unclass highlight: e
unclass cut: c--e d--e
class cycle: a--b b--c a--c
class rejected: b--c
step: Blue rule on the cut $(\set{a}, V \setminus \set{a})$, crossed by $ab$ ($3$) and $ac$ ($1$): $ac$ becomes blue.
unclass cycle: a--b b--c a--c
class highlight: a
class cut: a--b a--c
class tree: a--c
step: Red rule on the cycle $c\,d\,e$. The blue edge $de$ does not matter; among the uncoloured edges $cd$ ($5$) and $ce$ ($7$) the maximum is $ce$. Colour it red.
unclass highlight: a
unclass cut: a--b a--c
class cycle: c--d d--e c--e
class rejected: c--e
step: Blue rule on the cut $(\set{b}, V \setminus \set{b})$: no blue edge crosses it, and among the uncoloured crossing edges $ab$ ($3$) and $bd$ ($2$) the minimum is $bd$.
unclass cycle: c--d d--e c--e
class highlight: b
class cut: a--b b--c b--d
class tree: b--d
step: Red rule on the cycle $a\,b\,d\,c$: its uncoloured edges are $ab$ ($3$) and $cd$ ($5$), so $cd$ becomes red.
unclass highlight: b
unclass cut: a--b b--c b--d
class cycle: a--b b--d c--d a--c
class rejected: c--d
step: Blue rule on the cut $(\set{a, c}, \set{b, d, e})$: its only uncoloured crossing edge is $ab$. Now there are $n - 1 = 4$ blue edges, the MST of weight $12$.
unclass cycle: a--b b--d c--d a--c
class highlight: a c
class cut: a--b b--c c--d c--e
class tree: a--b
step: Every edge is coloured: blue $ac$, $bd$, $ab$, $de$, red $bc$, $ce$, $cd$.
unclass highlight: a c
unclass cut: a--b b--c c--d c--e
```

::: pitfall
The side conditions are needed. In the triangle with $w(ab) = 1$, $w(ac) = 2$, $w(bc) = 3$, once $ab$ is blue, the cut
$(\set{b}, \set{a, c})$ is crossed by the blue edge $ab$; ignoring this and colouring its minimum uncoloured crossing edge $bc$
blue would be wrong, as the MST is $\set{ab, ac}$.
:::

The rules leave a lot of freedom, and the questions are **how to find** a cut or cycle to which a rule applies, and **how fast**. The
classical algorithms answer this in different ways.
