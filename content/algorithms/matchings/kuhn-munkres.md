---
title: The Kuhn–Munkres theorem
course: algorithms
chapter: matchings
order: 11
lectures: [a04]
goal: Check a feasible labelling, draw its equality subgraph, and prove that a perfect matching in it has maximum weight.
needs: [algorithms/matchings/assignment-problem, algorithms/matchings/matchings]
priority: must
stage: taught
status: reviewed
---

This is the lecture's weighted graph. Bigger weights are better now. The three thick edges weigh
3, 2 and 3, together 8. How can we convince a friend that no
[[def:matching|matching]] weighs more, without trying them all?

```graph id=a04-km-weights widget=figure
caption: The lecture's weighted complete bipartite graph. The thick perfect matching weighs 8.
intent: From the lecture (algorithms/04 p43), same graph and weights. The vertex names (A on top, B below) and the thick matching are new.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
class matched: a1--b3 a2--b2 a3--b1
```

## Idea

Write a number on each vertex, so that every edge weighs at most the sum of the numbers at its
two ends. A perfect matching touches every vertex exactly once. So it weighs at most the sum of
all the numbers.

In the next figure the numbers are 2, 1, 2 on top and 1, 1, 1 below. Their sum is 8. So no
perfect matching weighs more than 8, and ours weighs exactly 8. The numbers are the proof we can
show to the friend.

## Feasible labellings

As on [[algorithms/matchings/assignment-problem|the previous page]], the graph is
[[def:complete-bipartite|complete bipartite]]. Its sides are $A$ (top) and $B$ (bottom), and
$c(a, b)$ is the weight of the edge between $a$ and $b$. No weight is negative.

::: definition {#def:feasible-labelling title="Feasible labelling" defines="vertex labelling, labelling, feasible labelling" source="algorithms/04 p43"}
- **vertex labelling** – a function $l : V \to \R$
- **feasible labelling**: $\forall a \in A.\ \forall b \in B.\ l(a) + l(b) \ge c(a, b)$
:::

::: intuition
A labelling writes a number on every vertex. It is feasible when no edge weighs more than the
two numbers at its ends together.
:::

```graph id=a04-km-feasible widget=figure
caption: Two labellings of the lecture's graph. The circles show the labels. The two dashed edges weigh more than the labels at their ends allow.
intent: The first panel is the lecture's drawing "A feasible labelling l" (algorithms/04 p43). The second panel is a new non-example, with one label lowered from 1 to 0.
panel: Feasible
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=1]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=1]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
panel: Not feasible
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=1]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=0]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
class rejected: a1--b3 a2--b3
class current: b3
mark low: b3
mark bad: a1--b3 a2--b3
```

In the second panel only [[fig:a04-km-feasible#low|one label]] changed, from 1 to 0. Now
[[fig:a04-km-feasible#bad|two edges]] break the condition. One weighs 3, but its labels add up
to 2. The other weighs 2, but its labels add up to 1.

## The equality subgraph

Some edges meet the condition with equality. We collect them.

::: definition {#def:equality-subgraph title="Equality subgraph" defines="equality subgraph, equality graph" source="algorithms/04 p43"}
**equality subgraph** (w.r.t. $l$) – $G_l = (V, E_l)$ s.t.
$$E_l = \set{(a, b) \mid l(a) + l(b) = c(a, b)}$$
:::

::: intuition
Keep every vertex. Keep an edge only if its weight equals the sum of the two labels at its ends.
:::

```graph id=a04-km-equality widget=stepper
caption: From the feasible labelling to its equality subgraph. Six of the nine edges stay.
intent: The lecture's two drawings (algorithms/04 p43), "A feasible labelling l" and "Equality Graph G_l", as one stepper.
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=1]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=1]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
mark strict: a1--b2 a3--b2 a3--b3
mark equal: a1--b1 a1--b3 a2--b1 a2--b2 a2--b3 a3--b1
step: The feasible labelling $l$.
step: Three edges (dashed) weigh less than their two labels together.
class rejected: a1--b2 a3--b2 a3--b3
step: Without them we have the equality subgraph $G_l$.
remove a1--b2 a3--b2 a3--b3
```

Go to step 2. [[fig:a04-km-equality#strict|Three edges]] weigh 1, 0 and 1, but the labels at
the ends of each add up to 3. They leave. [[fig:a04-km-equality#equal|The other six]] stay.

## The theorem

<!-- REVIEW: the slide (04 p44) says only "If M is a perfect matching on G_l, then M is a maximal-weight matching on G". The first sentence is added: without a feasible l the theorem is false (a labelling with equality on the edges of M exists for every perfect matching M), and the assumption "complete bipartite graph", c >= 0 is made on p42. -->

::: theorem {#thm:kuhn-munkres title="Kuhn–Munkres theorem" source="algorithms/04 p44"}
Let $G = (A \cup B, E)$ be a complete bipartite graph with weights $c : E \to \R^+$ ($0$ allowed)
and let $l$ be a feasible labelling.

If $M$ is a perfect matching on $G_l$, then $M$ is a maximal-weight matching on $G$.
:::

::: intuition
Find a feasible labelling whose equality subgraph has a perfect matching. Then you are done:
that matching is the heaviest one in the whole graph.
:::

"Maximal-weight" means the same as [[def:max-weight-matching|maximum-weight]]: no matching of
$G$ weighs more.

## Why it is true

We prove **an upper bound and then reach it**. The sum of all labels bounds every perfect
matching, and $M$ has exactly this weight. At the end we treat matchings that are not perfect.

**Every perfect matching weighs at most the sum of the labels.**

:::: walkthrough {for=thm:kuhn-munkres}
```graph id=a04-km-bound widget=stepper
caption: The sum of all labels is at least the weight of any perfect matching.
intent: New figure on the lecture's graph and labelling (algorithms/04 p43) for the first half of the proof on p44. M' is disjoint from the optimal matching.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
mark Mp: a1--b1 a2--b3 a3--b2
mark second: a1--b1 a2--b2 a3--b3
mark loose: a3--b2
step: Any perfect matching $M'$ in $G$ (thick).
class muted: a1--b2 a1--b3 a2--b1 a2--b2 a3--b1 a3--b3
class matched: a1--b1 a2--b3 a3--b2
step: The labels replace the names. Each thick edge weighs at most its two labels.
set a1 [label=2]
set a2 [label=1]
set a3 [label=2]
set b1 [label=1]
set b2 [label=1]
set b3 [label=1]
step: Each vertex is an end of exactly one thick edge. Three pairs, three fills.
class color1: a1 b1
class color2: a2 b3
class color3: a3 b2
step: Another perfect matching, the same bound.
unclass color2: a2 b3
unclass color3: a3 b2
unclass matched: a2--b3 a3--b2
unclass muted: a2--b2 a3--b3
class muted: a2--b3 a3--b2
class matched: a2--b2 a3--b3
class color2: a2 b2
class color3: a3 b3
```

::: step
Let [[fig:a04-km-bound#Mp|$M'$]] be any perfect matching in $G$. We know nothing else about it.
It need not lie in the equality subgraph. Here it weighs 3 + 2 + 0, which is 5.
:::

::: step
Now look at the labels. The labelling is feasible, so each edge of $M'$ satisfies
$c(a, b) \le l(a) + l(b)$. This is where we use feasibility. Here: 3 against 3, 2 against 2, and
for [[fig:a04-km-bound#loose|the last edge]] 0 against 3.
:::

::: step
Add this up over the edges of $M'$. Since $M'$ is perfect, every vertex is an end of exactly one
of its edges. So the right side contains every label exactly once. It is the sum of all labels,
$\sum_{v \in V} l(v)$. Here: 3 + 3 + 2 is 8.
:::

::: step
So $c(M') \le \sum_{v \in V} l(v)$. The right side does not depend on $M'$. It is an upper bound
for every perfect matching in $G$. Here [[fig:a04-km-bound#second|another one]] weighs
3 + 2 + 1, which is 6, and the bound is again 8.
:::
::::

**The matching $M$ reaches this bound.**

:::: walkthrough {for=thm:kuhn-munkres}
```graph id=a04-km-reach widget=stepper
caption: A perfect matching in the equality subgraph weighs exactly the sum of all labels.
intent: New figure on the lecture's graph and labelling (algorithms/04 p43) for the second half of the proof on p44.
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=1]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=1]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
mark M: a1--b3 a2--b2 a3--b1
mark gl: a1--b1 a1--b3 a2--b1 a2--b2 a2--b3 a3--b1
mark Mp: a1--b1 a2--b3 a3--b2
step: $M$ (thick) is a perfect matching in $G_l$. The faded edges are not in $G_l$.
class muted: a1--b2 a3--b2 a3--b3
class matched: a1--b3 a2--b2 a3--b1
step: Each edge of $M$ weighs exactly its two labels.
class muted: a1--b1 a2--b1 a2--b3
class color1: a1 b3
class color2: a2 b2
class color3: a3 b1
step: The pairs contain all six vertices, each once. The weight is the sum of all labels.
unclass color1: a1 b3
unclass color2: a2 b2
unclass color3: a3 b1
class highlight: a1 a2 a3 b1 b2 b3
step: Any other perfect matching $M'$ (dashed) never exceeds the bound that $M$ reaches.
unclass highlight: a1 a2 a3 b1 b2 b3
unclass muted: a1--b1 a2--b3 a3--b2
class path: a1--b1 a2--b3 a3--b2
```

::: step
Let [[fig:a04-km-reach#M|$M$]] be a perfect matching in
[[fig:a04-km-reach#gl|the equality subgraph $G_l$]]. This graph has all vertices of $G$, and all
its edges are edges of $G$. So $M$ is also a perfect matching in $G$.
:::

::: step
Every edge of $M$ belongs to $G_l$. By the definition of $G_l$, its weight equals the sum of its
two labels: $c(a, b) = l(a) + l(b)$. This is where we use that $M$ lies in $G_l$. Here: 3, 2 and
3, the same as the label sums.
:::

::: step
Add this up over the edges of $M$. Since $M$ is perfect, every label is counted exactly once, as
before. So $c(M) = \sum_{v \in V} l(v)$. Here both sides are 8.
:::

::: step
Compare with the first part. For any perfect matching [[fig:a04-km-reach#Mp|$M'$]] we have
$c(M') \le \sum_{v \in V} l(v) = c(M)$. So no perfect matching in $G$ weighs more than $M$.
Here: 5 against 8.
:::
::::

**A matching that is not perfect does not win either.**

:::: walkthrough {for=thm:kuhn-munkres}
```graph id=a04-km-extend widget=stepper
caption: A matching that is not perfect grows to a perfect one, and its weight does not drop.
intent: New figure on the lecture's graph (algorithms/04 p43). The slide leaves this case to the assumption "complete bipartite graph" of p42.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
class muted: a1--b2 a1--b3 a2--b1 a2--b3 a3--b1 a3--b2 a3--b3
class matched: a1--b1 a2--b2
mark N: a1--b1 a2--b2
mark exposed: a3 b3
mark new: a3--b3
step: A matching $N$ (thick) that is not perfect.
step: The same number of vertices is exposed on both sides.
class current: a3 b3
step: Join the exposed vertices. The matching becomes perfect.
unclass muted: a3--b3
class matched: a3--b3
unclass current: a3 b3
class visited: a3 b3
```

::: step
Let [[fig:a04-km-extend#N|$N$]] be a matching in $G$ that is not perfect. It misses
some vertices, so the bound does not speak about it. Here it weighs 3 + 2, which is 5.
:::

::: step
The perfect matching $M$ pairs the two sides, so $A$ and $B$ have the same size. Each edge of
$N$ covers one vertex on each side. So equally many vertices are
[[fig:a04-km-extend#exposed|exposed]] in $A$ and in $B$. Here: one on each side.
:::

::: step
Pair up the exposed vertices. The graph is complete bipartite, so each pair is
[[fig:a04-km-extend#new|an edge]]. Adding these edges gives a perfect matching $M'$. No weight
is negative, so $c(N) \le c(M') \le c(M)$. Here: 5, then 6, then 8.
:::
::::

::: proof {title="Proof of the Kuhn–Munkres theorem" for=thm:kuhn-munkres}
Let $M'$ be any perfect matching in $G$. The labelling $l$ is feasible, so
$c(a, b) \le l(a) + l(b)$ for every edge $(a, b) \in M'$. Every vertex of $G$ is an end of exactly
one edge of $M'$. Therefore
$$c(M') = \sum_{(a,b) \in M'} c(a, b) \le \sum_{(a,b) \in M'} \bigl(l(a) + l(b)\bigr) = \sum_{v \in V} l(v),$$
so $\sum_{v \in V} l(v)$ is an upper bound for any perfect matching in $G$.

The graph $G_l$ has the vertex set $V$ and $E_l \subseteq E$, so $M$ is a perfect matching in $G$
as well. For every edge $(a, b) \in M \subseteq E_l$ we have $c(a, b) = l(a) + l(b)$. Therefore
$$c(M) = \sum_{(a,b) \in M} c(a, b) = \sum_{(a,b) \in M} \bigl(l(a) + l(b)\bigr) = \sum_{v \in V} l(v),$$
and $c(M') \le c(M)$ for every perfect matching $M'$ in $G$.

Finally, let $N$ be a matching in $G$ that is not perfect. Since $G$ has the perfect matching $M$,
$\abs{A} = \abs{B}$. Each edge of $N$ covers one vertex of $A$ and one vertex of $B$, so equally
many vertices of $A$ and of $B$ are exposed. Pair them up. Since $G$ is complete bipartite, every
pair is an edge of $G$, and $N$ together with these edges is a perfect matching $M'$ in $G$. The
weights are not negative, so $c(N) \le c(M') \le c(M)$. Hence $M$ is optimal.
:::

::: pitfall
A feasible labelling alone does not prove that a matching is optimal. Its equality subgraph may
have no perfect matching. Then the sum of the labels is only an upper bound.
:::

```graph id=a04-km-no-perfect widget=figure
caption: Another feasible labelling of the same graph and its equality subgraph. The ringed vertex has no edge there, so the equality subgraph has no perfect matching.
intent: New figure. The lecture's labelling with one label raised from 1 to 2. It shows why the theorem asks for a perfect matching in the equality subgraph.
panel: A feasible labelling
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=2]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=1]
b1 -- a1 [w=3]; b2 -- a1 [w=1 via="(0.54,1.26)"]; a1 -- b3 [w=3 via="(0.72,1.44)"]
b1 -- a2 [w=2 via="(0.54,0.54)"]; a2 -- b2 [w=2 via="(1.8,0.54)"]; a2 -- b3 [w=2 via="(3.06,0.54)"]
b1 -- a3 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=0 via="(3.06,1.26)"]; a3 -- b3 [w=1]
class current: a2
panel: Its equality subgraph
layout: fixed
a1 @(0, 1.8) [label=2]; a2 @(1.8, 1.8) [label=2]; a3 @(3.6, 1.8) [label=2]
b1 @(0, 0) [label=1]; b2 @(1.8, 0) [label=1]; b3 @(3.6, 0) [label=1]
b1 -- a1 [w=3]; a1 -- b3 [w=3 via="(0.72,1.44)"]; b1 -- a3 [w=3 via="(2.88,1.44)"]
class current: a2
```

The labels now add up to 9, but the heaviest matching still weighs 8.

## Check yourself

:::: quiz {#q:a04-km-feasible}
The graph has four weighted edges. Which labelling of it is feasible?

```graph id=a04-km-quiz widget=figure
caption: A weighted complete bipartite graph with two vertices on each side.
intent: New figure for the quiz. Small enough to check every edge by hand.
layout: fixed
a1 @(0, 1.5) [label="$a_1$"]; a2 @(2.4, 1.5) [label="$a_2$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(2.4, 0) [label="$b_2$"]
b1 -- a1 [w=4]; a1 -- b2 [w=1 via="(0.72,1.05)"]; b1 -- a2 [w=3 via="(1.68,1.05)"]; a2 -- b2 [w=2]
```

- [ ] $a_1$: 4, $a_2$: 2, $b_1$: 0, $b_2$: 1
- [x] $a_1$: 3, $a_2$: 2, $b_1$: 1, $b_2$: 0
- [ ] $a_1$: 3, $a_2$: 1, $b_1$: 1, $b_2$: 1

::: explanation
In the second labelling the label sums of $a_1b_1$, $a_1b_2$, $a_2b_1$, $a_2b_2$ are 4, 3, 3, 2,
and the weights are 4, 1, 3, 2. No edge weighs more than its sum. In the other two labellings the
edge $a_2b_1$ weighs 3, but its labels add up to 2.
:::
::::

:::: quiz {#q:a04-km-equality}
Take the feasible labelling from the previous question. Which edges are in its equality subgraph?

- [ ] all four edges
- [x] $a_1b_1$, $a_2b_1$ and $a_2b_2$
- [ ] only $a_1b_1$ and $a_2b_2$

::: explanation
The edge $a_1b_2$ weighs 1, but its labels add up to 3. For the other three edges the weight
equals the sum. The edges $a_1b_1$ and $a_2b_2$ form a perfect matching in the equality subgraph,
so by [[thm:kuhn-munkres|the theorem]] their weight 6 is the maximum.
:::
::::

:::: quiz {#q:a04-km-bound-only}
In a complete bipartite graph, the labels of a feasible labelling add up to 20. You found a
perfect matching of weight 17. What follows?

- [ ] The matching does not have maximum weight.
- [ ] The matching has maximum weight.
- [x] The maximum weight is at least 17 and at most 20.

::: explanation
The sum of the labels is an upper bound for every perfect matching, and the matching we found is
a lower bound for the maximum. The matching has an edge that is not in the equality subgraph,
otherwise it would weigh 20. So the theorem says nothing about it. It may still be the heaviest.
:::
::::
