---
title: "The centre of a tree"
course: algorithms
chapter: tree-isomorphism
order: 4
lectures: [a07]
goal: Define eccentricity and centre, state Jordan's theorem and Lemma F, and find the centre of a tree by removing leaves.
needs: [algorithms/tree-isomorphism/ahu]
stage: taught
priority: nice
long: true # definition, two stated results, FindCentre with its correctness, its complexity and the second method on one page
status: reviewed
---

AHU needs a root, but an ordinary tree has none. The lecture's choice is a vertex "in the
middle". Which vertex of this tree is in the middle?

```graph id=a07-centre-tree widget=figure
caption: A tree with 8 vertices. The longest path runs from $a$ to $f$ and has 5 edges.
intent: New figure, the running example of this page (the slides draw no tree for the centre).
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
```

From $c$, every vertex is at most 3 edges away. The same holds for $d$. Every other vertex has
a vertex at distance 4 or 5. So $c$ and $d$ are the middle: they form the centre.

## Eccentricity and centre

::: definition {#def:graph-centre title="Eccentricity, central vertex, centre" defines="eccentricity, central vertex, centre" source="algorithms/07 p23"}
The **eccentricity** of a vertex $v$ in a graph $G$, denoted $\operatorname{ecc}(v)$, is the
distance from $v$ to a vertex farthest from $v$.

A **central vertex** of a graph $G$ is a vertex of minimum eccentricity.

The **centre** of $G$ is the subgraph induced by the central vertices.
:::

::: intuition
The eccentricity of a vertex is how far you must walk from it in the worst case. Central
vertices are those where this worst case is smallest. The centre is these vertices with the
edges between them.
:::

The size of the centre of a graph $G$ can be anything from 1 to the number of its vertices.
In the cycle $C_6$, every vertex has eccentricity 3, so every vertex is central.

```graph id=a07-centre-ecc widget=figure
caption: Each vertex is labelled with its eccentricity; central vertices are ringed. In the tree the centre is the edge between the two vertices with 3. In $C_6$ all 6 vertices have 3, and the centre is all of $C_6$.
intent: New figure. The first panel is a07-centre-tree with eccentricities as labels; the second shows the slide's remark (07 p23) that a centre can be as large as the whole graph.
layout: fixed
panel: The tree
a [label=5] @(0, 0.8); b [label=4] @(1, 0.8); c [label=3] @(2, 0.8); d [label=3] @(3, 0.8); e [label=4] @(4, 0.8); f [label=5] @(5, 0.8); g [label=4] @(2, 0); h [label=4] @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
class highlight: c d c--d
panel: $C_6$
p [label=3] @(0.5, 0.8); q [label=3] @(1.5, 0.8); r [label=3] @(2, 0.4); s [label=3] @(1.5, 0); t [label=3] @(0.5, 0); u [label=3] @(0, 0.4)
p -- q; q -- r; r -- s; s -- t; t -- u; u -- p
class highlight: p q r s t u p--q q--r r--s s--t t--u u--p
```

## Jordan's theorem

In trees the situation is simpler.

::: theorem {#thm:jordan-centre title="Jordan, 1869" source="algorithms/07 p23"}
The centre of a tree $T$ is either a single vertex, or two vertices joined by an edge.
:::

::: intuition
A tree has one middle, like a path: a single vertex when the longest path has an even number
of edges, an edge when it has an odd number.
:::

The lecture states this without proof.

```graph id=a07-centre-paths widget=figure
caption: Paths labelled with eccentricities. $P_5$ has one central vertex, with 2. $P_6$ has two, with 3, joined by an edge.
intent: New figure: the two cases of Jordan's theorem on the smallest examples.
layout: fixed
panel: $P_5$
p1 [label=4] @(0, 0); p2 [label=3] @(1, 0); p3 [label=2] @(2, 0); p4 [label=3] @(3, 0); p5 [label=4] @(4, 0)
p1 -- p2; p2 -- p3; p3 -- p4; p4 -- p5
class highlight: p3
panel: $P_6$
q1 [label=5] @(0, 0); q2 [label=4] @(1, 0); q3 [label=3] @(2, 0); q4 [label=3] @(3, 0); q5 [label=4] @(4, 0); q6 [label=5] @(5, 0)
q1 -- q2; q2 -- q3; q3 -- q4; q4 -- q5; q5 -- q6
class highlight: q3 q4 q3--q4
```

## Lemma F

Three facts about eccentricities in a tree. FindCentre below rests on them.

<!-- SOURCE UNCLEAR: resources/graph-algorithms/07-isomorphism.pdf p.25 — the relation sign in "deg(v)2" is missing in the PDF; read as ≥, the only reading under which the item is true (a central vertex of a tree with at least three vertices is not a leaf). -->

::: lemma {#lem:centre-lemma-f title="Lemma F" source="algorithms/07 p25"}
Let $T$ be a tree with at least three vertices. Then

- if $v$ is a leaf, and $\{u, v\} \in E(T)$, then $\operatorname{ecc}(u) = \operatorname{ecc}(v) - 1$;
- if $v$ is a central vertex of $T$, then $\deg(v) \ge 2$;
- the vertex of a maximum eccentricity is a leaf.
:::

::: intuition
Stepping from a leaf to its neighbour brings you one step closer to everything else. Central
vertices are never leaves, and the vertices farthest out are always leaves.
:::

The lecture states this without proof.

```graph id=a07-centre-lemma-f widget=figure
caption: The tree, labelled with eccentricities. The leaf with 5 at the left end has the neighbour with 4. The ringed central vertices have degree 3. The two vertices with the maximum 5 are leaves.
intent: New figure: the three items of Lemma F on a07-centre-tree.
layout: fixed
a [label=5] @(0, 0.8); b [label=4] @(1, 0.8); c [label=3] @(2, 0.8); d [label=3] @(3, 0.8); e [label=4] @(4, 0.8); f [label=5] @(5, 0.8); g [label=4] @(2, 0); h [label=4] @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
class highlight: c d
class bold: a f
class path: a--b
```

## FindCentre

Remove all leaves at once, and repeat until at most two vertices are left.

::: algorithm {#alg:find-centre title="FindCentre" source="algorithms/07 p25"}
<!-- The slide names the parameter G and uses T in the body; T is used here. -->
```pseudo
FindCentre(T)
while |V(T)| > 2 do
    foreach leaf v of T do
        T ← T \ v                  // @remove
return V(T)                      // @return
```
:::

::: intuition
Peel the tree like an onion: in each round, cut off all its current leaves. The one or two
vertices that are left are the centre.
:::

Each round removes the leaves the tree has at the start of the round. A vertex that becomes
a leaf during the round waits for the next round.

```graph id=a07-find-centre-player widget=player
caption: FindCentre on the tree. Round 1 removes $a$, $f$, $g$, $h$; round 2 removes $b$, $e$; the centre $c$, $d$ is left.
intent: The find-centre player on a07-centre-tree.
algo: find-centre
show: state
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
```

By hand, write one line per round:

| round | leaves removed | vertices left |
|---|---|---|
| 1 | $a$, $f$, $g$, $h$ | $b$, $c$, $d$, $e$ |
| 2 | $b$, $e$ | $c$, $d$ |

Two vertices are left, so the loop stops and returns $c$, $d$.

## Why FindCentre is correct

The slide says only "by Lemma F". The argument filled in below is our remark. The key fact:
one round keeps the centre, because it lowers every remaining eccentricity by exactly 1.

```graph id=a07-centre-peel widget=stepper
caption: The labels are eccentricities. Each round removes the leaves, and every remaining label drops by 1; the ringed vertices stay central.
intent: New figure: the correctness argument on a07-centre-tree. Labels are eccentricities in the current tree.
layout: fixed
a [label=5] @(0, 0.8); b [label=4] @(1, 0.8); c [label=3] @(2, 0.8); d [label=3] @(3, 0.8); e [label=4] @(4, 0.8); f [label=5] @(5, 0.8); g [label=4] @(2, 0); h [label=4] @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
class highlight: c d
step: The tree: the minimum 3 is at the ringed central vertices.
class bold: a f g h
step: Round 1 removes the four leaves; the labels 4, 3, 3, 4 drop to 3, 2, 2, 3.
unclass bold: a f g h
class muted: a f g h a--b e--f c--g d--h
set b [label=3]
set c [label=2]
set d [label=2]
set e [label=3]
step: Round 2 removes the two new leaves; the two vertices left have 1 each.
class muted: b e b--c d--e
set c [label=1]
set d [label=1]
```

Let $T$ have at least three vertices, and let $T'$ be $T$ without its leaves.

- **$T'$ is a tree with the same distances.** An inner vertex of a path has degree at least 2,
  so the path between two vertices of $T'$ uses no leaf. It stays in $T'$.
- **Farthest vertices are leaves.** Let $x$ be farthest from $u$. If $x$ had a second neighbour,
  off the path from $u$, that neighbour would be farther. This is the reason behind Lemma F,
  third item.
- **Eccentricity drops by 1.** Let $u$ be in $T'$. No vertex of $T'$ is a leaf of $T$, so by
  the previous item none is farthest from $u$ in $T$: each is at distance at most
  $\operatorname{ecc}(u) - 1$. A farthest leaf $w$ has its only neighbour on the path from $u$,
  at distance one less. That neighbour is not a leaf of $T$, because $T$ has at least three
  vertices, so it is in $T'$.
- **The centre stays.** By Lemma F, second item, no central vertex is a leaf, so all of them
  are in $T'$. All eccentricities drop by 1, so the same vertices have the minimum. Applying
  this round by round, every tree the loop sees has the same central vertices.
- **The end.** With 1 or 2 vertices left, every vertex is central. So the vertices returned are
  the centre of the tree we started with.

## Running time

In each iteration of the while loop we remove at least two vertices, because every tree with at least
two vertices has at least two leaves. So there is a linear number of iterations. The core issue
is to find the leaves efficiently:

- with priority queues: $O(n \log n)$;
- a smarter way, maintaining the list of leaves: $O(n)$.

Our remark on the list: keep the degree of each vertex. When a leaf is removed, lower the
degree of its neighbour; if it drops to 1, the neighbour joins the list for the next round.

## Another linear-time algorithm

The lecture gives a second method, without proof:

```pseudo
choose a vertex u
find the vertex v farthest away from u
find the vertex w farthest away from v
the centre of T is the centre of the v − w path
```

```graph id=a07-centre-farthest widget=stepper
caption: The farthest-vertex method on the tree. The path between the two far ends has 6 vertices, and its two middle vertices are the centre.
intent: New figure: the method of slide 07 p26 on a07-centre-tree, starting from g.
layout: fixed
a @(0, 0.8); b @(1, 0.8); c @(2, 0.8); d @(3, 0.8); e @(4, 0.8); f @(5, 0.8); g @(2, 0); h @(3, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; c -- g; d -- h
step: Choose u = g.
class source: g
step: The vertex farthest from g is f, at distance 4: this is v.
class current: f
step: The vertex farthest from f is a, at distance 5: this is w.
class current: a
step: The path from f to a has 6 vertices; its middle c, d is the centre.
class path: a--b b--c c--d d--e e--f
class highlight: c d
```

Here $u$ is $g$, $v$ is $f$ and $w$ is $a$. Each search is one breadth-first search, so the
method runs in linear time.

::: pitfall
Remove only the leaves present at the start of a round. If you also remove a vertex that
became a leaf during the round, you can peel past the centre. In the tree, $b$ becomes a leaf
in round 1, but it goes only in round 2.
:::

::: pitfall
Stop at two vertices, not at one. When two vertices are left, both are leaves, but they are
the centre: an edge, as Jordan's theorem allows.
:::

## Check yourself

:::: quiz {#q:a07-centre-path}
FindCentre runs on the path $P_7$ with 7 vertices. How many rounds does it take, and what
does it return?

- [ ] 2 rounds, the middle edge.
- [x] 3 rounds, the middle vertex.
- [ ] 3 rounds, the middle edge.
- [ ] 4 rounds, the middle vertex.

::: explanation
Each round removes the two ends: 7 vertices, then 5, 3, 1. After 3 rounds one vertex is
left, and the loop stops. It is the middle vertex, with eccentricity 3.
:::
::::

:::: quiz {#q:a07-centre-star}
What is the centre of the star $K_{1,5}$, a vertex joined to 5 leaves?

- [x] The vertex in the middle, with eccentricity 1.
- [ ] All 6 vertices.
- [ ] Two adjacent vertices.

::: explanation
The middle vertex is at distance 1 from every leaf. A leaf is at distance 2 from the other
leaves. So only the middle has the minimum eccentricity 1. FindCentre removes the 5 leaves in
one round.
:::
::::

## More

With the centre, an unrooted tree gets a root, and AHU can compare two trees. When the centre
is an edge, there are two candidate roots; the next page handles both cases.
