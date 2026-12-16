---
title: "The graph isomorphism problem"
course: algorithms
chapter: tree-isomorphism
order: 1
lectures: [a07]
goal: State the graph isomorphism problem, its variants, what is known about its complexity, and the three groups of algorithms for it.
needs: [theory/basics/isomorphism]
stage: taught
priority: nice
status: reviewed
---

The lecture shows four drawings of 3-regular graphs: each has 8 vertices and 12 edges, and
every vertex has 3 neighbours. Which of them are the same graph?

```graph id=a07-spot-isomorphic widget=figure
caption: Four drawings from the lecture. Are any two of them the same graph up to renaming the vertices?
intent: Transcription of slide 07 p5 ("Spot isomorphic graphs", after Martin Grohe), without labels. Each panel has the vertex ids of slide 6, hidden; the tests check that the four edge sets are equal.
layout: fixed
panel: Circle
1 [label=""] @(1.5, 1.3); 2 [label=""] @(2.07, 1.07); 3 [label=""] @(2.3, 0.5); 4 [label=""] @(2.07, -0.07)
5 [label=""] @(1.5, -0.3); 6 [label=""] @(0.93, -0.07); 7 [label=""] @(0.7, 0.5); 8 [label=""] @(0.93, 1.07)
1 -- 2 -- 3 -- 4 -- 5 -- 6 -- 7 -- 8 -- 1
1 -- 5; 2 -- 6; 3 -- 7; 4 -- 8
panel: Arch
2 [label=""] @(0.6, 1.1); 7 [label=""] @(1.5, 1.1); 4 [label=""] @(2.4, 1.1); 1 [label=""] @(0, 0.5)
5 [label=""] @(3, 0.5); 8 [label=""] @(0.6, -0.1); 3 [label=""] @(1.5, -0.1); 6 [label=""] @(2.4, -0.1)
1 -- 2; 1 -- 8; 1 -- 5 [bend=0.7]; 2 -- 3; 2 -- 6; 7 -- 8; 7 -- 3; 7 -- 6; 4 -- 8; 4 -- 3; 4 -- 5; 5 -- 6
panel: Ladder
1 [label=""] @(0, 0.5); 2 [label=""] @(1, 0.5); 3 [label=""] @(2, 0.5); 4 [label=""] @(3, 0.5)
5 [label=""] @(0, -0.5); 6 [label=""] @(1, -0.5); 7 [label=""] @(2, -0.5); 8 [label=""] @(3, -0.5)
1 -- 2 -- 3 -- 4; 5 -- 6 -- 7 -- 8; 1 -- 5; 2 -- 6; 3 -- 7; 4 -- 8
1 -- 8 [via="(-0.45, 0.95) (1.2, 1.15) (3.6, 0.1)"]; 5 -- 4 [via="(-0.6, 0.1) (1.8, 1.15) (3.45, 0.95)"]
panel: Tangle
8 [label=""] @(0, 1.2); 1 [label=""] @(1.6, 1.2); 6 [label=""] @(0.9, 1.05); 5 [label=""] @(3, 0.75)
3 [label=""] @(2, 0.6); 4 [label=""] @(2.4, 0.1); 2 [label=""] @(0, -0.2); 7 [label=""] @(1.6, -0.2)
8 -- 1; 8 -- 7; 8 -- 4; 1 -- 5; 1 -- 2; 6 -- 5; 6 -- 2; 6 -- 7; 3 -- 4; 3 -- 2; 3 -- 7; 4 -- 5
```

All four are the same graph: an 8-cycle with its four long diagonals, known as the Wagner
graph. Slide 6 of the lecture writes the names $1, \dots, 8$ on the vertices. With these
names, every drawing has the same 12 edges: the eight edges $12, 23, \dots, 78, 81$ around a
cycle, and the four edges $15, 26, 37, 48$ that join opposite vertices of that cycle. Below,
the vertices move and the edges stay.

```graph id=a07-spot-isomorphic-morph widget=stepper
caption: One graph, four drawings. The vertices slide from one drawing of slide 6 to the next; the 12 edges never change.
intent: From the lecture (slide 07 p6, the labelled version of p5). The animation is new: it shows that the labels of slide 6 are an isomorphism between any two of the drawings. Slide order: Circle, Arch, Ladder, Tangle. In the slides the Ladder drawing joins 1–8 and 4–5 by long arcs; here too. In the Tangle step those two edges pass through their midpoints, so they are straight.
layout: fixed
1 @(1.5, 1.3); 2 @(2.07, 1.07); 3 @(2.3, 0.5); 4 @(2.07, -0.07)
5 @(1.5, -0.3); 6 @(0.93, -0.07); 7 @(0.7, 0.5); 8 @(0.93, 1.07)
1 -- 2; 2 -- 3; 3 -- 4; 4 -- 5; 5 -- 6; 6 -- 7; 7 -- 8; 8 -- 1
1 -- 5; 2 -- 6; 3 -- 7; 4 -- 8
mark cycle: 1--2 2--3 3--4 4--5 5--6 6--7 7--8 8--1
mark chords: 1--5 2--6 3--7 4--8
step: Circle: the cycle 1, 2, …, 8 and the four chords that join opposite vertices.
class bold: 1--5 2--6 3--7 4--8
step: Arch: the vertices move, the edges stay. The chord 15 is the arc on top.
2 @(0.6, 1.1); 7 @(1.5, 1.1); 4 @(2.4, 1.1); 1 @(0, 0.5)
5 @(3, 0.5); 8 @(0.6, -0.1); 3 @(1.5, -0.1); 6 @(2.4, -0.1)
set 1--5 [bend=0.7]
step: Ladder: two rows of four, and the cycle closes by the two long arcs 81 and 45.
1 @(0, 0.5); 2 @(1, 0.5); 3 @(2, 0.5); 4 @(3, 0.5)
5 @(0, -0.5); 6 @(1, -0.5); 7 @(2, -0.5); 8 @(3, -0.5)
set 1--5 [bend=0]
set 8--1 [via="(3.6, 0.1) (1.2, 1.15) (-0.45, 0.95)"]
set 4--5 [via="(3.45, 0.95) (1.8, 1.15) (-0.6, 0.1)"]
step: Tangle: the same 12 edges again.
8 @(0, 1.2); 1 @(1.6, 1.2); 6 @(0.9, 1.05); 5 @(3, 0.75)
3 @(2, 0.6); 4 @(2.4, 0.1); 2 @(0, -0.2); 7 @(1.6, -0.2)
set 8--1 [via="(0.8, 1.2)"]
set 4--5 [via="(2.7, 0.425)"]
```

In every step the [[fig:a07-spot-isomorphic-morph#cycle|eight cycle edges]] and the
[[fig:a07-spot-isomorphic-morph#chords|four chords]] are the same pairs of names. Take any
two drawings. Send the vertex labelled $i$ in the first to the vertex labelled $i$ in the
second, for every $i$. This map is an isomorphism. The pictures look different, but the graphs
are the same.

## The problem

Deciding this for any two graphs is the graph isomorphism problem, GI for short.

::: definition {#def:graph-isomorphism-problem title="Graph isomorphism problem (GI)" defines="graph isomorphism problem, GI" source="algorithms/07 p7–8"}
**Graph isomorphism (GI).** Given two graphs $G$ and $H$, decide whether $G$ and $H$ are
[[def:isomorphism|isomorphic]].
:::

::: intuition
Two graphs are given as lists of vertices and edges. Is there a way to rename the vertices of
the first so that it has exactly the edges of the second?
:::

The problem comes up in many places. In chemistry, a molecule is a graph, and finding a
compound in a database means finding an isomorphic graph. The lecture lists more applications,
from circuit design to compilers; see [More](#more).

## Variants

The lecture names three variants:

- **labelled graph isomorphism**: the vertices carry labels, and the renaming must send each
  vertex to a vertex with the same label;
- **subgraph isomorphism**: given graphs $G$ and $H$, is $H$ isomorphic to a subgraph of $G$?
  In words: find one graph inside another;
- **maximum common subgraph isomorphism**: find a largest graph that is isomorphic to a
  subgraph of $G$ and to a subgraph of $H$.

The second one is hard.

::: theorem {#thm:subgraph-isomorphism-np-complete title="Subgraph isomorphism is NP-complete" source="algorithms/07 p4"}
Subgraph isomorphism, finding one graph in another, is NP-complete. Here both graphs $G$ and
$H$ are part of the input.
:::

::: intuition
Asking whether one graph appears inside another is as hard as any problem in NP. This needs
$H$ to be part of the input: for one fixed $H$, trying every placement is polynomial.
:::

```graph id=a07-subgraph-copy widget=figure
caption: Subgraph isomorphism: the 4-cycle $H$ appears in the graph $G$ of the opening, on the thick edges 12, 26, 65, 51.
intent: New figure (slide 07 p4 has none). $G$ is the Circle drawing of slide 6; the copy of $H$ maps p, q, r, s to 1, 2, 6, 5.
layout: fixed
panel: $H$
p @(0, 1); q @(1, 1); r @(1, 0); s @(0, 0)
p -- q -- r -- s -- p [class=bold]
panel: $G$
1 @(1.5, 1.3); 2 @(2.07, 1.07); 3 @(2.3, 0.5); 4 @(2.07, -0.07)
5 @(1.5, -0.3); 6 @(0.93, -0.07); 7 @(0.7, 0.5); 8 @(0.93, 1.07)
1 -- 2 [class=bold]; 2 -- 3; 3 -- 4; 4 -- 5; 5 -- 6 [class=bold]; 6 -- 7; 7 -- 8; 8 -- 1
1 -- 5 [class=bold]; 2 -- 6 [class=bold]; 3 -- 7; 4 -- 8
class highlight: 1 2 6 5
```

The lecture states this without proof.

## How hard is GI?

People have studied GI since the 1950s, first in chemistry. It is in NP: a bijection $f$ is a
certificate, and we can check it edge by edge. But nobody knows whether GI is NP-complete. It
was listed as open by Karp (1972) and by Garey and Johnson (1979). GI is one of only a few
natural problems with this property.

A problem is in co-NP when every "no" instance has a short certificate that can be checked
fast; for GI, that would be a short proof that $G$ and $H$ are not isomorphic. GI is in
co-AM: for the "no" instances ($G$ and $H$ not isomorphic) such a proof exists if the checker
may flip random coins, ask the prover one question, and be wrong with small probability.

::: theorem {#thm:gi-complexity-status title="Complexity status of GI" source="algorithms/07 p7"}
1. GI belongs to NP.
2. GI is not known to be NP-complete.
3. GI is almost in co-NP: more precisely, it is in co-AM, and co-AM coincides with co-NP under
   some assumptions.
4. (Babai 2015) GI can be solved in quasipolynomial time $2^{O((\log n)^c)}$ for some constant
   $c$. This algorithm is impractical.
:::

::: intuition
GI sits in an unusual place: in NP, probably not NP-complete, and with an algorithm that is
almost polynomial. In practice it can be solved fairly well.
:::

The lecture states these results without proof; for the first it says "easy to show".

Quasipolynomial means: with $c = 1$ the bound $2^{O(\log n)}$ would be a polynomial. Babai's
bound has a constant $c > 1$. It grows faster than every polynomial, but much slower than
$2^n$.

For many graph classes GI is solvable in polynomial time.

::: theorem {#thm:gi-polynomial-classes title="Classes where GI is solvable in polynomial time" source="algorithms/07 p8"}
GI is solvable in polynomial time on trees, planar graphs (in LOGSPACE), interval graphs,
permutation graphs, graphs of bounded treewidth, graphs of bounded genus and graphs of bounded
degree, among others.
:::

::: intuition
When the graphs have a special structure, we can use it to compare them fast. Trees are the
first example of this chapter.
:::

The lecture states this without proof. LOGSPACE means: solvable with memory of size
$O(\log n)$ besides the input.

## Three groups of algorithms

Algorithms for GI fall into three basic groups:

- **graph theoretic**: they exploit graph-theoretic properties of various graph classes.
  Example: the algorithms for trees in this chapter.
- **group theoretic**: they exploit properties of the automorphism groups. An automorphism of
  a graph is an isomorphism from the graph to itself; together they form a group. The lecture
  gives no algorithm of this group.
- **combinatorial**: simple and generic algorithms that do not depend on the properties of
  graph classes. These are the ones used in practice. Example: colour refinement, later in
  this lecture.

::: pitfall
GI and subgraph isomorphism are different problems. Subgraph isomorphism is NP-complete. For GI
this is not known.
:::

::: pitfall
Babai's algorithm is quasipolynomial, not polynomial: the exponent of 2 is a power
$(\log n)^c$ with $c > 1$. So GI is not known to be in P.
:::

## Check yourself

:::: quiz {#q:a07-gi-status}
Which of these statements about GI are known to be true?

- [x] GI belongs to NP.
- [ ] GI is NP-complete.
- [ ] GI can be solved in polynomial time.
- [x] GI can be solved in time $2^{O((\log n)^c)}$ for some constant $c$.
- [x] GI can be solved in polynomial time on trees.

::: explanation
GI is in NP, and Babai's algorithm (2015) runs in quasipolynomial time $2^{O((\log n)^c)}$, with a constant $c > 1$. On
trees, planar graphs and several other classes GI is polynomial. Whether GI is NP-complete,
and whether it is in P, is open.
:::
::::

:::: quiz {#q:a07-gi-vs-subgraph}
Which problem is known to be NP-complete?

- [ ] Graph isomorphism: are $G$ and $H$ isomorphic?
- [x] Subgraph isomorphism: does $G$ contain a copy of $H$?
- [ ] Both.
- [ ] Neither.

::: explanation
The lecture states that subgraph isomorphism is NP-complete. For graph isomorphism this is an
open problem: it is in NP but not known to be NP-complete.
:::
::::

## More

Applications listed in the lecture: in chemistry, identifying a compound in a database,
generating molecular graphs and computer synthesis; the "layout versus schematic" step of
electric circuit design; fingerprint, retina and face scanners; in computer science,
zero-knowledge proofs in cryptography, equality of languages in automata theory, parallel
processing, verification and compiler optimisations.

Later in this lecture, the colour-refinement chapter covers the combinatorial algorithms:
colour refinement, Weisfeiler–Lehman and individualisation refinement. Most practical tools,
such as Nauty, use individualisation refinement.

Why GI is not expected to be NP-complete (not on the slides): if it were, then, because GI is
in co-AM, the polynomial hierarchy would collapse to its second level.

Subgraph isomorphism with one fixed graph $H$ on $k$ vertices is solvable in time
$O(n^k)$: try every placement of the $k$ vertices.

The slide on the complexity status cites Garey and "Jonson" (1979); the book is by Garey and
Johnson.
