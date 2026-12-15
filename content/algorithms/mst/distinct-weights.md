---
title: "Distinct weights and uniqueness"
course: algorithms
chapter: mst
order: 4
lectures: [a01]
stage: split
priority: should
status: draft
---

If all weights are distinct, the converse statements hold as well:

::: theorem {#thm:strong-cut-cycle title="Strong cut and cycle properties" source="algorithms/01 p5"}
Assume all edge weights are distinct, and let $M$ be a minimum spanning tree. Then

- **(strong cut property)** $e \in M \iff e$ is the lightest edge across some cut of $G$;
- **(strong cycle property)** $e \notin M \iff e$ is the heaviest edge on some cycle of $G$.
:::

The lecture states this without proof.

::: intuition {for=thm:strong-cut-cycle}
With distinct weights every edge carries a certificate of its status. An edge $e \in M$ is certified by the cut that $M - e$
defines, and an edge $e \notin M$ by the cycle it closes with $M$. Example (running example): $ac \in M$, and $M - ac$ splits
off $\set{a, b}$; across this cut go $ac$ ($8$), $bd$ ($9$) and $bc$ ($11$), and $ac$ is the lightest. The edge $ce \notin M$
closes the cycle $c\,f\,e$ with $M$, on which $ce$ ($7$) is heavier than $cf$ ($1$) and $fe$ ($5$). Checking such cycle
certificates for all non-tree edges at once is MST verification ([[cor:mst-verification]]).
:::

```graph id=a01-certificates widget=figure
caption: Certificates on the running example; the MST $M$ is drawn as tree edges. Left: $M - ac$ splits off $S = \set{a, b}$, and $ac$ ($8$) is the lightest of the crossing edges $ac$, $bd$, $bc$, so $ac \in M$. Right: $ce$ closes the cycle $c\,f\,e$ with $M$ and is its heaviest edge ($7 > 5 > 1$), so $ce \notin M$.
intent: New figure for thm:strong-cut-cycle, the two examples of the intuition: a cut certificate for an MST edge and a cycle certificate for a non-tree edge. Positions and weights of a01-example-graph.
layout: fixed
layout-sync: true
panel: $ac \in M$: a cut
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b [w=4 class=tree]; a -- c [w=8 class="tree cut highlight"]; b -- c [w=11 class=cut]; b -- d [w=9 class=cut]; c -- e [w=7]; c -- f [w=1 class=tree]
d -- e [w=2 class=tree]; d -- g [w=6 class=tree]; e -- f [w=5 class=tree]; e -- g [w=12]; f -- h [w=3 class=tree]; g -- h [w=10]
group S: a b [label="$S$"]
panel: $ce \notin M$: a cycle
a @(0, 0.5); b @(1, 1.6); c @(1, -0.6); d @(2.6, 1.6); e @(2.6, 0.3); f @(2.1, -1.1); g @(4.1, 1.3); h @(3.7, -1.1)
a -- b [w=4 class=tree]; a -- c [w=8 class=tree]; b -- c [w=11]; b -- d [w=9]; c -- e [w=7 class="cycle highlight"]; c -- f [w=1 class="tree cycle"]
d -- e [w=2 class=tree]; d -- g [w=6 class=tree]; e -- f [w=5 class="tree cycle"]; e -- g [w=12]; f -- h [w=3 class=tree]; g -- h [w=10]
```

::: pitfall
The directions "$\Rightarrow$" need distinct weights. In a triangle with all weights $1$, an MST edge is not the strictly lightest
edge across any cut, and a non-tree edge is not the strictly heaviest edge on any cycle.
:::

**We will always assume that all weights are distinct.** This is no real restriction: ties can be broken consistently, for example by
comparing pairs $(w(e), \text{index of } e)$ lexicographically. With this convention we can speak of **the** MST $M$.
