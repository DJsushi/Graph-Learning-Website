---
title: Vertex cover on tree decompositions
course: algorithms
chapter: parameterized
order: 4
lectures: [a06]
goal: Compute an optimal vertex cover by dynamic programming over a given tree decomposition, with the tree-width as the parameter, and prove correctness and running time.
needs: [algorithms/parameterized/vertex-cover-kernel, algorithms/parameterized/bounded-search-trees, algorithms/treewidth/independent-set-on-tree-decompositions]
stage: taught
priority: must
long: true # one theorem, but its proof has a worked table update, a correctness part and a running-time part; an exam answer needs all three
status: reviewed
---

What is the smallest vertex cover of this graph? The tree next to it cuts the graph into bags of
at most 3 vertices. In a single bag we can try everything. Can we combine the bags to solve the
whole graph?

```graph id=a06-vctd-opening widget=figure
caption: The a–h graph and its tree decomposition, rooted at cdf. Every bag has at most 3 vertices, so the width is 2.
intent: New for this page (the reading has no drawing). The graph and the decomposition of the tree-width chapter (algorithms/05 p29), same names and positions as a05-sep-opening.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.5, 1.4); t2 [bag="b c f" label="bcf"] @(0.75, 0.7)
t3 [bag="d f g" label="dfg"] @(2.25, 0.7); t4 [bag="a b c" label="abc"] @(0, 0)
t5 [bag="b e f" label="bef"] @(1.5, 0); t6 [bag="g h" label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

## A new parameter

[[thm:vc-search-tree|Search trees]] and kernels use the size $k$ of the cover as the parameter.
They are fast only when the cover is small. Now the parameter is the **width** of a
[[def:tree-decomposition|tree decomposition]]. A path with 100 vertices needs 50 cover vertices,
but it has [[obs:tree-width-of-classes|tree-width]] 1. So the graph and its cover may be huge, as
long as the width is small.

Algorithms of this kind typically work in **two stages**:

1. Find a tree decomposition of bounded width for the input graph.
2. Solve the problem by dynamic programming on the tree decomposition.

This page is about the second stage: the decomposition is given. The scheme is the one of
[[alg:td-max-independent-set|the independent-set algorithm]].

The reading writes $\omega$ ("omega") for the [[def:tree-width|width]]. This is the $k$ of the
tree-width chapter, **not** the number of vertices in the largest bag. That number is
$\omega + 1$. Here $\omega = 2$. The letter $k$ stays free for the size of a cover.

## One table per bag

We write $i$ for a node of $T$ and $X_i$ for its bag. The set of all nodes is $I$.

::: definition {#def:bag-colouring title="Colourings and the table of a bag" aka="coloring of a bag, valid coloring, invalid coloring" defines="colouring of a bag, valid colouring, invalid colouring, table of a bag" source="algorithms/supplementary/vertexcover-niedermeier p2–3"}
A **colouring** of a bag $X_i$ is a mapping $C_i \colon X_i \to \set{0, 1}$. The vertices with
value 1 are put into the current vertex cover, the vertices with value 0 are not. The set of all
vertices of $X_i$ coloured 1 is $C_i^{-1}(1)$, and $C_i^{-1}(0)$ is the set of those coloured 0.

A colouring $C_i$ is **invalid** if $G[X_i]$ has an edge $uv$ with $C_i(u) = C_i(v) = 0$.
Otherwise it is **valid**.

The **table** $A_i$ has one row for each of the $2^{\abs{X_i}}$ colourings of $X_i$. The last
entry of the row of $C_i$ is the number
$$\begin{aligned}
m_i(C_i) = \min\{\abs{V'} :\ & V' \subseteq V_i \text{ is a vertex cover of } G_i, \\
& v \in V' \text{ for all } v \in C_i^{-1}(1), \\
& v \notin V' \text{ for all } v \in C_i^{-1}(0)\},
\end{aligned}$$
and $+\infty$ if there is no such $V'$. Here [[def:td-subgraph-notation|$G_i$ is the subgraph]]
of $G$ induced by the set $V_i$ of all vertices in the bags of the subtree below $i$, with $i$
itself.
:::

<!-- REVIEW: the reading's formula (1) on p2 takes the minimum over vertex covers of the whole graph G. The sweep of Step 2 goes only upwards, so for a node i other than the root it computes the value for the subtree below i, as the reading itself says in Step 2 ("the subgraph induced by all the vertices contained in the subtree rooted at j"). So G is replaced by G_i here; at the root G_r = G. The reading also writes "|n_i| + 1 columns", n_i being a number. -->

::: intuition
Fix which vertices of the bag are in the cover. The entry says how many vertices the best cover
of the part below needs with this choice. An edge inside the bag with both ends left out is never
covered.
:::

```graph id=a06-vctd-colourings widget=figure
caption: Two colourings of the bag bcf. Filled vertices have value 1, dashed vertices have value 0. In the invalid colouring the dashed edge cf has both ends 0.
intent: New example for the valid and invalid colourings of vertexcover-niedermeier p2-3, on the bag bcf of the a–h graph.
layout: fixed
panel: valid: b = 0, c = 1, f = 1
b [class=frontier] @(0, 0.7); c [class=highlight] @(1, 0.7); f [class=highlight] @(1, 0)
b -- c; c -- f
panel: invalid: b = 1, c = 0, f = 0
b [class=highlight] @(0, 0.7); c [class=frontier] @(1, 0.7); f [class=frontier] @(1, 0)
b -- c; c -- f [class="bold rejected"]
```

## From the leaves to the root

We start with the cost of each bag alone. Then each child table updates the table of its parent.
An **extension** of a colouring colours more vertices and keeps the old colours.

::: algorithm {#alg:td-vertex-cover title="Vertex cover by dynamic programming on a tree decomposition" source="algorithms/supplementary/vertexcover-niedermeier p2–4"}
**Input:** a graph $G$ and a tree decomposition $(T, \{X_i \mid i \in I\})$ of $G$ with root $r$.
**Output:** a minimum vertex cover $V'$ of $G$.

```pseudo
foreach node i ∈ I do
    foreach colouring C_i of X_i do                        // @table
        if C_i is valid then m_i(C_i) ← |C_i⁻¹(1)|         // @init
        else m_i(C_i) ← +∞                                 // @invalid
foreach node i ∈ I from the leaves to the root do
    foreach child j of i do
        foreach colouring C of X_i ∩ X_j do                // @shared
            C_j ← the extension of C to X_j with the smallest m_j(C_j)     // @best
            foreach extension C_i of C to X_i do
                m_i(C_i) ← m_i(C_i) + m_j(C_j) − |C⁻¹(1)|  // @update
                store C_j as the pointer of C_i to child j // @pointer
C_r ← the colouring of X_r with the smallest m_r(C_r)      // @root
follow the pointers down from C_r                          // @trace
return the set V′ of all vertices coloured 1 on the way    // @return
```
:::

::: intuition
A row starts with its own 1s. Each child adds its cheapest row that agrees on the shared
vertices. The shared 1s are then in both numbers, so we subtract them once. The smallest entry at
the root is the answer.
:::

We follow **one row of the root**: $c$ and $f$ get 1, $d$ gets 0.

:::: walkthrough
```graph id=a06-vctd-update widget=stepper
caption: One row of the root table. A filled vertex with a thick border has value 1 in the root bag, a dashed vertex has value 0, and a filled vertex with a thin border is added by a child.
intent: New worked example for the central instruction (Step 2) of vertexcover-niedermeier p3, on the a–h graph. T cannot be shown next to G in a stepper.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
mark Ci: c d f
mark left: b c f
mark right: d f g
mark cover: b c f g
step: The root bag cdf alone: two vertices have value 1.
class highlight: c f
class frontier: d
step: Child bcf shares c and f. Its cheapest agreeing row has b = 1.
class muted: d g h c--d d--f d--g f--g g--h
class color3: b
step: Child dfg shares d and f. Its only finite agreeing row has g = 1.
unclass muted: d g h c--d d--f d--g f--g g--h
class muted: a e a--b a--c b--c b--e e--f
class color3: g
step: The sum is 4, for the cover b, c, f, g.
unclass muted: a e a--b a--c b--c b--e e--f
class bold: b c f g
```

::: step
Start with [[fig:a06-vctd-update#Ci|the root bag]] alone. The colouring is valid: $c$ and $f$
cover all three edges of the bag. Two vertices have value 1, so the entry starts at 2.
:::

::: step
The child [[fig:a06-vctd-update#left|bcf]] must agree on $c$ and $f$, but $b$ is free. With $b$ out,
its entry is 4: we also need $a$ and $e$. With $b$ in, it is 3. We take 3 and subtract 2,
because $c$ and $f$ are already counted. This child adds 1.
:::

::: step
The child [[fig:a06-vctd-update#right|dfg]] must agree on $d$ and $f$. The vertex $d$ is out, so
the edge $dg$ forces $g$ in. The entry is 2, for $f$ and $g$. Only $f$ is shared, so we subtract 1.
This child adds 1 too.
:::

::: step
The entry of the row is $2 + 1 + 1 = 4$. The pointers lead to the children, and the vertices with
value 1 form [[fig:a06-vctd-update#cover|the cover]]. All other rows of the root end at 5 or
$+\infty$.
:::
::::

The whole table of the node bcf, with its two updates:

| b c f | start | after abc | after bef |
|---|---|---|---|
| 1 1 1 | 3 | 3 | 3 |
| 1 1 0 | 2 | 2 | 3 |
| 1 0 1 | 2 | 3 | 3 |
| 0 1 1 | 2 | 3 | 4 |
| 0 1 0 | 1 | 2 | 3 |

The other three colourings are invalid and stay at $+\infty$.

## Correctness and running time

::: theorem {#thm:td-vertex-cover title="Vertex cover on tree decompositions" aka="Theorem 10.14, vertex cover parameterized by tree-width" source="algorithms/supplementary/vertexcover-niedermeier p1"}
For a graph $G$ with given tree decomposition $(T, \{X_i \mid i \in I\})$ an optimal vertex cover
can be computed in $O(2^\omega \cdot \omega \cdot \abs{I})$ time. Here, $\omega$ denotes the width
of the tree decomposition.
:::

::: intuition
There are about $2^\omega$ rows per table, and each costs about $\omega$ steps. One table is
compared with another once per edge of the tree.
:::

**Correctness** unrolls the updates by **induction** from the leaves to the root. Then it uses the three
conditions of a tree decomposition and **counts each vertex** of the cover.

:::: walkthrough {for=thm:td-vertex-cover}
```graph id=a06-vctd-correct widget=stepper
caption: The tree T. From step 3 to step 8, each node shows only the vertices of its bag with value 1.
intent: New figure for the correctness part of the proof of Theorem 10.14 (vertexcover-niedermeier p4), which has no drawing. The rows shown are the ones the pointers give for the minimum cover b, c, f, g.
layout: fixed
t1 [label="cdf"] @(1.5, 1.3); t2 [label="bcf"] @(0.75, 0.65)
t3 [label="dfg"] @(2.5, 0.65); t4 [label="abc"] @(0, 0)
t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark root: t1
mark kids: t2 t3
mark bc: t2 t4
mark c: t1 t2 t4
mark cedges: t1--t2 t2--t4
mark leaves: t4 t5 t6
mark below: t2 t4 t5
step: Induction start: the leaves have only their start entries.
class color3: t4 t5 t6
step: Induction step: each child agrees with its parent on the shared vertices.
unclass color3: t4 t5 t6
class highlight: t1
class bold: t1--t2 t1--t3
step: Every vertex is in some bag, so it gets a colour.
unclass highlight: t1
unclass bold: t1--t2 t1--t3
set t1 [label="cf"]
set t2 [label="bcf"]
set t3 [label="fg"]
set t4 [label="bc"]
set t5 [label="bf"]
set t6 [label="g"]
step: The edge bc lies in the bags bcf and abc: it is checked there.
class color1: t2 t4
step: The nodes with c are connected, so c has one colour.
unclass color1: t2 t4
class highlight: t1 t2 t4
step: c is counted at 3 nodes and subtracted at 2 edges.
class bold: t1--t2 t2--t4
step: Every cover of G gives such a choice of rows.
unclass highlight: t1 t2 t4
unclass bold: t1--t2 t2--t4
class color3: t1 t2 t3 t4 t5 t6
step: The minimum at the root is the minimum cover.
unclass color3: t2 t3 t4 t5 t6
unclass color3: t1
class highlight: t1
step: The same for the node bcf and the subtree below it.
unclass highlight: t1
set t1 [label="cdf"]
set t2 [label="bcf"]
set t3 [label="dfg"]
set t4 [label="abc"]
set t5 [label="bef"]
set t6 [label="gh"]
class highlight: t2
class color3: t4 t5
class bold: t2--t4 t2--t5
class muted: t1 t3 t6 t1--t2 t1--t3 t3--t6
```

::: step
A **consistent choice** takes one colouring per bag, equal on shared vertices along every edge of
$T$. Its value: add all start entries, then subtract the shared 1s of every edge. Claim: a
final entry is the minimum value below its node, with its row fixed. At [[fig:a06-vctd-correct#leaves|a leaf]] this
holds: there is only the start entry.
:::

::: step
Induction step: the claim holds for [[fig:a06-vctd-correct#kids|the children]]. Each update adds
the cheapest agreeing row of one child and subtracts the shared 1s. The children do not depend on
each other: each must agree only with the parent. So the claim holds for the parent, and in the
end for [[fig:a06-vctd-correct#root|the root]] and all of $T$.
:::

::: step
Condition 1, node coverage: every vertex of $G$ lies in some bag. So a consistent choice colours
every vertex. Let $V'$ be the set of the vertices with value 1.
:::

::: step
Condition 2, edge coverage: every edge of $G$ lies in some bag. The edge from $b$ to $c$ lies in
[[fig:a06-vctd-correct#bc|two bags here]]. If both ends have value 0, that colouring is invalid.
Its entry is $+\infty$, and no update makes it finite. So only vertex covers remain.
:::

::: step
Condition 3, the tree property: if $v$ is in two bags, it is in every bag on the path between
them. Neighbours on the path agree. So $v$ has the same value in all its bags, as $c$ has in
[[fig:a06-vctd-correct#c|three bags here]]. The set $V'$ is well defined.
:::

::: step
Condition 3 again: the nodes whose bags contain a vertex $v$ of $V'$ form a subtree, with $p$ nodes
and $p-1$ edges. We count $v$ at each node and subtract it at each edge: once in total. So the value of the choice is $\abs{V'}$.
Here [[fig:a06-vctd-correct#cedges|$c$]]: 3 minus 2. All vertices together: $12 - 8 = 4$.
:::

::: step
Conversely, take any vertex cover $V'$ of $G$ and colour every bag by it. Each edge inside a bag
has an end in $V'$, so all colourings are valid. They agree on shared vertices, because $V'$
decides every value.
:::

::: step
The consistent choices of valid colourings are exactly the vertex covers, and the value is the
size. So the smallest entry at [[fig:a06-vctd-correct#root|the root]] is the size of a minimum
vertex cover. The pointers give the rows, and their 1s are the cover.
:::

::: step
Other entries: [[fig:a06-vctd-correct#below|the subtree below $i$]] gives a tree decomposition of
$G_i$. An edge of $G_i$ in a bag outside has both ends in $X_i$, by condition 3. So the same argument
works there, with $C_i$ fixed: $m_i(C_i)$ is the number in [[def:bag-colouring|the definition]].
:::
::::

For the **running time** we count the work for one bag, then for one edge of $T$.

:::: walkthrough {for=thm:td-vertex-cover}
```graph id=a06-vctd-time widget=stepper
caption: Where the time goes. Each edge of T costs one pass over two tables.
intent: New figure for the running-time part of the proof of Theorem 10.14 (vertexcover-niedermeier p4), which has no drawing; the tree of the opening figure.
layout: fixed
t1 [label="cdf"] @(1.5, 1.3); t2 [label="bcf"] @(0.75, 0.65)
t3 [label="dfg"] @(2.5, 0.65); t4 [label="abc"] @(0, 0)
t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark i: t1
mark j: t2
mark edges: t1--t2 t1--t3 t2--t4 t2--t5 t3--t6
step: The assumptions, for every bag.
class color1: t1 t2 t3 t4 t5 t6
step: One bag: at most ω + 1 vertices.
unclass color1: t1 t2 t3 t4 t5 t6
class highlight: t1
step: The start entries of all tables.
class highlight: t2 t3 t4 t5 t6
step: One edge ij: one pass over the child's table.
unclass highlight: t1 t2 t3 t4 t5 t6
class color3: t2
class bold: t1--t2
step: Then one pass over the parent's table.
class highlight: t1
step: The same for every edge of T.
unclass highlight: t1
unclass color3: t2
class bold: t1--t3 t2--t4 t2--t5 t3--t6
step: Follow one pointer per edge.
class highlight: t1 t2 t3 t4 t5 t6
```

::: step
We assume that $\omega$ is at least 1: for width 0 the bound would be 0. We test in constant time
whether two vertices are adjacent. All bags are sorted by one fixed order of the vertices, so one
pass compares two bags. Sorting a bag costs $O(\omega \log \omega)$, which stays below the bound.
:::

::: step
The width is $\omega$, so [[fig:a06-vctd-time#i|a bag]] has at most $\omega+1$ vertices. Its table
has at most $2^{\omega+1}$ rows. That is $2 \cdot 2^\omega$, and the factor 2 disappears in the
$O$. Here: 8 rows.
:::

::: step
Is a colouring valid? We go by growing number of 0s. Without 0s it is. Otherwise change one 0, at
$v$, to 1: we know the answer for that row. Then we test $v$ against the other 0s: at most
$\omega$ tests. As $\omega$ is at least 1, a row costs $O(\omega)$, and a table $O(2^\omega \cdot \omega)$.
:::

::: step
Take an edge of $T$ from $i$ to [[fig:a06-vctd-time#j|a child $j$]]. We read $A_j$ once. Each row
belongs to one colouring $C$ of the shared vertices. For each $C$ we keep the smallest entry.
Reading $C$ off a row costs $O(\omega)$.
:::

::: step
Now we go once through the table of [[fig:a06-vctd-time#i|the parent $i$]]. Each row looks up
the best entry for its $C$, adds it and subtracts the shared 1s. So the edge costs
$O(2^\omega \cdot \omega)$: the rows of the two tables add up, they do not multiply.
:::

::: step
Every node except the root has one parent. The number of
[[fig:a06-vctd-time#edges|edges of $T$]] is therefore $\abs{I} - 1$, here 5. Total: $O(2^\omega \cdot \omega \cdot \abs{I})$.
:::

::: step
At the end we search the root table once and follow one pointer per edge. Collecting the 1s of a
bag costs $O(\omega)$. This stays below the bound.
:::
::::

::: proof {for=thm:td-vertex-cover}
The basic idea is to check for all of the $\abs{I}$ bags each time all of the at most
$2^{\abs{X_i}}$ possibilities to obtain a vertex cover for the subgraph $G[X_i]$ induced by the
vertices from $X_i$. This information is stored in the tables $A_i$, $i \in I$. Adjacent tables are
updated in a bottom-up process starting at the leaves of the decomposition tree. During this
process the "local" solutions for the bags are combined into a "globally optimal" solution for $G$.
The details are [[alg:td-vertex-cover]]. It remains to show its correctness and its running time.

**1. Correctness of the algorithm.** A *consistent choice* consists of one colouring $C_i$ for
every bag $X_i$ such that $C_i$ and $C_j$ agree on $X_i \cap X_j$ for every edge $ij$ of $T$. Let
$s_i(C_i)$ be the start entry: $\abs{C_i^{-1}(1)}$ if $C_i$ is valid, $+\infty$ otherwise. The
*value* of the choice is
$$\sum_{i \in I} s_i(C_i) - \sum_{ij \in E(T)} \abs{C_i^{-1}(1) \cap X_j}.$$
The update for a child $j$ of $i$ adds to $m_i(C_i)$ the minimum of $m_j(C_j)$ over all $C_j$ that
agree with $C_i$ on $X_i \cap X_j$, and subtracts the number of shared vertices coloured 1. The
choices for different children of $i$ are independent: each must agree only with $C_i$. So, by
induction from the leaves to the root, the final $m_i(C_i)$ is the minimum value of a consistent
choice on the subtree below $i$ that contains $C_i$. Hence the smallest entry of $A_r$ is the
minimum value of a consistent choice on the whole tree $T$.

- a) The first condition of a [[def:tree-decomposition|tree decomposition]], $V = \bigcup_{i \in I}
  X_i$, makes sure that every vertex of $G$ is taken into account: it gets a colour in at least one
  bag.
- b) The second condition, that for every edge $e \in E$ there is an $i_0 \in I$ with
  $e \subseteq X_{i_0}$, makes sure that only actual vertex covers are dealt with: if both ends of
  $e$ have colour 0, then $C_{i_0}$ is invalid, $s_{i_0}(C_{i_0}) = +\infty$, and the value of the
  choice is $+\infty$.
- c) The third condition guarantees the consistency. If a vertex $v \in V$ occurs in two different
  bags $X_{i_1}$ and $X_{i_2}$, then it occurs in all bags on the path of $T$ between $i_1$ and
  $i_2$, which goes through their least common ancestor. Along each edge of this path the two
  colourings agree on $v$. So $v$ cannot receive different colours in $X_{i_1}$ and $X_{i_2}$.

So a consistent choice of finite value defines one set $V'$, the vertices coloured 1, and $V'$ is a
vertex cover of $G$. Its value is $\abs{V'}$: the nodes whose bags contain a vertex $v \in V'$ form
a subtree of $T$, with $p \ge 1$ nodes and $p - 1$ edges. The first sum counts $v$ exactly $p$ times
and the second one $p - 1$ times, so $v$ contributes 1. A vertex outside $V'$ contributes 0.

Conversely, let $V'$ be a vertex cover of $G$. Colour the vertices of every bag that lie in $V'$ by
1 and the others by 0. Every edge of $G[X_i]$ has an end in $V'$, so all these colourings are valid,
and they agree on shared vertices. So $V'$ comes from a consistent choice of finite value.

Therefore the smallest entry of $A_r$ is the size of a minimum vertex cover of $G$. The pointers
lead from its row to a consistent choice with this value, and the vertices coloured 1 in it form an
optimal vertex cover. (The same argument on the subtree below a node $i$ shows that $m_i(C_i)$ is
the number in [[def:bag-colouring]]. The bags of this subtree form a tree decomposition of $G_i$: if
an edge of $G_i$ lies in a bag outside the subtree, then by the third condition both its ends lie in
$X_i$.)

**2. Running time of the algorithm.** Let $\omega \ge 1$. We test in constant time whether two
vertices are adjacent, and all bags are sorted by one fixed order of $V$. Every bag has at most
$\omega + 1$ vertices, so every table has at most $2^{\omega + 1} = O(2^\omega)$ rows.

- *Start entries.* We go through the colourings of a bag by growing number of 0s. The colouring with
  no 0 is valid. Otherwise let $C_i(v) = 0$: then $C_i$ is valid if and only if the colouring with
  $v$ changed to 1 is valid (already known) and $v$ has no neighbour in the bag among the other
  vertices coloured 0 (at most $\omega$ tests). So a bag needs $O(2^\omega \cdot \omega)$ time.
- *Updates.* Let $j$ be a child of $i$. By keeping the tables sorted adequately, the comparison of
  $A_j$ against $A_i$ can be done in time proportional to the maximum table size. One pass over
  $A_j$ finds, for every colouring $C$ of $X_i \cap X_j$, the smallest $m_j(C_j)$ of an extension
  $C_j$ of $C$. One pass over $A_i$ then updates every row $C_i$ with the number found for its
  restriction $C$. Each row costs $O(\omega)$, to read $C$ off the row and to count its 1s. So the
  comparison needs $O(2^\omega \cdot \omega)$ time.
- For each edge $e \in E(T)$ such a comparison has to be done, and $T$ has $\abs{I} - 1$ edges.
- *Construction of $V'$.* The minimum of $A_r$ takes $O(2^\omega)$ time. Then we follow one pointer
  for every edge of $T$ and read $O(\omega)$ colours at every node.

Sorting the bags takes $O(\omega \log \omega)$ time per node, which stays below the bound. The
overall running time is $O(2^\omega \cdot \omega \cdot \abs{I})$.
:::

<!-- REVIEW: filled gaps of vertexcover-niedermeier p4. (1) The reading gives only a), b), c); the unrolled minimum, the count p − (p − 1) and the converse direction are added, they say what "combined into a globally optimal solution" means. (2) The reading says "after the treatment of invalid colorings right after the initialization in Step 0"; the invalid colourings get +∞ in Step 1. (3) The reading counts only the comparisons of tables; the validity tests, the traceback and how the tables are "sorted adequately" are added. Testing all pairs of a bag would need O(ω²) per row, so the proof goes by growing number of 0s. (4) ω ≥ 1 and the constant-time adjacency test are added: for ω = 0 the bound as written is 0. -->

::: pitfall
Do not compare every row of the parent with every row of the child. That would give up to
$4^{\omega+1}$ pairs per tree edge, as in [[thm:td-mwis-time|the bound for independent sets]].
Group the rows of the child by the shared vertices first.
:::

## Check yourself

:::: quiz {#q:a06-vctd-add}
A row of the root cdf gives $c$ and $d$ the value 1 and $f$ the value 0. What does the child bcf
add to it? Use the table of bcf.

- [ ] 1
- [x] 2
- [ ] 3

::: explanation
The rows of bcf with $c = 1$ and $f = 0$ are 1 1 0 and 0 1 0. Both end at 3. The bags share $c$ and
$f$, and only $c$ has value 1, so we subtract 1. The child adds $3 - 1 = 2$.
:::
::::

:::: quiz {#q:a06-vctd-rows}
A tree decomposition has width $\omega = 4$. How many rows can a table have at most?

answer: 32

::: explanation
A bag has at most $\omega + 1 = 5$ vertices, and each one gets 0 or 1. So there are at most
$2^5 = 32$ rows.
:::
::::

:::: quiz {#q:a06-vctd-count}
A vertex of the final cover lies in 4 bags. How often do the tables count it, and how often do the
updates subtract it?

- [ ] counted once, never subtracted
- [x] counted 4 times, subtracted 3 times
- [ ] counted 4 times, subtracted 4 times

::: explanation
The 4 nodes form a subtree of $T$, so they are joined by 3 edges. Each node counts the vertex in its
own bag, and the update along each of the 3 edges subtracts it. It remains once.
:::
::::

## More

- The dynamic programming gives optimal solutions. So approximative or heuristic algorithms for the
  first stage are useful too, as long as the width they deliver is small enough
  (vertexcover-niedermeier p1).
- Not only the running time matters in practice but also the memory for the tables
  (vertexcover-niedermeier p1).
- The reading combines the theorem with a construction of tree decompositions for planar graphs. It
  obtains an algorithm with running time $2^{O(\sqrt{k})} \cdot n$ for Vertex Cover in planar graphs, where $k$ is the
  size of the cover (Corollary 10.15, vertexcover-niedermeier p4). The construction is not part of
  this page.
