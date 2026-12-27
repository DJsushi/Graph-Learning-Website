---
title: Independent set on tree decompositions
course: algorithms
chapter: treewidth
order: 4
lectures: [a05]
goal: Compute the maximum weight of an independent set by dynamic programming over a tree decomposition, and prove the running time of the algorithm.
needs: [algorithms/treewidth/separation, algorithms/treewidth/tree-width, algorithms/tree-dp/weighted-independent-set]
priority: must
stage: taught
status: reviewed
long: true # the page follows one worked example through the values, the recurrence, the pulled-apart bags and the full run
---

The a–h graph now has weights: $g$ weighs 7, $b$ weighs 5. We want an independent set of maximum
total weight. Taking the heaviest free vertex first gives $g$ and $b$, of weight 12. Is there a
better set?

```graph id=a05-tdis-opening widget=figure
caption: The a–h graph with weights, and its tree decomposition rooted at cdf. Each label in the graph is the vertex name followed by its weight, so g7 is the vertex g of weight 7.
intent: The graph and the decomposition of algorithms/05 p29, same names and positions as a05-sep-opening. The weights are new; the lecture has no example on p39-42.
layout: fixed
panel: graph G
vertex-label: "{id}{w}"
a [w=4] @(0.5, 1.4); b [w=5] @(0, 0.7); c [w=3] @(1, 0.7); d [w=6] @(2, 0.7)
e [w=2] @(0, 0); f [w=4] @(1, 0); g [w=7] @(2, 0); h [w=3] @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.5, 1.4); t2 [bag="b c f" label="bcf"] @(0.75, 0.7)
t3 [bag="d f g" label="dfg"] @(2.25, 0.7); t4 [bag="a b c" label="abc"] @(0, 0)
t5 [bag="b e f" label="bef"] @(1.5, 0); t6 [bag="g h" label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

On a [[def:opt-in-out|tree]] every vertex had two values, in and out. Now a bag plays the part of
the vertex, and any part of the bag can be in the set. So we store one value for every choice
inside the bag.

## One value per choice in the bag

Recall that $V_t$ is [[def:td-subgraph-notation|the set of vertices]] in the bags
from $t$ downwards.

::: definition {#def:td-mwis-values title="Maximum-weight independent set on tree decompositions: the values" defines="M_t(U)" source="algorithms/05 p39"}
For any bag $X_t$ (i.e. any node $t \in T$) and for any set $U \subseteq X_t$ (the vertices
chosen to be in the independent set) we compute

- $M_t(U)$ – max-weight of an independent set $S \subseteq V_t$ s.t. $S \cap X_t = U$

This gives at most $2^{k+1}$ values for each node of a decomposition of width $k$.
:::

::: intuition
Fix which vertices of the bag are in the set: exactly those in $U$. Then choose the best
vertices below the bag. A bag has at most $k+1$ vertices, and each one is in or out. This
explains the number of values.
:::

We compute all values of the node bcf. Below it are $a$ and $e$.

```graph id=a05-tdis-values widget=stepper
caption: The values of the node bcf. A filled vertex with a thick border is in U, a dashed vertex is in the bag but not in U, and a filled vertex with a thin border is added below the bag.
intent: New worked example for the values of algorithms/05 p39, on the graph of p29 with new weights. One step per independent subset of the bag, then one dependent subset.
layout: fixed
vertex-label: "{id}{w}"
a [w=4] @(0.5, 1.4); b [w=5] @(0, 0.7); c [w=3] @(1, 0.7); d [w=6] @(2, 0.7)
e [w=2] @(0, 0); f [w=4] @(1, 0); g [w=7] @(2, 0); h [w=3] @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
class muted: d g h c--d d--f d--g f--g g--h
step: U is empty: b, c, f are all out. Both a and e can join. Value 4 + 2 = 6.
class frontier: b c f
class color3: a e
step: U = {b}: b is adjacent to a and to e, so nothing joins. Value 5.
unclass frontier: b
unclass color3: a e
class highlight: b
step: U = {c}: c blocks a, but e can join. Value 3 + 2 = 5.
unclass highlight: b
class frontier: b
unclass frontier: c
class highlight: c
class color3: e
step: U = {f}: f blocks e, but a can join. Value 4 + 4 = 8.
unclass highlight: c
class frontier: c
unclass frontier: f
class highlight: f
unclass color3: e
class color3: a
step: U = {b, f}: both a and e are blocked. Value 5 + 4 = 9.
unclass color3: a
unclass frontier: b
class highlight: b
step: U = {b, c} contains the edge bc. No independent set S fits, so there is no value.
unclass highlight: f
class frontier: f
unclass frontier: c
class highlight: c
class rejected: b--c
```

The bag has 8 subsets. Only the 5 independent ones get a value.

## From the children to the parent

We know the values of all children of a node $t$. How do we get the values of $t$?

::: observation {#obs:td-mwis-recurrence title="Computing the values from the children" source="algorithms/05 p40"}
Computing $M_t(U)$ (for an independent $U$): let $t_1, t_2, \dots, t_d$ be the children of $t$.
The value is given by the following equation
$$M_t(U) = w(U) + \sum_{i=1}^{d} \max_{U_i \subseteq X_{t_i}} \{M_{t_i}(U_i) - w(U_i \cap U)\}$$
where $U_i \subseteq X_{t_i}$ are independent in $G_{t_i}$ and s.t.
$U \cap X_{t_i} = U_i \cap X_t$.
:::

The lecture states this without proof.

::: intuition
Pay for $U$ once. For each child take the best set that agrees with $U$ on the vertices that
both bags share. Subtract the shared chosen vertices: the child has counted them too.
:::

We read the equation **term by term** on one value: the root cdf with $f$ in, $c$ and $d$ out.

:::: walkthrough
```graph id=a05-tdis-recurrence widget=stepper
caption: The value of the root cdf for U = {f}. A filled vertex with a thick border is in U, a dashed vertex is out, and a filled vertex with a thin border is chosen below the bag.
intent: New worked example for the equation of algorithms/05 p40, on the graph of p29 with new weights; the lecture has no drawing. The tree T cannot be shown next to it in a stepper.
layout: fixed
vertex-label: "{id}{w}"
a [w=4] @(0.5, 1.4); b [w=5] @(0, 0.7); c [w=3] @(1, 0.7); d [w=6] @(2, 0.7)
e [w=2] @(0, 0); f [w=4] @(1, 0); g [w=7] @(2, 0); h [w=3] @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
mark U: f
mark shared: c f
mark left: a b e
mark right: g h
step: The bag is c, d, f. We fix f in the set, c and d out.
class highlight: f
class frontier: c d
step: Child bcf shares c and f. Only b is open, so $U_1$ is {f} or {b, f}.
class muted: d g h c--d d--f d--g f--g g--h
class bold: b--c c--f
step: The value of {f} is 8, of {b, f} it is 9. Without f: 4 and 5. Take b.
class color3: b
unclass bold: b--c c--f
step: Child dfg: only {f} agrees with U. Its value is 7; without f it is 3.
unclass muted: d g h c--d d--f d--g f--g g--h
class muted: a e a--b a--c b--c b--e e--f
class color3: h
step: Add up: 4 + 5 + 3 = 12, for the set b, f, h.
unclass muted: a e a--b a--c b--c b--e e--f
class bold: b f h
```

::: step
The set $U$ contains only [[fig:a05-tdis-recurrence#U|$f$]]. So the first term
is the weight of $f$, 4. The vertices $c$ and $d$ are out: the value is about sets that
meet the bag exactly in $U$.
:::

::: step
The child bcf shares [[fig:a05-tdis-recurrence#shared|$c$ and $f$]] with the root. Its set
$U_1$ must agree with $U$ there: $f$ in, $c$ out. The vertex $b$ is not in the root bag, so it is
free.
:::

::: step
Two sets remain: $f$ alone with value 8, and $b$, $f$ with value 9. Both values contain the
weight 4 of $f$, which we have already counted. We subtract it and get 4 and 5. The maximum is 5.
:::

::: step
The child dfg shares $d$ and $f$ with the root: $f$ is in, $d$ is out. The vertex $g$ is
adjacent to $f$, so only the set with $f$ alone is allowed. Its value is 7, from $f$ and $h$.
Again we subtract 4, and 3 remains.
:::

::: step
By [[lem:node-separation|node separation]],
[[fig:a05-tdis-recurrence#left|one side]] and [[fig:a05-tdis-recurrence#right|the other]] share no
vertex, and no edge joins them. The neighbours of $f$ stay out too: $f$ lies in the set of each
child. So we may choose for each child separately and add: 12.
:::
::::

Why do we subtract? Draw the same choice with one copy of a vertex in every bag that holds it.
All copies of a vertex must agree, but its weight counts only once.

```graph id=a05-tdis-apart widget=stepper
caption: The graph pulled apart into its bags, with weights. A filled vertex is in the set, a dashed vertex is out. Dashed links join the copies of the same vertex, so linked copies always agree.
intent: New figure for the equation of algorithms/05 p40, on a05-td-pulled-apart with the weights of a05-tdis-opening. The same value as a05-tdis-recurrence, the root cdf with U = {f}, followed down the whole tree. Vertex v of the bag X_ti is ti_v.
layout: fixed
t4_a [label=a4] @(0.5, 2.6); t4_b [label=b5] @(0, 1.9); t4_c [label=c3] @(1, 1.9)
t2_b [label=b5] @(0, 0.7); t2_c [label=c3] @(1, 0.7); t2_f [label=f4] @(1, 0)
t5_b [label=b5] @(0, -0.8); t5_e [label=e2] @(0, -1.5); t5_f [label=f4] @(1, -1.5)
t1_c [label=c3] @(2.6, 0.7); t1_d [label=d6] @(3.6, 0.7); t1_f [label=f4] @(2.6, 0)
t3_d [label=d6] @(5.7, 0.7); t3_f [label=f4] @(4.7, 0); t3_g [label=g7] @(5.7, 0)
t6_g [label=g7] @(7.3, 0); t6_h [label=h3] @(8.3, 0)
t4_a -- t4_b; t4_a -- t4_c; t4_b -- t4_c
t2_b -- t2_c; t2_c -- t2_f
t5_b -- t5_e; t5_e -- t5_f
t1_c -- t1_d; t1_c -- t1_f; t1_d -- t1_f
t3_d -- t3_f; t3_d -- t3_g; t3_f -- t3_g
t6_g -- t6_h
t1_c -- t2_c [class=dashed]; t1_f -- t2_f [class=dashed]
t1_d -- t3_d [class=dashed]; t1_f -- t3_f [class=dashed]
t2_b -- t4_b [class=dashed]; t2_c -- t4_c [class=dashed]
t2_b -- t5_b [class=dashed]; t2_f -- t5_f [class=dashed]
t3_g -- t6_g [class=dashed]
group t1: t1_c t1_d t1_f
group t2: t2_b t2_c t2_f
group t3: t3_d t3_f t3_g
group t4: t4_a t4_b t4_c
group t5: t5_b t5_e t5_f
group t6: t6_g t6_h
step: The root cdf: f is in, c and d are out.
class highlight: t1_f
class frontier: t1_c t1_d
step: The links carry the choice to the children. In bcf, f is in and c is out. In dfg, f is in and d is out.
class highlight: t2_f t3_f
class frontier: t2_c t3_d
step: Each child decides its open vertex. In bcf, b joins. In dfg, f blocks g.
class highlight: t2_b
class frontier: t3_g
step: The same one level down. In abc, b blocks a. In bef, both b and f block e. In gh, g is out, so h joins.
class highlight: t4_b t5_b t5_f t6_h
class frontier: t4_a t4_c t5_e t6_g
step: Count every chosen vertex once, in its bag nearest to the root: f at cdf, b at bcf, h at gh. That is 4 + 5 + 3 = 12. The other copies are what we subtract.
unclass highlight: t2_f t3_f t4_b t5_b t5_f
class muted: t2_f t3_f t4_b t5_b t5_f
```

::: pitfall
Do not forget to subtract. Otherwise $f$ counts three times here: 4 + 9 + 7 = 20 instead of 12.
:::

## The algorithm

As on trees, we use a post-order: children first.

::: algorithm {#alg:td-max-independent-set title="TD-MAX-INDEPENDENT-SET" source="algorithms/05 p41"}
```pseudo
TD-MAX-INDEPENDENT-SET(G, (T, {X_t}))
foreach node t of T in post-order do
    if t is a leaf then
        foreach independent set U ⊆ X_t do
            M_t(U) ← w(U)                                     // @leaf
    else
        foreach independent set U ⊆ X_t do
            foreach t_i a child of t do
                // Uᵢ ⊆ Xₜᵢ independent s.t. U ∩ Xₜᵢ = Uᵢ ∩ Xₜ
                w_i ← max{M_{t_i}(U_i) − w(U_i ∩ U)}          // @child
            M_t(U) ← w(U) + Σ_{i=1…d} w_i                     // @inner
return max{M_r(U) s.t. U ⊆ X_r is independent}                // @return
```
:::

::: intuition
Fill one small table per node, from the leaves to the root. At the root the subtree is the whole
tree, and the best set meets the root bag in some $U$. So the largest entry there is the
answer.
:::

```graph id=a05-tdis-run widget=stepper
caption: The algorithm on the tree T in post-order. The node with a thick border is being processed; filled nodes with a thin border are done.
intent: New worked run of the algorithm of algorithms/05 p41 on the decomposition of p29 with new weights. The complete tables are in the text below the figure.
layout: fixed
t1 [label="cdf"] @(1.5, 1.3); t2 [label="bcf"] @(0.75, 0.65)
t3 [label="dfg"] @(2.5, 0.65); t4 [label="abc"] @(0, 0)
t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
step: Leaf abc: the value of each independent set is its weight.
class highlight: t4
step: Leaf bef: the set {b, f} is independent too, with value 5 + 4 = 9.
unclass highlight: t4
class done: t4
class highlight: t5
step: Node bcf uses both children. Its largest value is 9, for {b, f}.
unclass highlight: t5
class done: t5
class highlight: t2
class bold: t2--t4 t2--t5
step: Leaf gh: values 0, 7 for g and 3 for h.
unclass highlight: t2
class done: t2
unclass bold: t2--t4 t2--t5
class highlight: t6
step: Node dfg has one child. For {d} we get 6 + max(0, 3) = 9.
unclass highlight: t6
class done: t6
class highlight: t3
class bold: t3--t6
step: Root cdf: for {d} we get 6 + (6 − 0) + (9 − 6) = 15, the largest value.
unclass highlight: t3
class done: t3
unclass bold: t3--t6
class highlight: t1
class bold: t1--t2 t1--t3
```

| node | values |
|---|---|
| abc | ∅: 0, a: 4, b: 5, c: 3 |
| bef | ∅: 0, b: 5, e: 2, f: 4, bf: 9 |
| bcf | ∅: 6, b: 5, c: 5, f: 8, bf: 9 |
| gh | ∅: 0, g: 7, h: 3 |
| dfg | ∅: 3, d: 9, f: 7, g: 7 |
| cdf | ∅: 13, c: 12, d: 15, f: 12 |

The answer is 15, for the set $a$, $d$, $e$, $h$.

## Running time

::: theorem {#thm:td-mwis-time title="Running time of TD-MAX-INDEPENDENT-SET" source="algorithms/05 p41"}
For a tree decomposition of width $k$ with $O(n)$ nodes the algorithm TD-MAX-INDEPENDENT-SET
runs in time $O(4^{k+1} \cdot k \cdot n)$.
:::

::: intuition
One factor $2^{k+1}$ comes from the sets at the parent and one from the sets at the child. Each
pair costs about $k$ steps. Each node is a child only once, so $n$ appears only once.
:::

The proof **counts from the inside out**: one pair of sets, one set, one node, the whole tree.

:::: walkthrough {for=thm:td-mwis-time}
```graph id=a05-tdis-time widget=stepper
caption: Where the time goes. The number of children, summed over all nodes, is the number of edges of T.
intent: New figure for the complexity analysis of algorithms/05 p42, which has no drawing; the tree of p29.
layout: fixed
t1 [label="cdf"] @(1.5, 1.3); t2 [label="bcf"] @(0.75, 0.65)
t3 [label="dfg"] @(2.5, 0.65); t4 [label="abc"] @(0, 0)
t5 [label="bef"] @(1.5, 0); t6 [label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
mark t: t1
mark ti: t2
mark children: t2 t3
mark edges: t1--t2 t1--t3 t2--t4 t2--t5 t3--t6
mark leaves: t4 t5 t6
step: One node t. Its bag has at most k + 1 vertices.
class highlight: t1
step: One child: is its set independent? O(k).
class color3: t2
step: The same child: does its set agree with U? O(k).
class bold: t1--t2
step: One set U, all children.
class color3: t3
class bold: t1--t3
step: All sets U of the node t.
unclass highlight: t1
class color3: t1
step: All nodes: every edge of T joins one child to its parent.
unclass color3: t1 t2 t3
class bold: t2--t4 t2--t5 t3--t6
step: The leaves need no children: only the weights.
class color3: t4 t5 t6
class muted: t1--t2 t1--t3 t2--t4 t2--t5 t3--t6
```

::: step
Take an inner node [[fig:a05-tdis-time#t|$t$]] with $d$ children. The width is $k$, so every bag
has at most $k+1$ vertices. Each one is in or out: at most $2^{k+1}$ subsets. Here: 8.
:::

::: step
Fix $U$ and one set $U_i$ of a [[fig:a05-tdis-time#ti|child $t_i$]]. Is $U_i$ independent? We go
through the sets by growing size, so we know the answer for $U_i$ without one vertex $v$. Then we
test $v$ against the at most $k$ others. With constant-time adjacency tests and $k \ge 1$ this
takes $O(k)$.
:::

::: step
Does $U_i$ agree with $U$ on the shared vertices? We sort every bag once, in $O(k \log k)$ per
node; this stays below the bound. Then one pass over both compares the sets and adds up the
weight we subtract. So one pair costs $O(k)$.
:::

::: step
Fix only $U$. For each of the [[fig:a05-tdis-time#children|$d$ children]] we try all its sets,
at most $2^{k+1}$. Multiply by the cost of a pair: $O(2^{k+1} \cdot k \cdot d)$. We also check and
weigh $U$ itself. This costs no more than one pair, and $d$ is at least 1, so it is covered.
:::

::: step
The node has at most $2^{k+1}$ sets $U$, and the two factors multiply to $4^{k+1}$.
:::

::: step
Sum over all nodes. Every node except the root is a child exactly once, so the numbers $d$ add up
to [[fig:a05-tdis-time#edges|the number of edges]] of $T$, here 5. By the hypothesis this is
$O(n)$. We get $O(4^{k+1} \cdot k \cdot n)$.
:::

::: step
A [[fig:a05-tdis-time#leaves|leaf]] has no children, but we still check and weigh its sets: at most
$2^{k+1}$ sets, $O(k)$ each. So a leaf costs less than one child above. The maximum at the root
also stays below the bound.
:::
::::

::: proof {for=thm:td-mwis-time}
Every bag has at most $k+1$ vertices, so it has at most $2^{k+1}$ subsets. We take $k \ge 1$ and
test in constant time whether two vertices are adjacent. All bags are sorted by one fixed order
of $V(G)$, and the subsets of a bag are processed by growing size. Let $t$ be a node with
children $t_1, \dots, t_d$.

- For each set $U_i \subseteq X_{t_i}$ (and a fixed $U \subseteq X_t$)
  - we check whether $U_i$ is independent: the empty set is; otherwise we take some $v \in U_i$,
    and $U_i$ is independent if and only if $U_i \setminus \{v\}$ is (already known) and $v$ has no
    neighbour in it (at most $k$ tests)
  - we check whether $U \cap X_{t_i} = U_i \cap X_t$, and compute $w(U_i \cap U)$: one pass over
    the two sorted bags
  - both checks can be done in time $O(k)$ (for one $U_i$)
- For each set $U \subseteq X_t$
  - there are at most $2^{k+1}$ sets $U_i$
  - we need to perform the check for each child $t_i$ of $t$
  - so $O(2^{k+1} \cdot k \cdot d)$ time is needed (for $d \ge 1$ children); this includes $O(k)$
    for the independence and the weight of $U$
- For each node $t$
  - we have to try each set $U \subseteq X_t$
  - there are at most $2^{k+1}$ such sets
  - so $O(4^{k+1} \cdot k \cdot d)$ time is needed; a leaf needs $O(2^{k+1} \cdot k)$
- Over all nodes of $T$
  - there are $O(n)$ nodes
  - each node is considered as a child only once (except for the root, which is never a child),
    so the numbers $d$ add up to $|V(T)| - 1 = O(n)$
  - sorting the bags takes $O(k \log k)$ per node, which stays below the bound
  - the inner nodes need $O(4^{k+1} \cdot k \cdot n)$, the leaves $O(2^{k+1} \cdot k \cdot n)$,
    and the maximum at the root $O(2^{k+1})$

Total time: $O(4^{k+1} \cdot k \cdot n)$, i.e. $f(k) \cdot O(n)$.
:::

<!-- REVIEW: filled gaps of algorithms/05 p42. The slide claims O(k) for both checks without a reason; a direct test of all pairs in U_i would need O(k²), so the proof goes through the sets by growing size. The slide does not count the leaves (d = 0) and the maximum at the root, and it does not name the constant-time adjacency test or k ≥ 1 (for k = 0 the bound as written is 0). -->

For a fixed width the time is linear in $n$.

## Check yourself

:::: quiz {#q:a05-tdis-agree}
The root cdf has $U = \{c\}$. Which sets $U_i$ of the child bcf does the algorithm compare?

- [x] only $\{c\}$
- [ ] $\{c\}$ and $\{b, c\}$
- [ ] all five independent sets of bcf

::: explanation
The bags share $c$ and $f$. So $U_i$ must contain $c$ and must not contain $f$. The vertex $b$
is free, but $\{b, c\}$ is not independent. Only $\{c\}$ is left, with value 5. It contributes
$5 - 3 = 2$.
:::
::::

:::: quiz {#q:a05-tdis-contribution}
The root cdf has $U = \{d\}$. What does the child dfg add to the value of the root?

- [ ] 9
- [x] 3
- [ ] 7

::: explanation
Only the set $\{d\}$ of dfg agrees with $U$ and is independent. Its value is 9, and this contains the weight 6 of
$d$, which the root pays itself. So the child adds $9 - 6 = 3$, the weight of $h$.
:::
::::

:::: quiz {#q:a05-tdis-pairs}
A decomposition has width 3. How many pairs $(U, U_i)$ does the algorithm try at most for one
node and one of its children?

- [ ] 16
- [ ] 64
- [x] 256

::: explanation
A bag has at most 4 vertices, so at most $2^4 = 16$ subsets. The parent and the child choose
separately, so there are at most $16 \cdot 16 = 4^4 = 256$ pairs.
:::
::::
