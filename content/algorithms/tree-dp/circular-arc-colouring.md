---
title: Circular-arc colouring
course: algorithms
chapter: tree-dp
order: 3
lectures: [a05]
goal: Colour paths on a ring with k colours by walking around the ring edge by edge, and explain the O(k!·n) bound.
needs: [algorithms/tree-dp/weighted-independent-set]
stage: taught
priority: should
long: true # the hand-run of the algorithm with its table and the seven-step walkthrough of the running time
status: reviewed
---

A fibre-optic cable can carry many communication streams at once: each stream uses its own
wavelength. Two streams that share a link must use different wavelengths. Here six streams
$a$ to $f$ run on a ring of four routers, and every link carries three of them. Are three
wavelengths enough?

```graph id=a05-arc-ring widget=figure
caption: A ring of four vertices (thick edges) and six paths a to f, each drawn as an arc outside the ring from its first to its last vertex. Every edge of the ring lies on exactly three paths.
intent: The ring instance of algorithms/05 p17, with the vertex names v1 to v4 of p18. Positions redrawn to fit the figure box.
layout: fixed
v1 [label="$v_1$"] @(0, 0.8); v2 [label="$v_2$"] @(0.8, 0); v3 [label="$v_3$"] @(0, -0.8); v4 [label="$v_4$"] @(-0.8, 0)
v1 -- v2 [class=bold bend=0]; v2 -- v3 [class=bold bend=0]; v3 -- v4 [class=bold bend=0]; v4 -- v1 [class=bold bend=0]
v4 -- v1 [id=a label=a via="(-1.09, 0.13) (-0.95, 0.55) (-0.55, 0.95) (-0.13, 1.09)"]
v4 -- v2 [id=b label=b via="(-1.49, 0.18) (-1.21, 0.88) (-0.46, 1.43) (0.46, 1.43) (1.21, 0.88) (1.49, 0.18)"]
v3 -- v1 [id=c label=c via="(-0.23, -1.89) (-1.12, -1.54) (-1.81, -0.59) (-1.81, 0.59) (-1.12, 1.54) (-0.23, 1.89)"]
v1 -- v3 [id=d label=d via="(0.16, 1.29) (0.76, 1.05) (1.24, 0.4) (1.24, -0.4) (0.76, -1.05) (0.16, -1.29)"]
v1 -- v4 [id=e label=e via="(0.21, 1.69) (0.94, 1.41) (1.57, 0.65) (1.67, -0.33) (1.2, -1.2) (0.33, -1.67) (-0.65, -1.57) (-1.41, -0.94) (-1.69, -0.21)"]
v2 -- v4 [id=f label=f via="(1.09, -0.13) (0.89, -0.65) (0.34, -1.05) (-0.34, -1.05) (-0.89, -0.65) (-1.09, -0.13)"]
```

Three is the least we could hope for: the three paths on one link need three different
colours. To decide whether three suffice, we cut the ring open at one point. Then we walk
along it, one edge at a time. At each edge only the paths through that edge matter. We keep
every possible way to colour them, and at the end we check that we came back to the colours
we started with.

## The Path Colouring Problem

The lecture models the streams as paths in a graph and the wavelengths as colours. The
technique of putting several streams on one fibre is called wavelength-division multiplexing
(WDM). Modern systems handle up to 160 streams.

::: definition {#def:path-colouring-problem title="Path Colouring Problem" defines="Path Colouring Problem, Path Colouring" source="algorithms/05 p15–16"}
Graph model of communication stream routing and WDM:

- communication network – graph $G$
- communication stream $i$ – path $P_i$ in $G$
- multiplexing on shared edges of paths $P_i$
- $k$ colours (different wavelengths), $m$ paths
- if a pair of streams shares an edge, then they must be assigned a different wavelength

**Path Colouring Problem.** Given $G$, the paths $P_1, \dots, P_m$ and $k$, decide whether
the paths can be coloured with $k$ colours so that any two paths that share an edge get
different colours.

- can be seen as ordinary graph colouring (easy reduction)
- NP-complete (by a quite difficult reduction)
- trivial algorithm: try all $k$-colourings (running time $\O(k^m)$)
:::

::: intuition
The colours go on the paths, not on the vertices. Two paths clash when they share an edge;
sharing only a vertex is fine. In the opening ring, $a$ and $f$ meet only at $v_4$, so they
may get the same colour.
:::

The lecture states the NP-completeness without proof. So we look at an instance that occurs
often in practice: the ring.

## Circular-arc colouring

::: definition {#def:circular-arc-colouring title="Circular-Arc Colouring" defines="Circular-Arc Colouring, depth" source="algorithms/05 p16–17"}
**Circular-Arc Colouring** is the special instance of Path Colouring in which the
communication network $G$ is a ring (a cycle).

**depth** – the maximum number of paths sharing an edge
:::

::: intuition
On a ring every path is an arc of the circle. The depth is the load of the busiest edge. In
the opening ring every edge carries three paths, so the depth is 3.
:::

::: observation {#obs:arc-colouring-depth title="Depth is a lower bound" source="algorithms/05 p17"}
The number of colours $\ge$ depth (the inequality may be strict!).
:::

::: intuition
All paths through one edge share that edge, so they need pairwise different colours. Enough
colours for the busiest edge need not be enough for the whole ring.
:::

The lecture states this without proof. The figure shows why the inequality can be strict.

```graph id=a05-arc-depth-strict widget=figure
caption: A ring of three vertices with three arcs p, q, r, each over two edges. Every edge lies on two arcs, so the depth is 2. Every two arcs share an edge, so the three arcs need three colours, one marking each.
intent: New example for "the inequality may be strict" of algorithms/05 p17; the lecture gives no example.
layout: fixed
u1 [label="$u_1$"] @(0, 0.8); u2 [label="$u_2$"] @(0.69, -0.4); u3 [label="$u_3$"] @(-0.69, -0.4)
u1 -- u2 [class=bold bend=0]; u2 -- u3 [class=bold bend=0]; u3 -- u1 [class=bold bend=0]
u1 -- u3 [id=p label=p class=color1 via="(0.13, 1.09) (0.62, 0.91) (1.02, 0.4) (1.07, -0.24) (0.75, -0.81) (0.16, -1.09) (-0.48, -0.99) (-0.88, -0.66)"]
u2 -- u1 [id=q label=q class=color2 via="(1.08, -0.81) (0.59, -1.22) (-0.2, -1.33) (-0.92, -0.99) (-1.32, -0.3) (-1.26, 0.49) (-0.76, 1.12) (-0.16, 1.34)"]
u3 -- u2 [id=r label=r class=color3 via="(-1.47, -0.63) (-1.6, 0.12) (-1.25, 1) (-0.47, 1.53) (0.47, 1.53) (1.25, 1) (1.6, 0.12) (1.47, -0.63)"]
```

## Cutting the ring

Paths on a line are intervals, and intervals are easy to colour from left to right. A ring
is not exactly a line, so the lecture cuts it:

- cut the ring between $v_4$ and $v_1$, creating a new vertex $v_0$;
- lay the ring out as a line from $v_0$ to $v_0$;
- some intervals are split in two: $a$ becomes $a'$ and $a''$;
- make sure that both parts of these are coloured using the same colour.

```graph id=a05-arc-cut widget=figure
caption: The opening ring cut at the new vertex $v_0$, which appears at both ends of the line. Each path is a bar above the edges it uses. The paths a, b and c cross the cut and fall into two parts each (thick and highlighted).
intent: The interval picture of algorithms/05 p18, with the same names. The bars are spread over five rows so that bars meeting at a vertex do not overlap.
layout: fixed
v0 [label="$v_0$"] @(0, 0); v1 [label="$v_1$"] @(0.78, 0); v2 [label="$v_2$"] @(1.56, 0); v3 [label="$v_3$"] @(2.34, 0); v4 [label="$v_4$"] @(3.12, 0); w0 [label="$v_0$"] @(3.9, 0)
v0 -- v1 [id=x0]; v1 -- v2 [id=x1]; v2 -- v3 [id=x2]; v3 -- v4 [id=x3]; v4 -- w0 [id=x4]
a1l [label="a'" class=highlight] @(0.06, 0.55); a1r [label="a'" class=highlight] @(0.72, 0.55); a1l -- a1r [id=a1 class="bold highlight"]
dl [label="d"] @(0.84, 1.10); dr [label="d"] @(2.28, 1.10); dl -- dr [id=d class=bold]
c2l [label="c''" class=highlight] @(2.4, 1.65); c2r [label="c''" class=highlight] @(3.84, 1.65); c2l -- c2r [id=c2 class="bold highlight"]
b1l [label="b'" class=highlight] @(0.06, 1.65); b1r [label="b'" class=highlight] @(1.5, 1.65); b1l -- b1r [id=b1 class="bold highlight"]
fl [label="f"] @(1.62, 2.75); fr [label="f"] @(3.06, 2.75); fl -- fr [id=f class=bold]
b2l [label="b''" class=highlight] @(3.18, 1.10); b2r [label="b''" class=highlight] @(3.84, 1.10); b2l -- b2r [id=b2 class="bold highlight"]
c1l [label="c'" class=highlight] @(0.06, 2.75); c1r [label="c'" class=highlight] @(0.72, 2.75); c1l -- c1r [id=c1 class="bold highlight"]
el [label="e"] @(0.84, 2.20); er [label="e"] @(3.06, 2.20); el -- er [id=e class=bold]
a2l [label="a''" class=highlight] @(3.18, 0.55); a2r [label="a''" class=highlight] @(3.84, 0.55); a2l -- a2r [id=a2 class="bold highlight"]
```

The cut ring has $n$ vertices, from $v_0$ to $v_{n-1}$; here $n$ is 5. Edge number $i$ goes
from $v_i$ to $v_{i+1}$. The last edge goes from $v_4$ back to $v_0$, so after it comes the
first edge, from $v_0$ to $v_1$, again.

## The algorithm

::: algorithm {#alg:circular-arc-colouring title="CIRCULAR-ARC-COLOURING" defines="extension, extends" source="algorithms/05 p19–22"}
- $S_i$ – the set of paths containing the edge $(v_i, v_{i+1})$
- $f : S_i \to \set{1, 2, \dots, k}$ – $k$-colouring of $S_i$

A colouring $f'$ of $S_{i+1}$ **extends** a colouring $f$ of $S_i$ if, for all
$P \in S_i \cap S_{i+1}$, we have $f'(P) = f(P)$.

Algorithm overview:

1. pick a colouring $f_0$ of $S_0$ (any colouring is fine – why?)
2. repeat: compute all possible extensions of colourings of $S_i$ to colourings of $S_{i+1}$
3. check whether $f_0 \in F_n$

```pseudo
CIRCULAR-ARC-COLOURING
f_0 ← some k-colouring of S_0
F_0 ← {f_0}
for i ← 0 to n − 1 do
    F_{i+1} ← ∅                                            // @init
    foreach f ∈ F_i do
        F_{i+1} ← F_{i+1} ∪ {f' | f' is an extension of f}  // @extend
return YES if f_0 ∈ F_n                                    // @check
```

Why it works: the subproblems of computing $F_i$ and $F_{i+1}$ share a narrow interface,
the paths in $S_i \cap S_{i+1}$. Hence the time needed to go from $F_i$ to $F_{i+1}$ depends
only on $k!$.
:::

::: intuition
Walk along the cut ring one edge at a time. Keep every way to colour the paths over the
current edge that fits all edges so far. Each step needs only the paths shared with the
previous edge.
:::

A colouring of $S_i$ must give different colours to all paths in $S_i$, because they share
the edge from $v_i$ to $v_{i+1}$. An extension keeps the colours of the shared paths and gives the
new paths colours that the shared paths do not use. The paths that end before the next edge
drop out: their colours become free again.

Step through the algorithm on the cut ring with three colours. The number on a bar is its colour.
The figure follows one colouring; the table below lists all of them.

```graph id=a05-arc-run widget=stepper
caption: CIRCULAR-ARC-COLOURING on the cut ring with k = 3. The current edge of the line is marked, each bar carries its colour as a number, and paths that have left the current edge are muted.
intent: The demonstration of algorithms/05 p20 (the slide shows only the picture of p18; the lecturer ran it live). The figure follows the branch that succeeds.
layout: fixed
edge-label: "{col}"
v0 [label="$v_0$"] @(0, 0); v1 [label="$v_1$"] @(0.78, 0); v2 [label="$v_2$"] @(1.56, 0); v3 [label="$v_3$"] @(2.34, 0); v4 [label="$v_4$"] @(3.12, 0); w0 [label="$v_0$"] @(3.9, 0)
v0 -- v1 [id=x0]; v1 -- v2 [id=x1]; v2 -- v3 [id=x2]; v3 -- v4 [id=x3]; v4 -- w0 [id=x4]
a1l [label="a'"] @(0.06, 0.55); a1r [label="a'"] @(0.72, 0.55); a1l -- a1r [id=a1 class=bold]
dl [label="d"] @(0.84, 1.10); dr [label="d"] @(2.28, 1.10); dl -- dr [id=d class=bold]
c2l [label="c''"] @(2.4, 1.65); c2r [label="c''"] @(3.84, 1.65); c2l -- c2r [id=c2 class=bold]
b1l [label="b'"] @(0.06, 1.65); b1r [label="b'"] @(1.5, 1.65); b1l -- b1r [id=b1 class=bold]
fl [label="f"] @(1.62, 2.75); fr [label="f"] @(3.06, 2.75); fl -- fr [id=f class=bold]
b2l [label="b''"] @(3.18, 1.10); b2r [label="b''"] @(3.84, 1.10); b2l -- b2r [id=b2 class=bold]
c1l [label="c'"] @(0.06, 2.75); c1r [label="c'"] @(0.72, 2.75); c1l -- c1r [id=c1 class=bold]
el [label="e"] @(0.84, 2.20); er [label="e"] @(3.06, 2.20); el -- er [id=e class=bold]
a2l [label="a''"] @(3.18, 0.55); a2r [label="a''"] @(3.84, 0.55); a2l -- a2r [id=a2 class=bold]
step: $f_0$ colours $S_0$, the paths a, b, c over the first edge: 1, 2, 3.
class current: @x0
set @a1 [col=1]
set @b1 [col=2]
set @c1 [col=3]
class color1: a1l a1r @a1
class color2: b1l b1r @b1
class color3: c1l c1r @c1
step: $i = 0$. $S_1$ is b, d, e. b keeps 2; d and e take 1 and 3 in either order: two extensions. Shown: d gets 3, e gets 1.
unclass current: @x0
class current: @x1
class muted: a1l a1r @a1 c1l c1r @c1
set @d [col=3]
set @e [col=1]
class color3: dl dr @d
class color1: el er @e
step: $i = 1$. $S_2$ is d, e, f. Only f is new, and only colour 2 is free.
unclass current: @x1
class current: @x2
class muted: b1l b1r @b1
set @f [col=2]
class color2: fl fr @f
step: $i = 2$. $S_3$ is c, e, f. Only c is new: its second part c'' gets the free colour 3.
unclass current: @x2
class current: @x3
class muted: dl dr @d
set @c2 [col=3]
class color3: c2l c2r @c2
step: $i = 3$. $S_4$ is a, b, c. c keeps 3; a and b take 1 and 2 in either order. Shown: a gets 1, b gets 2.
unclass current: @x3
class current: @x4
class muted: el er @e fl fr @f
set @a2 [col=1]
set @b2 [col=2]
class color1: a2l a2r @a2
class color2: b2l b2r @b2
step: $i = 4$. $S_5$ is $S_0$ again, and nothing is new. This colouring of $S_5$ equals $f_0$, so the answer is YES.
unclass current: @x4
class current: @x0
unclass muted: a1l a1r @a1 b1l b1r @b1 c1l c1r @c1 dl dr @d el er @e fl fr @f
```

All colourings, written as path and colour. $F_5$ contains $f_0$, so the answer is YES.

| $i$ | edge | paths in $S_i$ | new paths | colourings in $F_i$ |
|---|---|---|---|---|
| 0 | $v_0$–$v_1$ | a, b, c | – | a1 b2 c3 |
| 1 | $v_1$–$v_2$ | b, d, e | d, e | b2 d1 e3; b2 d3 e1 |
| 2 | $v_2$–$v_3$ | d, e, f | f | d1 e3 f2; d3 e1 f2 |
| 3 | $v_3$–$v_4$ | c, e, f | c | c1 e3 f2; c3 e1 f2 |
| 4 | $v_4$–$v_0$ | a, b, c | a, b | a2 b3 c1; a3 b2 c1; a1 b2 c3; a2 b1 c3 |
| 5 | $v_0$–$v_1$ | a, b, c | – | the same four |

Only a1 b2 c3 equals $f_0$. It comes from the branch d3 e1, and the whole colouring is
a1 b2 c3 d3 e1 f2. So three colours suffice, and the answer to the opening question is yes.

## Running time

::: proposition {#prop:circular-arc-colouring-time title="Running time of CIRCULAR-ARC-COLOURING" source="algorithms/05 p21"}
CIRCULAR-ARC-COLOURING runs in time $\O(k! \cdot n)$.
:::

::: intuition
The number of vertices $n$ enters only linearly. All the hard work sits in the factor $k!$,
so the algorithm is practical for large $n$ if $k$ is small.
:::

The proof is a **counting argument**: count the iterations, then bound the work of one
iteration by $k!$ using the narrow interface. The figure follows the first iteration, $i$ = 0.

:::: walkthrough {for=prop:circular-arc-colouring-time}
```graph id=a05-arc-time widget=stepper
caption: The cut ring with k = 3; each bar carries its colour as a number. Iteration i = 0 goes from the first edge to the second edge of the line.
intent: Proof walkthrough of the complexity analysis of algorithms/05 p21, on the interval picture of p18. The example numbers are new.
layout: fixed
edge-label: "{col}"
v0 [label="$v_0$"] @(0, 0); v1 [label="$v_1$"] @(0.78, 0); v2 [label="$v_2$"] @(1.56, 0); v3 [label="$v_3$"] @(2.34, 0); v4 [label="$v_4$"] @(3.12, 0); w0 [label="$v_0$"] @(3.9, 0)
v0 -- v1 [id=x0]; v1 -- v2 [id=x1]; v2 -- v3 [id=x2]; v3 -- v4 [id=x3]; v4 -- w0 [id=x4]
a1l [label="a'"] @(0.06, 0.55); a1r [label="a'"] @(0.72, 0.55); a1l -- a1r [id=a1 class=bold]
dl [label="d"] @(0.84, 1.10); dr [label="d"] @(2.28, 1.10); dl -- dr [id=d class=bold]
c2l [label="c''"] @(2.4, 1.65); c2r [label="c''"] @(3.84, 1.65); c2l -- c2r [id=c2 class=bold]
b1l [label="b'"] @(0.06, 1.65); b1r [label="b'"] @(1.5, 1.65); b1l -- b1r [id=b1 class=bold]
fl [label="f"] @(1.62, 2.75); fr [label="f"] @(3.06, 2.75); fl -- fr [id=f class=bold]
b2l [label="b''"] @(3.18, 1.10); b2r [label="b''"] @(3.84, 1.10); b2l -- b2r [id=b2 class=bold]
c1l [label="c'"] @(0.06, 2.75); c1r [label="c'"] @(0.72, 2.75); c1l -- c1r [id=c1 class=bold]
el [label="e"] @(0.84, 2.20); er [label="e"] @(3.06, 2.20); el -- er [id=e class=bold]
a2l [label="a''"] @(3.18, 0.55); a2r [label="a''"] @(3.84, 0.55); a2l -- a2r [id=a2 class=bold]
mark edges: @x0 @x1 @x2 @x3 @x4
mark shared: b1l b1r @b1
mark new: dl dr @d el er @e
mark gone: a1l a1r @a1 c1l c1r @c1
mark S0: a1l a1r @a1 b1l b1r @b1 c1l c1r @c1
step: One iteration per edge of the line.
class current: @x0 @x1 @x2 @x3 @x4
step: Iteration i = 0: shared, new and leaving paths.
unclass current: @x0 @x1 @x2 @x3 @x4
class current: @x0 @x1
class highlight: b1l b1r @b1
class visited: dl dr @d el er @e
class muted: a1l a1r @a1 c1l c1r @c1
step: One extension: b keeps its colour, d and e take the free ones.
set @b1 [col=2]
set @d [col=3]
set @e [col=1]
step: Only the colours of the shared paths matter.
class muted: dl dr @d el er @e
step: The other order of the free colours.
unclass muted: dl dr @d el er @e
set @d [col=1]
set @e [col=3]
step: The final check compares $F_5$ with $f_0$.
unclass current: @x0 @x1
unclass highlight: b1l b1r @b1
unclass visited: dl dr @d el er @e
unclass muted: a1l a1r @a1 c1l c1r @c1
class current: @x0
class highlight: a1l a1r @a1 b1l b1r @b1 c1l c1r @c1
set @d [col=3]
set @e [col=1]
set @a1 [col=1]
set @c1 [col=3]
step: The total: n iterations and one check.
unclass highlight: a1l a1r @a1 b1l b1r @b1 c1l c1r @c1
class current: @x0 @x1 @x2 @x3 @x4
```

::: step
The loop runs for $i$ from 0 to $n - 1$, once for each [[fig:a05-arc-time#edges|edge]]
of the cut ring. So there are $n$ iterations, and it remains to bound the work of one of
them. Here: 5 edges, so 5 iterations.
:::

::: step
In iteration $i$, the set $S_{i+1}$ has $s$ [[fig:a05-arc-time#shared|shared paths]], also in
$S_i$, and $l$ [[fig:a05-arc-time#new|new paths]]. They all use one edge, so a $k$-colouring
needs $s + l \le k$. Here: $b$ is shared, $d$ and $e$ are new, so $s$ is 1 and $l$ is 2.
:::

::: step
Take one $f$ in $F_i$. An extension keeps the $s$ shared colours, so $k - s$ colours are free.
The $l$ new paths take distinct free colours: $(k-s)!/(k-s-l)!$ ways. If the edge carries
exactly $k$ paths, this is $l!$, the slide's count. Here: $b$ keeps 2, and $d$, $e$ get 3, 1.
:::

::: step
The extensions of $f$ depend only on its colours on the shared paths: the narrow interface.
So we group $F_i$ by these colours, at cost $\O(k!)$, and extend each group once.
The pseudocode read literally extends every $f$ separately and can repeat this work.
Here: $F_0$ is one group, $b$ coloured 2.
:::

::: step
The $s$ shared paths have at most $k!/(k-s)!$ colourings. Multiply by the extensions counted
in step 3: the product is $k!/(k-s-l)!$, at most $k$ factorial. This bounds the iteration. Here: one colouring of $b$, times 2 orders, gives 2, within 3 factorial,
which is 6.
:::

::: step
At the end, $F_n$ holds colourings of $S_n$, which is [[fig:a05-arc-time#S0|$S_0$]] again.
There are at most $k!$ of them, and we compare each with $f_0$. So the final check takes
$\O(k!)$ time. Here: $F_5$ has 4 colourings, and one of them equals $f_0$.
:::

::: step
Adding up: $n$ iterations of cost $\O(k!)$ each, and one check of the same cost. Together
this is $\O(k! \cdot n)$. Here: 5 iterations, each producing at most 4 colourings, then a check of 4.
:::
::::

::: proof {for=prop:circular-arc-colouring-time}
There are $n$ iterations. In each iteration, let $l = \abs{S_{i+1} \setminus S_i}$
($l \le k$) and $s = \abs{S_i \cap S_{i+1}}$. For each $f$ we enumerate the $(k-s)!/(k-s-l)!$ possible
extensions ($l!$ if the edge carries exactly $k$ paths), once for each distinct
colouring of $S_i \cap S_{i+1}$, so there are at most<!-- REVIEW: slide 21 enumerates the extensions of every f in F_i, which can cost |F_i|·l!, up to k!·k!. The O(k!) bound needs one enumeration per distinct restriction of f to S_i ∩ S_{i+1} (at most k!/(k−s)! of them, each with at most (k−s)!/(k−s−l)! extensions); l! is the count when the edge carries exactly k paths. -->
$\O(k!)$ permutations in total. The final check can be done in time $\O(k!)$. Total time:
$\O(k! \cdot n)$.
:::

::: pitfall
A path that crosses the cut is coloured twice, once per part. Nothing in the loop forces the
two parts to agree; only the final check $f_0 \in F_n$ does. In the table, the branch d1 e3
gives $c''$ colour 1 while $c'$ has colour 3. That branch reaches $F_5$ and fails the check.
:::

::: pitfall
The depth is only a lower bound. The opening ring has depth 3 and needs 3 colours, but the
triangle of arcs above has depth 2 and needs 3.
:::

## Check yourself

:::: quiz {#q:a05-arc-s3}
In the cut ring of this page, which paths form $S_3$, the set for the edge from $v_3$ to $v_4$?

- [x] $c$, $e$, $f$
- [ ] $d$, $e$, $f$
- [ ] $a$, $b$, $c$

::: explanation
The bars above the edge from $v_3$ to $v_4$ are $c''$, $e$ and $f$. The bar $c''$ is a part of
the path $c$, so $S_3$ is $c$, $e$, $f$. The path $d$ ends at $v_3$.
:::
::::

:::: quiz {#q:a05-arc-extensions}
With three colours, the colouring $c$ 3, $e$ 1, $f$ 2 of $S_3$ is in $F_3$. How many extensions
does it have to $S_4$, the paths $a$, $b$, $c$?

- [x] 2
- [ ] 1
- [ ] 6

::: explanation
The shared path is $c$, and it keeps colour 3. The new paths $a$ and $b$ take the free colours
1 and 2 in either order: $2! = 2$ extensions.
:::
::::

:::: quiz {#q:a05-arc-depth}
An instance of Circular-Arc Colouring has depth 4. What do we know about the number of
colours it needs?

- [ ] Exactly 4.
- [x] At least 4, and possibly more.
- [ ] At most 4.

::: explanation
The four paths on the busiest edge need four different colours, so at least 4. The inequality
may be strict, as the triangle of arcs on this page shows: depth 2, but 3 colours.
:::
::::

## More

The slide asks why any colouring $f_0$ of $S_0$ is fine as a start, and leaves the question
open. Think it through before you read on to the next topic.

The narrow interface is the same idea as in [[alg:tree-dp|dynamic programming on trees]]:
there a single vertex separates the subproblems, here the paths over one edge do.
