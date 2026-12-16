---
title: From perfect to maximum matchings
course: algorithms
chapter: matchings
order: 8
lectures: [a04]
goal: State the Tutte–Berge formula, find a maximum matching by repeating PERFECTBLOSSOM, and prove the result maximum with the formula.
needs: [algorithms/matchings/edmonds-blossom]
stage: taught
priority: must
status: reviewed
---

This graph has nine vertices. The three thick edges form a matching, and $r$, $u$, $w$ are
exposed. With nine vertices, one vertex always stays exposed. But can a matching have four edges?

```graph id=a04-mm-opening widget=figure
caption: Thick edges are in $M$. The ringed vertices $r$, $u$ and $w$ are exposed. The muted vertex $a$ is the only connection between r, {b, f, g}, u, w and {x, y}.
intent: New figure, not in the lecture: an input for the maximum matching algorithm of algorithms/04 p35. It is graph 2 of the page on Edmonds' algorithm with three more vertices w, x, y.
layout: fixed
r @(0, 0.65) [class=current]; a @(0.95, 0.65) [class=muted]; b @(1.9, 0.65); f @(2.8, 1.15); g @(2.8, 0.15)
u @(1.9, 1.4) [class=current]; w @(0.95, -0.1) [class=current]; x @(0.95, 1.4); y @(0, 1.4)
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; a -- u; a -- w; a -- x; x -- y [class=matched]
mark a: a
mark odd: r b f g u w b--f f--g b--g
mark even: x y x--y
```

No. Delete [[fig:a04-mm-opening#a|$a$]]. Five pieces remain, and
[[fig:a04-mm-opening#odd|four of them]] have an odd number of vertices. In an odd piece, some
vertex finds no partner inside. Its only other possible partner is $a$, and $a$ helps only one
piece. So every matching leaves at least three vertices exposed.

## The Tutte–Berge formula

::: theorem {#thm:tutte-berge title="Tutte–Berge Formula" defines="oc(G), Tutte–Berge formula" source="algorithms/04 p13"}
The following holds for each graph $G$:

$$\nu(G) = \min\set{\tfrac12\left(\abs{V} - \mathrm{oc}(G \setminus A) + \abs{A}\right) \mid A \subseteq V}$$

- $G \setminus A$ – graph obtained from $G$ by removing $A$
- $\mathrm{oc}(G)$ – the number of odd-sized components in $G$
:::

::: intuition
Delete a set $A$. Every odd component needs a partner from $A$ for one of its vertices, or it
leaves a vertex exposed. So each $A$ gives an upper bound for the size of a matching. The best
$A$ gives exactly the size of a maximum matching.
:::

The lecture states this without proof. The stepper tries three sets on our graph.

```graph id=a04-tutte-berge widget=stepper
caption: Three choices of $A$. The deleted vertex and its edges are muted; the odd components that remain are filled.
intent: New figure for the Tutte–Berge formula (algorithms/04 p13) on the graph of the opening.
layout: fixed
r @(0, 0.65); a @(0.95, 0.65); b @(1.9, 0.65); f @(2.8, 1.15); g @(2.8, 0.15)
u @(1.9, 1.4); w @(0.95, -0.1); x @(0.95, 1.4); y @(0, 1.4)
r -- a; a -- b; b -- f; f -- g; b -- g; a -- u; a -- w; a -- x; x -- y
step: A = ∅: one component with 9 vertices. The bound is (9 − 1 + 0)/2 = 4.
class color1: r a b f g u w x y
step: A = {b}: components of size 6 and 2, none is odd. The bound is (9 − 0 + 1)/2 = 5.
unclass color1: r a b f g u w x y
class muted: b a--b b--f b--g
step: A = {a}: four odd components and {x, y}. The bound is (9 − 4 + 1)/2 = 3, the minimum.
unclass muted: b a--b b--f b--g
class muted: a r--a a--b a--u a--w a--x
class color1: r b f g u w
```

::: pitfall
Count only the odd components. After we delete $a$ there are five components, but four odd ones.
:::

## The algorithm

[[alg:perfect-blossom|PERFECTBLOSSOM]] stops at the first frustrated tree. For a maximum matching
we set this tree aside and go on.

::: algorithm {#alg:maximum-matching title="Algorithm for maximum matching" source="algorithms/04 p35"}
<!-- REVIEW: slide 04 p35 gives the algorithm in words; the loop, the index k and the sentence on undoing the contractions are written out here -->
**Input:** graph $G$. **Output:** a maximum matching of $G$.

```pseudo
G_0 ← G,  M ← ∅,  k ← 0                              // @init
loop
    run PERFECTBLOSSOM(G_k, M), obtaining M and T    // @run
    if M is a perfect matching of G_k then
        return M_1 ∪ … ∪ M_k ∪ M                     // @return
    k ← k + 1                     // T is frustrated   @count
    M_k ← M[T],  T_k ← T,  G_k ← G_{k-1} \ V(T)      // @aside
    M ← M[G_k]                                       // @rest
```

In lines 7 and 8 the contractions are undone: $M$ is a matching of $G_{k-1}$, and $V(T)$ is the
set of all vertices of $G_{k-1}$ in the sets $S(v)$, $v \in V(T)$.
:::

::: intuition
Run the perfect matching algorithm. If it gets stuck, remove the stuck tree with its matching
edges and continue on the rest. At the end, put all the matching edges together.
:::

When PERFECTBLOSSOM gives up, we take its current $M$ and $T$. If its input is already perfect,
or no vertex is left, it returns $M$ at once.

```graph id=a04-mm-run widget=stepper
caption: The algorithm on our graph. Thick edges are in the matching, dashed edges are tree edges outside it. The vertices of A(T) and B(T) have two different fills; ringed vertices are exposed, muted parts are set aside.
intent: New run of the algorithm of algorithms/04 p35 on the graph of the opening. The first tree is the one of graph 2 on the page on Edmonds' algorithm.
layout: fixed
r @(0, 0.65) [class=current]; a @(0.95, 0.65); b @(1.9, 0.65); f @(2.8, 1.15); g @(2.8, 0.15)
u @(1.9, 1.4) [class=current]; w @(0.95, -0.1) [class=current]; x @(0.95, 1.4); y @(0, 1.4)
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; a -- u; a -- w; a -- x; x -- y [class=matched]
step: k = 0, line 3: a possible M after three augmentations. The next tree starts at r.
step: The tree from r, after two EXTEND and one CONTRACT, is frustrated: A(T) = {a}, B(T) = {r, C}.
merge b f g -> C [class=color1]
class dashed: r--a
class color1: r
class color2: a
step: Line 7, k = 1: undo the contraction. M1 = {ab, fg}. We set aside r, a, b, f, g. G1 has the vertices u, w, x, y.
remove C
b @(1.9, 0.65) [class=muted]; f @(2.8, 1.15) [class=muted]; g @(2.8, 0.15) [class=muted]
a -- b [class="matched muted"]; b -- f [class=muted]; f -- g [class="matched muted"]; b -- g [class=muted]
unclass color1: r
unclass color2: a
unclass dashed: r--a
class muted: r a r--a a--u a--w a--x
step: k = 2: in G1, u has no edge. T2 is the single vertex u, and M2 = ∅.
class muted: u
step: k = 3: the same for w. T3 is the single vertex w, and M3 = ∅.
class muted: w
step: Line 5: M = {xy} is perfect on G3. Return M1 ∪ M2 ∪ M3 ∪ M = {ab, fg, xy}.
unclass muted: r a b f g u w r--a a--b b--f f--g b--g a--u a--w a--x
class visited: a b f g x y
```

## Why it is correct

::: proposition {#prop:maximum-matching title="Correctness of the algorithm for maximum matching" source="algorithms/04 p35"}
Let $T_1, \dots, T_k$ be the generated frustrated trees, let $A = \bigcup_{i=1..k} A(T_i)$ and
let $M$ be the returned matching.

- $M$ has only $k$ exposed vertices.
- $\mathrm{oc}(G \setminus A) \ge \abs{A} + k$
- $M$ is a maximum matching of $G$.
:::

::: intuition
Each stuck tree costs one exposed vertex. The *A*-vertices of all stuck trees form a set
that proves this loss necessary.
:::

We **find a set $A$ for which the Tutte–Berge bound equals the size of $M$**.

:::: walkthrough {for=prop:maximum-matching}
```graph id=a04-mm-proof widget=stepper
caption: The returned matching (thick) and the trees of the run, with all contractions undone.
intent: New figure for the correctness argument of algorithms/04 p35, on the graph of the opening.
layout: fixed
r @(0, 0.65); a @(0.95, 0.65); b @(1.9, 0.65); f @(2.8, 1.15); g @(2.8, 0.15)
u @(1.9, 1.4); w @(0.95, -0.1); x @(0.95, 1.4); y @(0, 1.4)
r -- a; a -- b [class=matched]; b -- f; f -- g [class=matched]; b -- g; a -- u; a -- w; a -- x; x -- y [class=matched]
mark M: a--b f--g x--y
mark exp: r u w
mark A: a
mark C: b f g b--f f--g b--g
mark out: r--a a--b a--u a--w
mark au: a--u
mark odd: r b f g u w b--f f--g b--g
step: Each of the three trees has one exposed vertex (ringed): k = 3.
class current: r u w
step: A = {a}: only the first tree has a vertex in A(T).
class color2: a
step: The sets S(v) for v in B(T1), B(T2), B(T3): {r}, {b, f, g}, {u}, {w}. All are odd and connected.
class color1: r b f g u w
step: All edges that leave these sets end in a.
class highlight: r--a a--b a--u a--w
step: Without a: at least 1 + 3 = 4 odd components.
unclass highlight: r--a a--b a--u a--w
class muted: a r--a a--b a--u a--w a--x
step: The bound is (9 − 4 + 1)/2 = 3, and M has 3 edges.
unclass muted: a r--a a--b a--u a--w a--x
class bold: a--b f--g x--y
```

::: step
The loop ends, because each round removes a tree. In $T_i$ only the root is exposed. Every other vertex has its partner in $T_i$. By
[[lem:matching-lemma-a|Lemma A]], undoing contractions keeps one exposed vertex. On the rest, the
last matching is perfect. So $M$ has [[fig:a04-mm-proof#exp|$k$ exposed vertices]].
:::

::: step
Let [[fig:a04-mm-proof#A|$A$]] be the union of all $A(T_i)$. At the moment PERFECTBLOSSOM gives
up, no pseudovertex is in *A*(*T*): we showed this in its correctness proof. So $A$ is a set of
vertices of $G$, and we may delete it.
:::

::: step
Take $v$ in $B(T_i)$. If $v$ is ordinary, *S*(*v*) is only $v$. In general, its set *S*(*v*) of original vertices
[[def:derived-graph|has odd size]]. It is connected, because we only shrink cycles, and these are
connected. Here $C$ gives [[fig:a04-mm-proof#C|$b, f, g$]].
:::

::: step
Which edges [[fig:a04-mm-proof#out|leave *S*(*v*)]]? $T_i$ is
[[def:frustrated-tree|frustrated]], so in its graph they end in $A(T_i)$. An edge to an earlier
tree $T_j$ ends in $A(T_j)$, because $T_j$ was frustrated while $v$ was still there. Here:
[[fig:a04-mm-proof#au|*ua*]]. So all end in $A$.
:::

::: step
*S*(*v*) has no vertex of $A$. So each *S*(*v*) is an odd component without $A$, and no two of
them share a vertex. Each tree has one more vertex in *B*(*T*) than in *A*(*T*). Over $k$ trees: $\mathrm{oc}(G \setminus A) \ge \abs{A} + k$. Here
$4 \ge 1 + 3$.
:::

::: step
Now use the Tutte–Berge formula with this $A$. The odd components outnumber $A$ by at least $k$, so
a matching has at most $(\abs{V} - k)/2$ edges. $M$ has exactly that many, because it leaves $k$
vertices exposed. So $M$ is maximum. Here both are 3.
:::
::::

::: proof {for=prop:maximum-matching}
The algorithm ends: each $T_i$ contains its root, so $G_i$ has fewer vertices than $G_{i-1}$, and
for a graph without vertices $M = \emptyset$ is perfect.

*$M$ has only $k$ exposed vertices.* The call that gives $T_i$ runs on $G_{i-1}$ and ends with a
matching $M'$ of a derived graph $G'$ of $G_{i-1}$ and a frustrated $M'$-alternating tree $T_i$ of
$G'$. The root is the only $M'$-exposed vertex of $T_i$, and every other vertex of $T_i$ is matched
inside $T_i$. All pseudovertices of $G'$ are in $T_i$. We undo the contractions. By Lemma A, $M'$
only gains edges of the contracted cycles and the number of exposed vertices stays the same. So
exactly one vertex of $V(T_i)$ is exposed (for an ordinary root, the root itself), and no edge of
the matching leaves $V(T_i)$. Hence $M_i$ covers all but one vertex of $V(T_i)$, and $M[G_i]$ loses
no edge at $V(G_i)$. The last matching is perfect on $G_k$. The sets
$V(T_1), \dots, V(T_k), V(G_k)$ are a partition of $V$, so the returned $M$ is a matching of $G$
with exactly $k$ exposed vertices.

*Each vertex of each $B(T_i)$ gives an odd component in $G \setminus A$.* No $A(T_i)$ contains a
pseudovertex (shown for PERFECTBLOSSOM), so $A \subseteq V$. Let $v \in B(T_i)$. The set $S(v)$ has
odd size, it is connected in $G$ because every contracted cycle is connected, and it is disjoint
from $A$. Let $zz'$ be an edge of $G$ with $z \in S(v)$ and $z' \notin S(v)$.

- If $z' \in V(G_{i-1})$, then $zz'$ is an edge at $v$ in $G'$. Since $T_i$ is frustrated,
  $z' \in A(T_i)$.
- Otherwise $z' \in V(T_j)$ for some $j < i$. When $T_j$ was found, $z$ was a vertex outside
  $T_j$. Since $T_j$ is frustrated, no edge joins $z$ to a set $S(v')$ with $v' \in B(T_j)$. So
  $z' \in A(T_j)$.

In both cases $z' \in A$. So $S(v)$ is the vertex set of an odd component of $G \setminus A$.

*Count.* Different vertices $v$ have disjoint sets $S(v)$, and $\abs{B(T_i)} = \abs{A(T_i)} + 1$.
The sets $A(T_i)$ are disjoint. Therefore
$$\mathrm{oc}(G \setminus A) \ge \sum_{i=1}^{k} \abs{B(T_i)} = \sum_{i=1}^{k} (\abs{A(T_i)} + 1) = \abs{A} + k.$$

*$M$ is maximum.* By the Tutte–Berge formula
$$\nu(G) \le \tfrac12\left(\abs{V} - \mathrm{oc}(G \setminus A) + \abs{A}\right) \le \tfrac12\left(\abs{V} - k\right) = \abs{M}.$$
:::

## Check yourself

:::: quiz {#q:a04-mm-trees}
On a graph with 13 vertices the algorithm finds 3 frustrated trees. How many edges does the
returned matching have?

answer: 5

::: explanation
Each frustrated tree leaves exactly one vertex exposed, so 3 vertices are exposed. The other
$13 - 3 = 10$ vertices are covered by $10/2 = 5$ edges.
:::
::::

:::: quiz {#q:a04-mm-bound}
A graph has 10 vertices. We delete 2 of them, and 6 odd components remain. What follows for a
maximum matching?

- [ ] It has exactly 3 edges
- [x] It has at most 3 edges
- [ ] It has at least 3 edges

::: explanation
This set $A$ gives the bound $(10 - 6 + 2)/2 = 3$. The formula takes the minimum over all sets, so
another $A$ may give a smaller bound.
:::
::::
