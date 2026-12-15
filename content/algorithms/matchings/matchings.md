---
title: Maximum and perfect matchings
course: algorithms
chapter: matchings
order: 1
lectures: [a04]
goal: Say which vertices a matching covers and which it leaves exposed, when a matching is perfect, and what ν(G) means.
needs: [algorithms/flows/matchings-as-flows]
stage: taught
priority: must
status: reviewed
---

The lecture drew this graph with four thick edges. No two thick edges touch the same vertex.
Two vertices, $a$ and $i$, have no thick edge at all. Can we choose edges so that no vertex is
left out?

```graph id=a04-matching-example widget=figure
caption: The lecture's graph with a matching of four thick edges. The ringed vertices $a$ and $i$ lie on no thick edge.
intent: From the lecture (algorithms/04 p3), same vertex names and matching (the red edges bc, de, fh, gj). The ring on a and i is new.
layout: fixed
a @(0, 3) [class=current]; d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0) [class=current]
a -- d; a -- b; d -- g; b -- d; d -- e [class=matched]; d -- h; b -- e; b -- c [class=matched]
c -- e; e -- f; e -- h; f -- h [class=matched]; g -- h; g -- j [class=matched]; h -- j; h -- i; i -- j
mark M: b--c d--e f--h g--j
mark exposed: a i
```

The thick edges form a [[def:matching|matching]] $M$: a set of edges where no two share a
vertex. Each vertex has at most one partner. [[fig:a04-matching-example#exposed|$a$ and $i$]]
have no partner. We call them $M$-exposed. A matching that leaves no vertex exposed is
perfect. This graph has one, as we see below.

## Covered and exposed vertices

::: definition {#def:perfect-matching title="Covered and exposed vertices, perfect matching" defines="covers, M-covered, M-exposed, exposed vertex, perfect matching" source="algorithms/04 p2"}
A matching $M$ **covers** a vertex $v \in V$ if some edge of $M$ is incident with $v$ (and we
call such a vertex **$M$-covered**). Vertices not covered by $M$ are called **$M$-exposed**.

A **perfect matching** is a matching which covers all vertices.
:::

::: intuition
A vertex is covered when it sits at the end of a matching edge: it has a partner. It is exposed
when it has none. A perfect matching gives every vertex a partner.
:::

The stepper goes through the words on the lecture's graph. First the lecture's matching, then a
second matching with five edges.

```graph id=a04-covered-exposed widget=stepper
caption: Covered and exposed vertices on the lecture's graph, then a perfect matching.
intent: New figure on the lecture's graph (algorithms/04 p3). Steps 1 to 3 use the lecture's matching; the perfect matching ab, ce, dg, fh, ij in step 4 is new.
layout: fixed
a @(0, 3); d @(1.85, 3); g @(3.5, 3)
b @(0, 1.6); e @(1.8, 1.6); h @(3.6, 1.55); j @(5.4, 1.45)
c @(0, 0); f @(1.8, 0); i @(3.45, 0)
a -- d; a -- b; d -- g; b -- d; d -- e; d -- h; b -- e; b -- c
c -- e; e -- f; e -- h; f -- h; g -- h; g -- j; h -- j; h -- i; i -- j
mark M: b--c d--e f--h g--j
mark covered: b c d e f h g j
mark exposed: a i
mark perfect: a--b c--e d--g f--h i--j
step: The lecture's matching $M$: four thick edges, no two with a common vertex.
class matched: b--c d--e f--h g--j
step: $M$ covers the two ends of each thick edge: 8 filled vertices.
class visited: b c d e f h g j
step: $a$ and $i$ are $M$-exposed (ringed): 10 − 8 = 2 vertices.
class current: a i
step: Another matching: $ab$, $ce$, $dg$, $fh$, $ij$. It covers all 10 vertices, so it is perfect.
unclass matched: b--c d--e g--j
unclass current: a i
class matched: a--b c--e d--g i--j
class visited: a i
```

In step 2, every edge of [[fig:a04-covered-exposed#M|the matching $M$]] covers its two ends.
That gives [[fig:a04-covered-exposed#covered|8 covered vertices]]. In step 3 the other
[[fig:a04-covered-exposed#exposed|2 vertices]] are exposed. In step 4,
[[fig:a04-covered-exposed#perfect|five edges]] cover all ten vertices.

## Counting covered vertices

::: observation {#obs:matching-covered-count title="Covered and exposed vertices of a matching" source="algorithms/04 p2"}
For a matching $M$ there are

- $2\abs{M}$ vertices which are $M$-covered,
- $\abs{V} - 2\abs{M}$ vertices which are $M$-exposed.
:::

::: intuition
Each edge of $M$ covers its two ends. No vertex is counted twice, because no two edges of $M$
share a vertex. All other vertices are exposed. Here: 4 edges cover 8 vertices, and 10 − 8 = 2
are exposed.
:::

The lecture states this without proof.

So a perfect matching has exactly half as many edges as the graph has vertices. On the
lecture's graph: 5 edges for 10 vertices.

## The size of a maximum matching

A [[def:matching|maximum matching]] is a matching of the largest size. Its size gets a name.

::: definition {#def:matching-number title="The number ν(G)" defines="nu, ν(G), matching number" source="algorithms/04 p2"}
$\nu(G)$ – the cardinality of a maximum matching of $G$.
:::

::: intuition
$\nu(G)$, read "nu of $G$", is the largest number of edges a matching of $G$ can have.
:::

On the lecture's graph, $\nu(G) = 5$. Step 4 above gives a matching with five edges. No matching
has more: [[obs:matching-covered-count|by the count above]], a matching covers twice as many
vertices as it has edges, and there are only ten vertices.

With an odd number of vertices, a matching always leaves an odd number exposed, so at least one.
Such a graph has no perfect matching. The smallest example is a path on 3 vertices.

```graph id=a04-odd-path widget=figure
caption: A path on 3 vertices. The thick edge $pq$ is a maximum matching: the other edge $qr$ shares $q$ with it. The ringed vertex $r$ is exposed, so this maximum matching is not perfect, and $\nu = 1$.
intent: New figure. A maximum matching that is not perfect, on an odd number of vertices.
layout: fixed
p @(0, 0); q @(1, 0); r @(2, 0) [class=current]
p -- q [class=matched]; q -- r
```

::: pitfall
A perfect matching is always maximum. A maximum matching need not be perfect: a graph with
an odd number of vertices has maximum matchings, but no perfect one.
:::

::: pitfall
Count exposed vertices as the number of vertices minus **twice** the number of matching edges.
Each edge covers two vertices, not one.
:::

## The dancing problem

::: example {#ex:dancing-problem title="Dancing problem" source="algorithms/04 p4"}
A ball, attended by $n$ male students and $n$ female students. Each man knows exactly $k$
women. Each woman knows exactly $k$ men. Acquaintances are mutual.

Is it possible to arrange a dance such that each woman dances with a different man she knows?
:::

The slides ask this question and leave it open. No later slide of this lecture answers it.

Draw a vertex for each student and an edge for each pair who know each other. Every edge joins a
man and a woman. A dance pairs every woman with a man she knows, and no man dances twice. So it is
a matching that covers all $n$ women. It has $n$ edges, so it also covers all $n$ men: it is a
perfect matching. The exercise below is one such ball, with $n = 4$ and $k = 3$.

The lecture also lists applications of matchings, in chemistry and elsewhere. They are under
"More" at the end of the page.

## Check yourself

```graph id=a04-ex-dance widget=exercise
task: select-edges
prompt: A ball with 4 men $m_1, \dots, m_4$ and 4 women $w_1, \dots, w_4$. An edge means the two know each other. Arrange the dance: select a perfect matching.
check: is-perfect-matching
hint: $m_1$ does not know $w_1$. Try pairing $m_1$ with $w_2$, $m_2$ with $w_3$, $m_3$ with $w_4$, and $m_4$ back with $w_1$.
solution: For example $m_1 w_2$, $m_2 w_3$, $m_3 w_4$, $m_4 w_1$. These 4 edges share no vertex and cover all 8 students.
layout: fixed
m1 @(0, 1.3); m2 @(1, 1.3); m3 @(2, 1.3); m4 @(3, 1.3)
w1 @(0, 0); w2 @(1, 0); w3 @(2, 0); w4 @(3, 0)
m1 -- w2; m1 -- w3; m1 -- w4; m2 -- w1; m2 -- w3; m2 -- w4
m3 -- w1; m3 -- w2; m3 -- w4; m4 -- w1; m4 -- w2; m4 -- w3
```

:::: quiz {#q:a04-exposed-count}
A graph has 10 vertices. A matching $M$ in it has 3 edges. How many vertices are $M$-exposed?

- [ ] 7
- [x] 4
- [ ] 6

::: explanation
The 3 edges cover $2 \cdot 3 = 6$ vertices, and no vertex twice. The other $10 - 6 = 4$ are
exposed. The answer 7 forgets that each edge covers two vertices. The answer 6 is the number of
covered vertices, not exposed ones.
:::
::::

:::: quiz {#q:a04-odd-perfect}
A graph has 7 vertices. Which statement is true?

- [ ] It has a perfect matching with 3 edges.
- [x] It has no perfect matching.
- [ ] Its maximum matchings are perfect.

::: explanation
A matching $M$ leaves $7 - 2\abs{M}$ vertices exposed. This number is odd, so it is never 0.
So no matching covers all 7 vertices.
:::
::::

## More

**Applications from the lecture.** The slides name these applications without details. The
plain explanations in brackets are added here; the slides do not show how each problem becomes
a matching problem, except for Kekulé structures.

- **Kekulé structures (general graphs).** A Kekulé structure of an aromatic compound (a
  molecule built from rings of carbon atoms, such as naphthalene) consists of a perfect matching
  of its carbon skeleton (the graph whose vertices are the carbon atoms and whose edges are the
  bonds between them). It shows the locations of double bonds in the chemical structure: the
  matching edges are the double bonds.
- **Hosoya index (general graphs).** The Hosoya index is the number of non-empty matchings plus
  one: count every matching of the graph, the empty one too. It is used in computational
  chemistry and mathematical chemistry investigations for organic compounds.
- **Graduation problem (bipartite graphs).** The graduation problem is about choosing a minimum
  set of classes from given requirements for graduation. The slides do not say where the
  matching sits.
- **Hitchcock transportation problem (bipartite graphs).** It involves bipartite matching as a
  sub-problem. (The problem: ship goods from several sources to several destinations at least
  total cost.)
- **Subtree isomorphism (bipartite graphs).** It involves bipartite matching as a sub-problem.
  (The problem: does one tree appear as a subtree of another?)

The lecture shows naphthalene: its carbon skeleton has ten vertices and three perfect
matchings. They are its three Kekulé structures.

```graph id=a04-naphthalene widget=figure
caption: The carbon skeleton of naphthalene, three times. In each copy the thick edges form a perfect matching: the double bonds of one Kekulé structure. These three are all the perfect matchings.
intent: From the lecture (algorithms/04 p6), the three Kekulé structures of naphthalene in the lecture's order. Vertex names are new.
layout: fixed
panel: structure 1
a @(0, 1); u @(0.87, 0.5); v @(0.87, -0.5); b @(0, -1); c @(-0.87, -0.5); d @(-0.87, 0.5)
e @(1.73, 1); f @(2.6, 0.5); g @(2.6, -0.5); h @(1.73, -1)
a -- u [class=matched]; u -- v; v -- b [class=matched]; b -- c; c -- d [class=matched]; d -- a
u -- e; e -- f [class=matched]; f -- g; g -- h [class=matched]; h -- v
panel: structure 2
a @(0, 1); u @(0.87, 0.5); v @(0.87, -0.5); b @(0, -1); c @(-0.87, -0.5); d @(-0.87, 0.5)
e @(1.73, 1); f @(2.6, 0.5); g @(2.6, -0.5); h @(1.73, -1)
a -- u; u -- v [class=matched]; v -- b; b -- c [class=matched]; c -- d; d -- a [class=matched]
u -- e; e -- f [class=matched]; f -- g; g -- h [class=matched]; h -- v
panel: structure 3
a @(0, 1); u @(0.87, 0.5); v @(0.87, -0.5); b @(0, -1); c @(-0.87, -0.5); d @(-0.87, 0.5)
e @(1.73, 1); f @(2.6, 0.5); g @(2.6, -0.5); h @(1.73, -1)
a -- u; u -- v; v -- b; b -- c [class=matched]; c -- d; d -- a [class=matched]
u -- e [class=matched]; e -- f; f -- g [class=matched]; g -- h; h -- v [class=matched]
```
