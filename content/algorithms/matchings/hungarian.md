---
title: The Hungarian algorithm
course: algorithms
chapter: matchings
order: 12
lectures: [a04]
goal: Write HUNGARIAN from memory, improve a labelling by hand, say what Lemma Y guarantees, and derive the running time O(n³).
needs: [algorithms/matchings/kuhn-munkres, algorithms/matchings/perfect-bipartite, algorithms/matchings/edmonds-blossom]
stage: taught
priority: must
status: reviewed
---

We look for a heaviest perfect matching. The circles show a feasible labelling, and the dashed edges
are not in its equality subgraph. The thick matching $M$ has no augmenting path there. How do we
go on?

```graph id=a04-hu-opening widget=figure
caption: The labels add up to 11. The thick matching has two edges and weighs 7. The two ringed vertices are exposed, and every edge at the upper one is dashed.
intent: New example. The slides 04 p45–51 have no graph, and on the lecture's graph of p43 the algorithm never has to improve the labelling. Same positions as on the page before.
layout: fixed
a1 @(0, 1.8) [label=0]; a2 @(1.8, 1.8) [label=0]; a3 @(3.6, 1.8) [label=0]
b1 @(0, 0) [label=3]; b2 @(1.8, 0) [label=4]; b3 @(3.6, 0) [label=4]
a1 -- b1 [w=1]; a1 -- b2 [w=3 via="(0.54,1.26)"]; a1 -- b3 [w=1 via="(0.72,1.44)"]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]; a2 -- b3 [w=1 via="(3.06,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
class rejected: a1--b1 a1--b2 a1--b3 a2--b1 a2--b3
class matched: a3--b1 a2--b2
class current: a1 b3
```

## Idea

By the [[thm:kuhn-munkres|Kuhn–Munkres theorem]], no matching weighs more than the sum of the labels
of a feasible labelling. So we improve both:

1. Start with any feasible labelling and some matching $M$ in its equality subgraph.
2. While $M$ is not perfect, look for an augmenting path there. If there is none, change
   the labels until one appears.

At the end $M$ is perfect in the equality subgraph, so its weight is maximum.

## The start

::: definition {#def:initial-labelling title="Initial labelling and matching" defines="initial labelling, initial matching" source="algorithms/04 p46"}
- the **initial labelling**:
$$l(v) = \begin{cases} 0 & \text{for } v \in A \\ \max_{w \in A} \set{c(v, w)} & \text{for } v \in B \end{cases}$$
- the **initial matching**: $M = \emptyset$
:::

::: intuition
Write 0 on top, and the heaviest weight at each vertex below. Then no edge weighs more than its two
labels together: the labelling is feasible.
:::

```graph id=a04-hu-initial widget=stepper
caption: The initial labelling of our graph and its equality subgraph.
intent: New example for the definition on algorithms/04 p46, same graph as the opening.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a1 -- b1 [w=1]; a1 -- b2 [w=3 via="(0.54,1.26)"]; a1 -- b3 [w=1 via="(0.72,1.44)"]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]; a2 -- b3 [w=1 via="(3.06,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
step: The weights. $A$ is the top side, $B$ the bottom side.
step: 0 on top, the heaviest weight at each vertex below.
set a1 [label=0]
set a2 [label=0]
set a3 [label=0]
set b1 [label=3]
set b2 [label=4]
set b3 [label=4]
step: Five edges (dashed) weigh less than their labels. Four equality edges stay.
class rejected: a1--b1 a1--b2 a1--b3 a2--b1 a2--b3
```

## Improving the labelling

We grow an [[def:alternating-tree|alternating tree]] $T$ in the equality subgraph $G_l$ from an
exposed vertex of $B$. So *B*(*T*) lies in the bottom side and *A*(*T*) in the top side. Since
$\abs{A} = \abs{B}$ and *A*(*T*) is smaller than *B*(*T*), some top vertex is outside $T$.

<!-- REVIEW: the slides (04 p47, p49) only say "r is M-exposed". The definition of l' needs r in B: only then B(T) ⊆ B and A(T) ⊆ A, as the minimum over v in B(T), w in A \ A(T) assumes. -->

::: definition {#def:improved-labelling title="Improved labelling" defines="improved labelling, improving a labelling" source="algorithms/04 p47"}
Let $T$ be the current alternating tree for $M$ and $G_l$ (with its root in $B$). Put
$$\delta_l = \min_{v \in B(T),\ w \in A \setminus A(T)} \set{l(v) + l(w) - c(v, w)}$$
and define $l'$ as follows:
$$l'(v) = \begin{cases} l(v) - \delta_l & \text{if } v \in B(T) \\ l(v) + \delta_l & \text{if } v \in A(T) \\ l(v) & \text{otherwise} \end{cases}$$
:::

::: intuition
The slack of an edge is its label sum minus its weight. Take the smallest slack between *B*(*T*) and
the top vertices outside the tree. Lower *B*(*T*) and raise *A*(*T*) by it.
:::

```graph id=a04-hu-improve widget=stepper
caption: One improvement of the labelling. Dashed edges are not in the equality subgraph. The vertices of B(T) and of A(T) have two different fills.
intent: New example for algorithms/04 p47. It continues the opening; the root is b3.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a1 -- b1 [w=1]; a1 -- b2 [w=3 via="(0.54,1.26)"]; a1 -- b3 [w=1 via="(0.72,1.44)"]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]; a2 -- b3 [w=1 via="(3.06,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
class rejected: a1--b1 a1--b2 a1--b3 a2--b1 a2--b3
class matched: a3--b1 a2--b2
mark B: b3 b1
mark A: a3
mark cand: a1--b1 a2--b1 a1--b3 a2--b3
mark new: a1--b1 a2--b1
mark lost: a3--b2
step: The tree from $b_3$ is stuck: $B(T) = \{b_3, b_1\}$, $A(T) = \{a_3\}$.
class color1: b3 b1
class color2: a3
class current: b3
step: The labels, and the four marked edges from $B(T)$ to $a_1$ and $a_2$. Those at $b_1$ have slack 2, those at $b_3$ slack 3, so $\delta_l = 2$.
set a1 [label=0]
set a2 [label=0]
set a3 [label=0]
set b1 [label=3]
set b2 [label=4]
set b3 [label=4]
unclass rejected: a1--b1 a2--b1 a1--b3 a2--b3
class highlight: a1--b1 a2--b1 a1--b3 a2--b3
step: Lower $B(T)$ by 2, raise $A(T)$ by 2. Two edges join the equality subgraph, one leaves.
set a3 [label=2]
set b1 [label=1]
set b3 [label=2]
unclass highlight: a1--b3 a2--b3
class rejected: a1--b3 a2--b3 a3--b2
```

<!-- REVIEW: the slide (04 p48) states the lemma right after the definition of l', so its setting is spelled out here. v in B and w in A is the slide's convention on p47. -->

::: lemma {#lem:matching-lemma-y title="Lemma Y" source="algorithms/04 p48"}
Let $l$ be a feasible labelling, $T$ the current alternating tree for $M$ and $G_l$ with its root
in $B$, and $l'$ the improved labelling. Then $l'$ is a feasible labelling and, for $v \in B$ and
$w \in A$:

1. if $(v, w) \in E_l$ and $v \in B(T)$, $w \in A(T)$, then $(v, w) \in E_{l'}$
2. if $(v, w) \in E_l$ and $v \notin B(T)$, $w \notin A(T)$, then $(v, w) \in E_{l'}$
3. there exists $(v, w) \in E_{l'}$ s.t. $v \in B(T)$ and $w \notin A(T)$
:::

::: intuition
Equality edges inside the tree stay, and so do those that avoid it. At least one equality edge now
leads from *B*(*T*) out of the tree.
:::

```graph id=a04-hu-lemma-y widget=figure
caption: The equality subgraph before and after the improvement. Thick solid edges run inside the tree (part 1), the edge between the two middle vertices avoids it (part 2), the two dashed edges are new and leave the tree (part 3).
intent: New figure for Lemma Y (algorithms/04 p48) on the example above.
panel: Before
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a2 -- b2 [w=4 via="(1.8,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
class color1: b3 b1
class color2: a3
class bold: a3--b1 a3--b3
panel: After
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a1 -- b1 [w=1]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b3 [w=4]
class color1: b3 b1
class color2: a3
class bold: a3--b1 a3--b3
class path: a1--b1 a2--b1
```

The lecture states this without proof.

<!-- REVIEW: the slide (04 p45) writes the improvement as E_l ⊂ E_l' and says it "increases the size of E_l (termination!)". This is false in general: here a3b2 leaves E_l. Lemma Y (p48) does not claim it. Termination is argued by the growing tree, as on p51. -->

::: pitfall
The equality subgraph can [[fig:a04-hu-improve#lost|lose an edge]] between *A*(*T*) and a bottom
vertex outside the tree. What grows is the tree.
:::

## The algorithm

::: algorithm {#alg:hungarian title="HUNGARIAN (Hungarian algorithm)" source="algorithms/04 p49"}
HUNGARIAN($G$)

**Input:** a complete bipartite graph $G$ with $\abs{A} = \abs{B}$ and weights $c$.
**Output:** a max-weight matching $M$ of $G$ (it is perfect).

```pseudo
l ← initial feasible labelling; M ← ∅
T ← ({r}, ∅)                  // where r ∈ B is M-exposed @init
while true do
    while there exists vw ∈ E_l s.t. v ∈ B(T) and w ∉ V(T) do
        if w is M-exposed then
            M ← AUGMENT(vw)                              // @augment
            if there is no M-exposed vertex in G then
                return M          // M is a perfect matching @perfect
            else
                T ← ({r}, ∅)      // where r ∈ B is M-exposed @restart
        else // w is M-covered
            T ← EXTEND(vw)                               // @extend
    δ ← min { l(v) + l(w) − c(v, w) : v ∈ B(T), w ∈ A∖A(T) } // improve l @improve
    for v ∈ B(T) do l(v) ← l(v) − δ
    for v ∈ A(T) do l(v) ← l(v) + δ
```
:::

::: intuition
Search for a perfect matching in the equality subgraph. When the tree is stuck, improve the
labelling and go on with the same tree.
:::

Lines 4–12 are [[alg:perfect-bipartite|PERFECTBIPARTITE]] on the equality edges. Lines 13–15 are
new.

```graph id=a04-hu-player widget=player
caption: HUNGARIAN on our graph. The number at each vertex is its label. Faded edges are not in the equality subgraph. Three augmentations, one improvement; the result weighs 9, and the final labels add up to 9.
intent: New run of algorithms/04 p49 on the graph of the opening. The opening is the state after the second augmentation.
algo: hungarian
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a1 -- b1 [w=1]; a1 -- b2 [w=3 via="(0.54,1.26)"]; a1 -- b3 [w=1 via="(0.72,1.44)"]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]; a2 -- b3 [w=1 via="(3.06,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
```

**Correctness** is similar to [[alg:perfect-blossom|Edmonds' blossom algorithm]], with Lemma Y for the
improvement step. The labelling stays feasible. Parts 1 and 2 keep the tree and $M$ in the equality
subgraph, because an edge of $M$ is in the tree or avoids it. So line 8 returns a perfect matching of
this subgraph, and the Kuhn–Munkres theorem applies.

## Running time

::: theorem {#thm:hungarian-time title="Running time of HUNGARIAN" source="algorithms/04 p51"}
The algorithm HUNGARIAN runs in time $\O(n^3)$.
:::

::: intuition
There are linearly many augmentations. The work between two of them is
quadratic.
:::

We **count augmentations and multiply by the work between two of them**.

:::: walkthrough {for=thm:hungarian-time}
```graph id=a04-hu-cost widget=stepper
caption: The work for the last tree of the run. The vertices of B(T) and of A(T) have two different fills.
intent: New figure on the graph of the opening, for the counting argument of algorithms/04 p51.
layout: fixed
a1 @(0, 1.8) [label="$a_1$"]; a2 @(1.8, 1.8) [label="$a_2$"]; a3 @(3.6, 1.8) [label="$a_3$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(1.8, 0) [label="$b_2$"]; b3 @(3.6, 0) [label="$b_3$"]
a1 -- b1 [w=1]; a1 -- b2 [w=3 via="(0.54,1.26)"]; a1 -- b3 [w=1 via="(0.72,1.44)"]
a2 -- b1 [w=1 via="(0.54,0.54)"]; a2 -- b2 [w=4 via="(1.8,0.54)"]; a2 -- b3 [w=1 via="(3.06,0.54)"]
a3 -- b1 [w=3 via="(2.88,1.44)"]; a3 -- b2 [w=4 via="(3.06,1.26)"]; a3 -- b3 [w=4]
class rejected: a1--b1 a1--b2 a1--b3 a2--b1 a2--b3
class matched: a3--b1 a2--b2
mark exposed: a1 b3
mark T: a3--b3 a3--b1 b1 b3 a3
mark new: a1--b1 a2--b1
mark slack: a1 a2
mark scan: a1--b1 a2--b1
mark P: a3--b3 a3--b1 a1--b1
step: Before the third augmentation, two vertices (ringed) are exposed.
class current: a1 b3
step: The tree is stuck. The improvement turns two dashed edges into equality edges (marked).
class color1: b3 b1
class color2: a3
unclass rejected: a1--b1 a2--b1
class rejected: a3--b2
class highlight: a1--b1 a2--b1
step: Before the improvement: the top vertices outside the tree store their smallest slacks, 2 and 2.
unclass highlight: a1--b1 a2--b1
unclass rejected: a3--b2
class rejected: a1--b1 a2--b1
set a1 [label=2]
set a2 [label=2]
step: These numbers were updated when $b_1$ joined $B(T)$, along its two edges out of the tree.
unclass rejected: a1--b1 a2--b1
class highlight: a1--b1 a2--b1
step: After the improvement, the augmentation swaps along a path with 3 edges.
set a1 [label="$a_1$"]
set a2 [label="$a_2$"]
unclass highlight: a1--b1 a2--b1
class rejected: a3--b2
unclass matched: a3--b1
class matched: a3--b3 a1--b1
class path: a3--b3 a3--b1 a1--b1
unclass current: a1 b3
```

::: step
Each augmentation covers two [[fig:a04-hu-cost#exposed|exposed vertices]], and covered vertices
stay covered. So there are at most $n/2$ augmentations, which is $\O(n)$. Here: 6 vertices, 3
augmentations.
:::

::: step
Between two augmentations we grow [[fig:a04-hu-cost#T|one tree]]. After each improvement, part 3 of
Lemma Y gives [[fig:a04-hu-cost#new|an equality edge]] out of it, so we extend the tree or augment. A
tree has at most $n$ vertices, so there are $\O(n)$ improvements.
:::

::: step
One improvement costs $\O(n)$: each top vertex outside the tree stores
[[fig:a04-hu-cost#slack|its smallest slack]] to *B*(*T*), and $\delta$ is the minimum of these
numbers. We subtract it from each of them and change the labels. All improvements: $\O(n^2)$.
:::

::: step
Constructing the tree costs $\O(m)$, as each edge is considered once. A new tree starts with the
slacks at $r$. When $v$ joins *B*(*T*), we update them along [[fig:a04-hu-cost#scan|its edges]] and
store the best $v$.
Line 4 looks for a stored 0, in linear time per extension, augmentation or improvement.
:::

::: step
The augmentation costs linear time, limited by [[fig:a04-hu-cost#P|the path]]. Since $m \le n^2$, the
work between two augmentations is quadratic. The total is $\O(n^3)$. The initial labelling reads each
edge once, which is less.
:::
::::

::: proof {title="Proof of the running time" for=thm:hungarian-time}
There are $\O(n)$ augmentation steps, because each augmentation decreases the number of exposed
vertices. Between each two augmentations we have to do the following.

- Improve the labelling $l$: $\O(n^2)$. This can occur $\O(n)$ times, as each improvement allows us
  to extend the alternating tree (or to augment) in the next step, by part 3 of Lemma Y. The cost is
  $\O(n)$ each: for every $w \in A \setminus A(T)$ we store
  $s(w) = \min_{v \in B(T)} \set{l(v) + l(w) - c(v, w)}$, together with a vertex $v$ that attains the
  minimum. Then $\delta_l$ is the minimum of the
  numbers $s(w)$, and the improvement subtracts $\delta_l$ from each $s(w)$ and changes the labels
  in $T$.
- Construct the tree $T$: $\O(m)$. For a new tree $T = (\set{r}, \emptyset)$ we set
  $s(w) = l(r) + l(w) - c(r, w)$ for all $w \in A$, in $\O(n)$. Each edge is considered once: when $v$
  joins $B(T)$, we update $s(w)$ and its stored vertex for the edges $vw$. An edge of $G_l$ from $B(T)$
  to $w \notin V(T)$ exists iff $s(w) = 0$. Then the stored $v$ gives the edge $vw$ for AUGMENT or
  EXTEND. So each test on line 4 costs $\O(n)$, and there are $\O(n)$ tests.
- Perform the augmentation: $\O(n)$, limited by the length of the path.

Since $m \le n^2$, this is $\O(n^2)$ between two augmentations, and $\O(n) \cdot \O(n^2) = \O(n^3)$
in total. The initial labelling takes $\O(m)$.
:::

## Check yourself

:::: quiz {#q:a04-hu-delta}
The labels are 0 on top, 4 at $b_1$ and 3 at $b_2$. The tree from $b_2$ contains $a_1$ and $b_1$ and
is stuck. What is $\delta$?

```graph id=a04-hu-quiz widget=figure
caption: A weighted complete bipartite graph with two vertices on each side and a matching of one edge.
intent: New figure for the quiz, small enough to compute the minimum by hand.
layout: fixed
a1 @(0, 1.5) [label="$a_1$"]; a2 @(2.4, 1.5) [label="$a_2$"]
b1 @(0, 0) [label="$b_1$"]; b2 @(2.4, 0) [label="$b_2$"]
b1 -- a1 [w=4 class=matched]; a1 -- b2 [w=3 via="(0.72,1.05)"]; b1 -- a2 [w=1 via="(1.68,1.05)"]; a2 -- b2 [w=1]
```

- [ ] 1
- [x] 2
- [ ] 3

::: explanation
The only top vertex outside the tree is $a_2$. The slack of $b_2a_2$ is $3 + 0 - 1 = 2$, the slack
of $b_1a_2$ is $4 + 0 - 1 = 3$. The minimum is 2. Now $b_2a_2$ is an equality edge, and the
algorithm augments along it.
:::
::::

:::: quiz {#q:a04-hu-lost-edge}
Which equality edge can disappear when we improve the labelling?

- [ ] An edge of the tree
- [ ] An edge of the matching
- [x] An edge between *A*(*T*) and a bottom vertex outside the tree

::: explanation
There one label rises and the other does not change, so the sum gets larger than the weight. Tree
edges stay by part 1 of Lemma Y. An edge of $M$ is in the tree (part 1) or avoids it (part 2).
:::
::::
