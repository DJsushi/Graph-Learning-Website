---
title: Odd cycles and contraction
course: algorithms
chapter: matchings
order: 5
lectures: [a04]
goal: Explain why an odd cycle stops the tree search, define G/C, state Lemma A and its corollary, and decide whether a cycle is tight.
needs: [algorithms/matchings/perfect-bipartite, algorithms/mst/contractions]
stage: taught
priority: must
long: true # two definitions, a lemma and a corollary, each with an example figure
status: reviewed
---

Here is the lecture's tree in a general graph. Thick edges are in $M$, dashed edges are tree
edges outside $M$, and the two muted edges are not in the tree. The root $r$ and the vertex $u$
are exposed. Can the tree grow, and does $G$ have a perfect matching?

```graph id=a04-odd-opening widget=figure
caption: The lecture's alternating tree with root $r$. The vertices of [[fig:a04-odd-opening#B|B(T)]] and of [[fig:a04-odd-opening#A|A(T)]] have two different fills; the ringed vertices $r$ and $u$ are exposed. The muted edges $vw$ and $fu$ are not tree edges.
intent: From the lecture (algorithms/04 p22), same shape, the same solid (here thick), dashed and dotted (here muted) edges, and the names r, u, v, w. The other vertex names are new.
layout: fixed
r @(0, 2) [class="color1 current"]
a @(1, 2.5) [class=color2]; b @(2, 2.5) [class=color1]; c @(1, 1.5) [class=color2]; d @(2, 1.5) [class=color1]
e @(3, 3) [class=color2]; v @(4, 3) [class=color1]; g @(5, 3) [class=color2]; h @(6, 3) [class=color1]
f @(3, 2) [class=color2]; w @(4, 2) [class=color1]
i @(5, 2.5) [class=color2]; j @(6, 2.5) [class=color1]; k @(5, 2) [class=color2]; l @(6, 2) [class=color1]; m @(5, 1.5) [class=color2]; n @(6, 1.5) [class=color1]
u @(3, 1) [class=current]
r -- a [class=dashed]; a -- b [class=matched]; r -- c [class=dashed]; c -- d [class=matched]
b -- e [class=dashed]; e -- v [class=matched]; b -- f [class=dashed]; f -- w [class=matched]
v -- g [class=dashed]; g -- h [class=matched]
w -- i [class=dashed]; i -- j [class=matched]; w -- k [class=dashed]; k -- l [class=matched]; w -- m [class=dashed]; m -- n [class=matched]
v -- w [class=muted]; f -- u [class=muted]
mark B: r b d v w h j l n
mark A: a c e f g i k m
mark vw: v--w
mark C: b--e e--v v--w w--f f--b
mark P: r--a a--b b--e e--v v--w w--f f--u
```

The tree cannot grow. Every edge at [[fig:a04-odd-opening#B|*B*(*T*)]] ends in
[[fig:a04-odd-opening#A|*A*(*T*)]], except [[fig:a04-odd-opening#vw|the edge *vw*]], which joins
two vertices of *B*(*T*). The edge *fu* reaches the exposed $u$, but $f$ is in *A*(*T*), so
neither EXTEND nor AUGMENT applies. Yet
[[fig:a04-odd-opening#P|the path $r, a, b, e, v, w, f, u$]] is augmenting, and swapping along it
gives a perfect matching.

## The idea

The root of the problem is the odd cycle [[fig:a04-odd-opening#C|*b*, *e*, *v*, *w*, *f*]]. The
edge *vw* closes it with the two tree paths from $b$. [[thm:bipartite-odd-cycle|A bipartite graph has no odd cycles]],
so there this cannot happen. The lecture's remedy: shrink the odd cycle to a single vertex, work
in the smaller graph, and bring the matching back.

## Contracting an odd cycle

::: definition {#def:cycle-contraction title="G/C" defines="G/C, contracting an odd cycle, contracting a cycle" source="algorithms/04 p23"}
$G/C$ – the graph obtained from $G$ by contracting the cycle $C$
:::

::: intuition
All vertices of $C$ become one new vertex. An edge from outside to $C$ now ends at the new
vertex, and the edges of $C$ disappear. A cycle with five vertices turns into one vertex: four
vertices fewer.
:::

This is [[def:edge-contraction|the contraction of a connected subgraph]], applied to the cycle.
In the lecture's picture two edges of $G$ become parallel edges, and $G/C$ keeps both,
unlike the linked definition, which merges them into one edge. No matching number changes.

```graph id=a04-cycle-contract widget=stepper
caption: The lecture's example: the cycle [[fig:a04-cycle-contract#C|$C$ = c1 c2 c3 c4 c5]] is contracted to the vertex C. The two edges from $q$ to c1 and c2 become two parallel edges.
intent: From the lecture (algorithms/04 p23), the same graph before and after the contraction. The vertex names are new.
layout: fixed
p @(0.5, 2.1); q @(2.55, 2.1); s @(3.1, 1.1); t @(2.55, 0.1); x @(0.5, 0.1)
c1 @(1.55, 1.6); c2 @(2.05, 1.25); c3 @(1.85, 0.7); c4 @(1.25, 0.7); c5 @(1.05, 1.25)
c1 -- c2; c2 -- c3; c3 -- c4; c4 -- c5; c5 -- c1
p -- c1; q -- c1; q -- c2; s -- c2; t -- c3; x -- c4
mark C: c1--c2 c2--c3 c3--c4 c4--c5 c5--c1
step: The graph G with the cycle C of 5 vertices (thick). G has 10 vertices.
class cycle: c1--c2 c2--c3 c3--c4 c4--c5 c5--c1
step: Contract C to one vertex C. G/C has 6 vertices; q has two parallel edges to C.
merge c1 c2 c3 c4 c5 -> C [class=highlight]
```

## Lemma A: matchings come back

::: lemma {#lem:matching-lemma-a title="Lemma A" source="algorithms/04 p24"}
Let $C$ be an odd-length cycle in a graph $G$, let $G' = G/C$ and let $M'$ be a matching of
$G'$. Then there is a matching $M$ of $G$ s.t.

- $M \subseteq M' \cup E(C)$
- the number of $M$-exposed vertices of $G$ is the same as the number of $M'$-exposed vertices
  of $G'$
:::

::: intuition
Every matching of the contracted graph can be lifted back to $G$. We keep its edges and add
edges of the cycle. No vertex of the cycle is left exposed beyond what $M'$ already leaves
exposed.
:::

The lecture states this without proof. Here it is on the lecture's example, with
$M'$ the single edge from C to $q$ that comes from c2.

```graph id=a04-lemma-a-lift widget=stepper
caption: Lifting $M'$ from G/C to $G$ on the lecture's example. Thick edges are in the matching, ringed vertices are exposed.
intent: New run on the lecture's example (algorithms/04 p23), illustrating Lemma A (04 p24). The choice of M' is ours.
layout: fixed
p @(0.5, 2.1) [class=current]; q @(2.55, 2.1); s @(3.1, 1.1) [class=current]; t @(2.55, 0.1) [class=current]; x @(0.5, 0.1) [class=current]
C @(1.55, 1.1) [class=highlight]
p -- C; q -- C; q -- C [class=matched]; s -- C; t -- C; x -- C
mark M1: q--C#2
mark exp: p s t x
step: In G/C: M' has 1 edge, and 4 of the 6 vertices are exposed.
step: Undo the contraction. The edge of M' now ends at c2; the other 4 cycle vertices are exposed.
remove C
c1 @(1.55, 1.6) [class=current]; c2 @(2.05, 1.25); c3 @(1.85, 0.7) [class=current]; c4 @(1.25, 0.7) [class=current]; c5 @(1.05, 1.25) [class=current]
c1 -- c2 [class=cycle]; c2 -- c3 [class=cycle]; c3 -- c4 [class=cycle]; c4 -- c5 [class=cycle]; c5 -- c1 [class=cycle]
p -- c1; q -- c1; q -- c2 [class=matched]; s -- c2; t -- c3; x -- c4
step: The path c3 c4 c5 c1 has 4 vertices: add c3c4 and c5c1. M has 3 edges, and 4 of the 10 vertices are exposed.
unclass current: c1 c3 c4 c5
class matched: c3--c4 c5--c1
```

In step 1, [[fig:a04-lemma-a-lift#M1|$M'$]] leaves
[[fig:a04-lemma-a-lift#exp|$p$, $s$, $t$, $x$]] exposed. In step 3 the same four vertices are
the only exposed ones: 4 against 4. All edges of $M$ are in $M'$ or in $C$. The cycle is odd,
so the vertices other than c2 form a path with an even number of vertices.

## The corollary and tight cycles

::: corollary {#cor:lemma-a title="Corollary of Lemma A" source="algorithms/04 p25"}
$\nu(G) \ge \nu(G/C) + (\abs{V(C)} - 1)/2$
:::

::: intuition
Lift a maximum matching of *G*/*C* with Lemma A. $G$ has $\abs{V(C)} - 1$ more vertices but the
same number of exposed ones, so the lifted matching has half that many edges more.
:::

On the lecture's example, *G*/*C* is a star with a parallel edge, so
[[def:matching-number|ν]](*G*/*C*) = 1 and the bound gives ν(*G*) ≥ 1 + 2 = 3. In fact
ν(*G*) = 4: match $p$, $s$, $t$, $x$ to c1, c2, c3, c4. The bound is not always reached.

::: definition {#def:tight-cycle title="Tight cycle" defines="tight, tight cycle" source="algorithms/04 p25"}
If Lemma A holds with equality, we call $C$ **tight**.
:::

::: intuition
Equality means equality in the corollary: the maximum matchings of $G$ have exactly
$(\abs{V(C)} - 1)/2$ edges more than those of *G*/*C*. Then contracting $C$ loses nothing.
:::

The lecture's note: the corollary does not hold with equality in general. If it did, we would
have our algorithm for perfect matchings in general graphs: contract odd cycles, solve the
smaller graph, and lift with Lemma A. Not every $C$ is tight, and we have to deal with this
when contracting.

```graph id=a04-tight-cycle widget=figure
caption: Thick edges form a maximum matching. Panel "tight": ν(G) = 2, and G/C is a single edge, so 1 + 1 = 2. Panel "not tight": ν(G) = 3, and G/C is a star with 3 edges, so 1 + 1 = 2 < 3.
intent: Panel "not tight" from the lecture (algorithms/04 p25), the triangle with three pendant vertices. Panel "tight" is a new example. The vertex names are new.
layout: fixed
panel: tight
a @(1, 1.5); b @(0.4, 0.5); c @(1.6, 0.5); d @(1, 2.5)
a -- b [class=cycle]; b -- c [class="cycle matched"]; c -- a [class=cycle]; a -- d [class=matched]
panel: not tight
a @(1, 1.5); b @(0.4, 0.5); c @(1.6, 0.5); d @(1, 2.5); e @(-0.4, 0); f @(2.4, 0)
a -- b [class=cycle]; b -- c [class=cycle]; c -- a [class=cycle]
a -- d [class=matched]; b -- e [class=matched]; c -- f [class=matched]
```

In the panel "not tight", every edge of *G*/*C* ends at the contracted vertex, so one edge is
the most a matching can have there. Lemma A turns it into 2 edges of $G$, but $G$ has the
perfect matching *ad*, *be*, *cf* with 3.

::: pitfall
Contracting can lose matching edges. From a maximum matching of *G*/*C*, Lemma A gives a
matching of $G$, but not always a maximum one. That holds only when $C$ is tight.
:::

## Check yourself

:::: quiz {#q:a04-lemma-a-empty}
In the lecture's example above, take $M' = \emptyset$ in *G*/*C*. Lemma A gives a matching $M$
of $G$. How many edges does $M$ have?

- [ ] 0
- [x] 2
- [ ] 4

::: explanation
*G*/*C* has 6 vertices, all exposed by the empty matching. So $M$ leaves 6 of the 10 vertices
of $G$ exposed and covers 4: that is 2 edges. They are cycle edges, for example *c1c2* and
*c3c4*, with c5 exposed.
:::
::::

:::: quiz {#q:a04-tight-bound}
$C$ is a cycle with 7 vertices and ν(*G*/*C*) = 4. What does the corollary give?

- [ ] ν(*G*) = 7
- [x] ν(*G*) ≥ 7, with equality exactly when $C$ is tight
- [ ] ν(*G*) ≤ 7

::: explanation
The bound is 4 + (7 − 1)/2 = 7. It is only a lower bound. $C$ is tight exactly when it is
reached.
:::
::::

:::: quiz {#q:a04-odd-why}
Why does the edge *vw* of the opening figure not occur in the bipartite algorithm?

- [ ] Both ends of *vw* are exposed
- [x] Both ends are in *B*(*T*), so *vw* closes an odd cycle, and a bipartite graph has none
- [ ] One end of *vw* is the root

::: explanation
$v$ and $w$ are both at distance 4 from $r$. The two tree paths from $b$ and the edge *vw* form a
cycle with 2 + 2 + 1 = 5 edges.
:::
::::

## More

The lecture deals with cycles that are not tight on the next slides, with blossoms (04 p26):
odd cycles that the alternating tree itself finds, like the cycle through $b$ in the opening
figure.
