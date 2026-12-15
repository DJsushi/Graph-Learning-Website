---
title: "When is a flow maximum?"
course: algorithms
chapter: flows
order: 7
lectures: [a02]
stage: split
priority: should
status: draft
---

::: theorem {#thm:maxflow-characterisation title="Characterisation of maximum flows"}
For a flow $f$ the following are equivalent:

1. $f$ is a maximum flow;
2. $G_f$ contains no augmenting path;
3. there is an $s$–$t$ cut $(S, T)$ with $\abs{f} = \mathrm{cap}(S, T)$.
:::

::: intuition
This is the stopping rule of every augmenting-path algorithm: as long as some augmenting path exists we can improve, and once none exists the
search itself produces a certificate of optimality, the cut between the vertices we can still reach from $s$ in $G_f$ and the rest. Example: at
the end of [[ex:ford-fulkerson-demo]], only $s$ and $b$ are reachable, and the cut $(\set{s, b}, \set{a, c, d, t})$ has capacity $19 = \abs{f}$.
Non-example: for the flow of value $8$ in [[fig:a02-residual-example]], $t$ is reachable via $s \to b \to d \to t$, so the flow is not maximum.
:::

```graph id=a02-residual-maximum widget=figure
caption: The residual network of the maximum flow of value $19$ from the lecture demo (labels are residual capacities). From $s$ only $b$ is reachable, so there is no augmenting path, and $S = \set{s, b}$ is a cut of capacity $19$.
intent: New figure for thm:maxflow-characterisation, the example of the intuition: G_f for f_4 of ex:ford-fulkerson-demo, drawn like the residual panel of a02-residual-example (same positions, reverse edges as back). Group S = vertices reachable from s.
type: directed
layout: fixed
edge-label: "{c}"
s [class=source] @(0, 0); a @(1.5, 1); b @(1.5, 0); c @(3, 1); d @(3, 0); t [class=sink] @(4.5, 0)
a -> s [c=10 class=back]; s -> b [c=1]; b -> s [c=9 class=back bend=0.3]; a -> b [c=2]; a -> c [c=2]; c -> a [c=2 class=back bend=0.3]; d -> a [c=8 class=back]
d -> b [c=9 class=back]; d -> c [c=2]; c -> d [c=7 class=back bend=0.3]; c -> t [c=1]; t -> c [c=9 class=back bend=0.3]; t -> d [c=10 class=back]
group S: s b [label="$S$"]
```

The lecture states this without proof.

**After a maximum flow is found, a minimum cut is the set of vertices reachable from $s$ in the residual graph.**
