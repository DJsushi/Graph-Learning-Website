---
title: "The max-flow min-cut theorem"
course: algorithms
chapter: flows
order: 4
lectures: [a02]
stage: split
priority: must
status: draft
---

So **every flow value is at most every cut capacity** (weak duality). The theorem says that the bound is tight:

::: theorem {#thm:maxflow-mincut title="Max-flow min-cut theorem" aka="Ford–Fulkerson theorem" source="algorithms/02 p6"}
**(Ford, Fulkerson 1956)** In every flow network, the value of a maximum flow equals the capacity of a minimum $s$–$t$ cut.
:::

::: intuition
Weak duality says $\abs{f} \le \mathrm{cap}(S, T)$ for every flow and every cut. The theorem says that the smallest bottleneck is
always reached: the maximum flow fills the narrowest cut exactly. So a flow and a cut of the same value certify each other: both are optimal.
Example: in [[fig:a02-network]], the maximum flow has value $19$ ([[ex:ford-fulkerson-demo]]) and the cut $(\set{s, b}, \set{a, c, d, t})$ has capacity $19$.
With capacity $1$ on every arc, an integral flow is a d-flow ([[def:d-flow]]), which contains as many arc-disjoint $s$–$t$ paths as its value
([[claim:d-flow-paths]]), and a minimum cut corresponds to a minimum edge cut. So the theorem together with integrality gives the edge version of Menger's theorem ([[thm:menger-directed]] B;
[[exr:a02-menger-from-flow]]).
:::

```graph id=a02-max-flow-min-cut widget=figure
caption: The maximum flow of value $19$ found in the lecture demo (labels $f/c$) and the minimum cut $S = \set{s, b}$ of capacity $19$. Both arcs from $S$ to $T$ are saturated, and the arc $(a, b)$ from $T$ to $S$ carries no flow.
intent: New figure for thm:maxflow-mincut on a02-network (same positions): the flow f_4 of ex:ford-fulkerson-demo with the cut that certifies it. Saturated arcs are marked; the cut arcs additionally as cut.
type: directed
layout: fixed
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
s -> a [f=10 c=10 class="saturated cut"]; s -> b [f=9 c=10]; a -> b [f=0 c=2]; a -> c [f=2 c=4]; a -> d [f=8 c=8 class=saturated]
b -> d [f=9 c=9 class="saturated cut"]; d -> c [f=7 c=9]; c -> t [f=9 c=10]; d -> t [f=10 c=10 class=saturated]
group S: s b [label="$S$"]
```
The lecture states this without proof. (Historically, the problem was studied by Harris and Ross in 1955 for the U.S. Air Force, who
wanted to find the minimum cut of the Soviet railway network to Eastern Europe; the report was declassified in 1999.)
