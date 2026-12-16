---
title: Dynamic programming on nice decompositions
course: algorithms
chapter: treewidth
order: 6
lectures: [a05]
goal: Write the equations for Leaf, Introduce, Forget and Join nodes for independent set and 3-colouring, and design such a program for a new problem.
needs: [algorithms/treewidth/tree-decompositions, algorithms/treewidth/tree-width, algorithms/treewidth/separation, algorithms/treewidth/independent-set-on-tree-decompositions, algorithms/treewidth/nice-tree-decompositions]
stage: taught
priority: must
status: reviewed
long: true # two problems with four node types each, plus the idea for a third (slides p44-48, p57)
---

Our independent-set algorithm compares every set of a node with every set of each child. In the
tree below, neighbouring bags differ in at most one vertex. What is left to compute at one node?

```graph id=a05-ndp-opening widget=figure
caption: A graph with weights and a nice tree decomposition of width 2. Each label in the graph is the vertex name followed by its weight. The root is the leftmost node, and children are to the right of their parent.
intent: New running example of this page; the lecture has no graph on p44-47. No vertex is called c, because c is a colouring from p45 on.
layout: fixed
panel: graph G
vertex-label: "{id}{w}"
a [w=3] @(0, 0.5); b [w=6] @(1, 1); d [w=4] @(1, 0); e [w=7] @(2, 0.5)
a -- b; a -- d; b -- d; b -- e; d -- e
panel: nice tree T
r [bag="b d" label="bd"] @(0, 0.5)
p4 [bag="b d" label="bd"] @(0.75, 1); p3 [bag="a b d" label="abd"] @(1.5, 1); p2 [bag="a b" label="ab"] @(2.25, 1); p1 [bag="a" label="a"] @(3, 1)
q4 [bag="b d" label="bd"] @(0.75, 0); q3 [bag="b d e" label="bde"] @(1.5, 0); q2 [bag="b e" label="be"] @(2.25, 0); q1 [bag="e" label="e"] @(3, 0)
r -- p4; p4 -- p3; p3 -- p2; p2 -- p1; r -- q4; q4 -- q3; q3 -- q2; q2 -- q1
```

Read the upper branch from its leaf: start with $a$, add $b$, add $d$, drop $a$. The root joins both
branches. These are the four types of a [[def:nice-tree-decomposition|nice tree decomposition]]. So
we need only four small rules. (The graph has no vertex $c$: later, $c$ is a colouring.)

## Independent set

The values are [[def:td-mwis-values|those of the general algorithm]]: one value for each subset
$U$ of the bag. If $U$ contains an edge, we now write $-\infty$ ("no such set").

::: observation {#obs:nice-td-mwis title="Maximum-weight independent set on nice tree decompositions" source="algorithms/05 p44"}
Let $t$ be a node of a nice tree decomposition and $U \subseteq X_t$.

- **Leaf**: no children, $X_t = \{v\}$. Trivial: $M_t(\emptyset) = 0$ and $M_t(\{v\}) = w(v)$.
- **Introduce**: one child $t'$, $X_t = X_{t'} \cup \{v\}$ for some $v \notin X_{t'}$
  $$M_t(U) = \begin{cases} M_{t'}(U) & \text{if } v \notin U \\ M_{t'}(U \setminus \{v\}) + w(v) & \text{if } v \in U \text{, no neighbour in } U \\ -\infty & \text{if } U \text{ contains } v \text{ and its neighbour} \end{cases}$$
- **Forget**: one child $t'$, $X_t = X_{t'} \setminus \{v\}$ for some $v \in X_{t'}$
  $$M_t(U) = \max(M_{t'}(U), M_{t'}(U \cup \{v\}))$$
- **Join**: two children $t_1, t_2$, $X_t = X_{t_1} = X_{t_2}$
  $$M_t(U) = M_{t_1}(U) + M_{t_2}(U) - w(U)$$
:::

The lecture states this without proof.

::: intuition
Introduce: the new vertex is out, or it is in and adds its weight, if it has no neighbour in $U$.
Forget: the vertex leaves the bag, so we take the better of "out" and "in". Join: add both sides, and
subtract the weight that both have counted.
:::

We fill the tables **from the leaves to the root** and apply one rule at each node.

:::: walkthrough
```graph id=a05-ndp-mwis widget=stepper
caption: The nice tree of the example, root on the left. The node with a thick border is being computed; filled nodes with a thin border are done.
intent: New worked run of the equations of algorithms/05 p44 on the tree of a05-ndp-opening. The complete tables are in the text below.
layout: fixed
r [label="bd"] @(0, 0.5)
p4 [label="bd"] @(0.75, 1); p3 [label="abd"] @(1.5, 1); p2 [label="ab"] @(2.25, 1); p1 [label="a"] @(3, 1)
q4 [label="bd"] @(0.75, 0); q3 [label="bde"] @(1.5, 0); q2 [label="be"] @(2.25, 0); q1 [label="e"] @(3, 0)
r -- p4; p4 -- p3; p3 -- p2; p2 -- p1; r -- q4; q4 -- q3; q3 -- q2; q2 -- q1
mark leaf: p1
mark ab: p2
mark abd: p3
mark forget: p4
mark lower: q1 q2 q3 q4
mark root: r
step: Leaf a: values 0 and 3.
class highlight: p1
step: Introduce b: the set {b} gets 0 + 6 = 6.
unclass highlight: p1
class done: p1
class highlight: p2
class bold: p2--p1
step: Introduce d: the set {d} gets 0 + 4 = 4.
unclass highlight: p2
unclass bold: p2--p1
class done: p2
class highlight: p3
class bold: p3--p2
step: Forget a: the empty set gets max(0, 3) = 3.
unclass highlight: p3
unclass bold: p3--p2
class done: p3
class highlight: p4
class bold: p4--p3
step: The lower branch works in the same way, with e.
unclass highlight: p4
unclass bold: p4--p3
class done: p4
class highlight: q1 q2 q3 q4
step: Join: the empty set gets 3 + 7 - 0 = 10.
unclass highlight: q1 q2 q3 q4
class done: q1 q2 q3 q4
class highlight: r
class bold: r--p4 r--q4
```

::: step
[[fig:a05-ndp-mwis#leaf|The Leaf node]] knows only the vertex $a$. If $a$ is out, the value is 0.
If $a$ is in, the value is its weight, 3.
:::

::: step
[[fig:a05-ndp-mwis#ab|The node ab]] introduces $b$. The sets without $b$ keep their values 0 and 3.
The set with $b$ alone gets 0 plus the weight of $b$: 6. The set with $a$ and $b$ contains an edge,
so it gets $-\infty$.
:::

::: step
[[fig:a05-ndp-mwis#abd|The node abd]] introduces $d$. Why do we look for neighbours of $d$ only in
the bag? By the tree property $d$ is in no bag further down. So $d$ and a neighbour meet in this
bag or outside this subtree. A neighbour that also occurs below is then in this bag, again by the tree
property.
:::

::: step
[[fig:a05-ndp-mwis#forget|The next node]] forgets $a$. For the empty set, $a$ may still be in or out
below: values 3 and 0. We take 3. For the set $b$ we compare 6 with $-\infty$ and keep 6; for $d$ we
keep 4.
:::

::: step
[[fig:a05-ndp-mwis#lower|The lower branch]] has the same shape, with $e$ of weight 7 in place of $a$.
Its last node gets 7 for the empty set, 6 for $b$ and 4 for $d$.
:::

::: step
[[fig:a05-ndp-mwis#root|The root]] joins both sides. By [[lem:node-separation|node separation]] they
share only the bag, and no edge joins $a$ and $e$. So we may add: 3 + 7 = 10. For the set $b$
both sides contain the weight 6, so we subtract it once: 6 + 6 − 6 = 6.
:::
::::

| node | values |
|---|---|
| a | ∅: 0, a: 3 |
| ab | ∅: 0, a: 3, b: 6 |
| abd | ∅: 0, a: 3, b: 6, d: 4 |
| bd (upper) | ∅: 3, b: 6, d: 4 |
| e | ∅: 0, e: 7 |
| be | ∅: 0, b: 6, e: 7 |
| bde | ∅: 0, b: 6, d: 4, e: 7 |
| bd (lower) | ∅: 7, b: 6, d: 4 |
| bd (root) | ∅: 10, b: 6, d: 4 |

Sets that are not listed have the value $-\infty$. The answer is the largest value at the root:
10, for the set $a$, $e$.

## 3-colouring

For another problem, only the stored information changes.

::: definition {#def:td-3-colouring-values title="3-colouring on tree decompositions: the values" defines="3-Colouring, E_t(c)" source="algorithms/05 p45"}
**3-Colouring.** Input: a graph $G$. Task: colour the vertices of $G$ using 3 colours in such a way
that no edge has both ends of the same colour.

For any node $t$ (i.e. any bag $X_t$) and any colouring $c \colon X_t \to \{1, 2, 3\}$ we compute the
value
$$E_t(c) = \begin{cases} \text{True} & \text{if } c \text{ can be extended to a 3-colouring of } G_t \\ \text{False} & \text{otherwise} \end{cases}$$
:::

::: intuition
Fix the colours in the bag. Can we colour all vertices below the bag so that no edge fails? The
table stores only yes or no.
:::

```graph id=a05-ndp-extend widget=figure
caption: Two colourings of the bag bd, at the upper child of the root. The number after the name is the colour. In the first panel the colour 3 is free for a, so the value is True. In the second panel the dashed edge bd has two equal ends, so the value is False.
intent: New example and non-example for the values of algorithms/05 p45, on the part of a05-ndp-opening below the upper child of the root.
layout: fixed
panel: True: b = 1, d = 2
vertex-label: "{id}{col}"
a [col=3 class=color3] @(0, 0.5); b [col=1 class=color1] @(1, 1); d [col=2 class=color2] @(1, 0)
a -- b; a -- d; b -- d
panel: False: b = 1, d = 1
vertex-label: "{id}{col}"
a @(0, 0.5); b [col=1 class=color1] @(1, 1); d [col=1 class=color1] @(1, 0)
a -- b; a -- d; b -- d [class="bold rejected"]
```

::: observation {#obs:td-3-colouring title="3-colouring on nice tree decompositions" source="algorithms/05 p46–47"}
Let $t$ be a node of a nice tree decomposition and $c \colon X_t \to \{1, 2, 3\}$.

- **Leaf**: no children, $|X_t| = 1$. Trivial: $E_t(c) = \text{True}$.
- **Introduce**: one child $t'$, $X_t = X_{t'} \cup \{v\}$ for some $v \notin X_{t'}$
  $$E_t(c) = \begin{cases} \text{False} & \text{if } c(v) = c(u) \text{ for some neighbour } u \in X_t \text{ of } v \\ E_{t'}(c') & \text{otherwise} \end{cases}$$
  where $c'$ is $c$ restricted to $X_{t'}$.
- **Forget**: one child $t'$, $X_t = X_{t'} \setminus \{v\}$ for some $v \in X_{t'}$. Then
  $E_t(c) = \text{True}$ iff $E_{t'}(c') = \text{True}$ for some extension $c'$ of $c$ (there are
  three extensions of $c$ to $X_{t'}$).
- **Join**: two children $t_1, t_2$, $X_t = X_{t_1} = X_{t_2}$
  $$E_t(c) = E_{t_1}(c) \wedge E_{t_2}(c)$$

For a nice tree decomposition of width $k$ with $O(n)$ nodes the total time is
$O(3^{k+1} \cdot n)$, i.e. $f(k) \cdot O(n)$. Here the time for one colouring, which depends only on
$k$, counts as a constant.
:::

<!-- REVIEW: algorithms/05 p47 says "each such colouring can be checked in a constant time (i.e. the time depends only on k)". The convention is written into the statement, because the bound does not show this factor, which is O(k). The slide does not say how many nodes T has; O(n) is the hypothesis of p41-42. "u ∈ X_t" is added: c is defined only on the bag. -->

::: intuition
Introduce checks the edges from the new vertex to the bag. Forget tries the three colours for the
vertex that leaves. Join needs a yes from both sides.
:::

We compute **one value of the root**, top down: $b$ has colour 1, $d$ has colour 2.

:::: walkthrough
```graph id=a05-ndp-colour widget=stepper
caption: One colouring of the root bag bd. The number after a name is its colour; a dashed edge has two equal ends.
intent: New worked example for the equations of algorithms/05 p46 on the graph of a05-ndp-opening. The tree cannot be shown next to the graph in a stepper.
layout: fixed
vertex-label: "{id}{col}"
a @(0, 0.5); b @(1, 1); d @(1, 0); e @(2, 0.5)
a -- b; a -- d; b -- d; b -- e; d -- e
mark bag: b d
mark a: a
mark e: e
step: The root is a Join node. Both sides must answer True.
set b [col=1]
set d [col=2]
class color1: b
class color2: d
step: Upper side, a = 1: the edge ab fails.
class muted: e b--e d--e
set a [col=1]
class color1: a
class bold: a--b
class rejected: a--b
step: Upper side, a = 2: the edge ad fails.
unclass color1: a
unclass bold: a--b
unclass rejected: a--b
set a [col=2]
class color2: a
class bold: a--d
class rejected: a--d
step: Upper side, a = 3: no edge fails. True.
unclass color2: a
unclass bold: a--d
unclass rejected: a--d
set a [col=3]
class color3: a
step: Lower side, e = 3: True. So the root has the value True.
unclass muted: e b--e d--e
set e [col=3]
class color3: e
```

::: step
The root is a Join node with the bag [[fig:a05-ndp-colour#bag|$b$, $d$]]. Both children have the same
bag, so both get the same colouring. The two sides share only the bag, and no edge runs between
them outside it. So we can colour them separately, and the root needs True from both.
:::

::: step
The upper child forgets [[fig:a05-ndp-colour#a|$a$]]. So we try the three colours of $a$. First
colour 1: $a$ and $b$ are adjacent and both have colour 1. The node ab, which introduces $b$, answers
False.
:::

::: step
Now colour 2. This time $a$ and $d$ are equal. The node abd introduces $d$ and compares it with its
neighbours $a$ and $b$ in the bag. It answers False.
:::

::: step
Now colour 3. The node abd finds no conflict, so it asks its child ab about $a$ and $b$ alone. No
conflict either, and the Leaf says True. One extension is enough: the upper child answers True.
:::

::: step
The lower side is the same with [[fig:a05-ndp-colour#e|$e$]]: colour 3 works. Both children answer
True, so the root does too. One True at the root is enough: the graph has a 3-colouring.
:::
::::

::: pitfall
Forget is an "or" over three extensions. Join is an "and" over two children.
:::

### Running time

The lecture gives no proof of the equations. For the time we **count** colourings and the work per
colouring.

:::: walkthrough {for=obs:td-3-colouring}
```graph id=a05-ndp-time widget=stepper
caption: Where the time goes in the nice tree of the example. Children are to the right of their parent.
intent: New figure for the complexity argument of algorithms/05 p47, which has no drawing; the tree of a05-ndp-opening.
layout: fixed
r [label="bd"] @(0, 0.5)
p4 [label="bd"] @(0.75, 1); p3 [label="abd"] @(1.5, 1); p2 [label="ab"] @(2.25, 1); p1 [label="a"] @(3, 1)
q4 [label="bd"] @(0.75, 0); q3 [label="bde"] @(1.5, 0); q2 [label="be"] @(2.25, 0); q1 [label="e"] @(3, 0)
r -- p4; p4 -- p3; p3 -- p2; p2 -- p1; r -- q4; q4 -- q3; q3 -- q2; q2 -- q1
mark t: p3
mark leaves: p1 q1
mark intro: p2 p3 q2 q3
mark forget: p4 q4
mark root: r
step: One node t: at most 27 colourings here.
class highlight: p3
step: Leaf nodes: nothing to check.
unclass highlight: p3
class color1: p1 q1
step: Introduce nodes: compare v with the rest of the bag, then read one value.
unclass color1: p1 q1
class color2: p2 p3 q2 q3
class bold: p2--p1 p3--p2 q2--q1 q3--q2
step: Forget nodes: read three values.
unclass color2: p2 p3 q2 q3
unclass bold: p2--p1 p3--p2 q2--q1 q3--q2
class color3: p4 q4
class bold: p4--p3 q4--q3
step: Join nodes: read two values.
unclass color3: p4 q4
unclass bold: p4--p3 q4--q3
class color4: r
class bold: r--p4 r--q4
step: All nodes: multiply by O(n).
unclass color4: r
unclass bold: r--p4 r--q4
class color1: r p1 p2 p3 p4 q1 q2 q3 q4
step: The answer: is some value of the root True?
unclass color1: p1 p2 p3 p4 q1 q2 q3 q4 r
class highlight: r
```

::: step
Take one node [[fig:a05-ndp-time#t|$t$]]. The width is $k$, so the bag has at most $k+1$ vertices.
Each vertex gets one of 3 colours. So there are at most $3^{k+1}$ colourings. Here: 27.
:::

::: step
Now fix one colouring. We write it down, and find its place in the table, in $O(k)$ steps. At a
[[fig:a05-ndp-time#leaves|Leaf]] the value is True, so there is nothing more to do.
:::

::: step
At an [[fig:a05-ndp-time#intro|Introduce node]] we compare the new vertex $v$ with the at most $k$
other vertices of the bag: adjacent, and the same colour? We assume that one adjacency test takes
constant time. Then we read one value of the child: $O(k)$ steps.
:::

::: step
At a [[fig:a05-ndp-time#forget|Forget node]] the missing vertex has three possible colours. We read
three values of the child, again in $O(k)$ steps.
:::

::: step
At a [[fig:a05-ndp-time#root|Join node]] we read one value from each child. So for every type the
time per colouring depends only on $k$ and counts as a constant.
:::

::: step
One node now costs $O(3^{k+1})$. Here we use the hypothesis that the tree has $O(n)$ nodes. We
multiply and get the bound.
:::

::: step
At the root $G_t$ is the whole graph. So $G$ has a 3-colouring if and only if
[[fig:a05-ndp-time#root|the root]] has a True. We look through one table, at the cost of one node.
:::
::::

::: proof {title="Proof of the running time" for=obs:td-3-colouring}
We test in constant time whether two vertices are adjacent. The values of a node $t$ are stored in a
table indexed by the colourings of $X_t$.

- For each node $t$ there are at most $3^{k+1}$ colourings, since $|X_t| \le k+1$ and each vertex has
  one of 3 colours.
- Each such colouring $c$ can be checked in a constant time, i.e. the time depends only on $k$.
  Writing down a colouring of a bag and finding its place in the table takes $O(k)$.
  - Leaf: the value is True.
  - Introduce: we compare $v$ with the at most $k$ other vertices of $X_t$ and read one value of $t'$.
  - Forget: we read the values of the three extensions of $c$ at $t'$.
  - Join: we read one value of $t_1$ and one value of $t_2$.
- So each node needs time $O(3^{k+1})$, and the $O(n)$ nodes need $O(3^{k+1} \cdot n)$.
- For the root $r$ we have $G_r = G$. So $G$ has a 3-colouring if and only if $E_r(c) = \text{True}$
  for some $c$. We test this in time $O(3^{k+1})$.

Total time: $O(3^{k+1} \cdot n)$, i.e. $f(k) \cdot O(n)$.
:::

A nice decomposition made by [[lem:nice-td-conversion|the conversion]] can have about $k$ times more
nodes. This is one more factor that depends only on $k$.

## More colours

::: theorem {#thm:td-colouring-time title="c-Colouring and ChromaticNumber on tree decompositions" source="algorithms/05 p47"}
Given a tree decomposition of width $k$ with $O(n)$ nodes,

- $c$-Colouring can be solved in time $O(c^k \cdot n)$,
- ChromaticNumber can be solved in time $O(k^k \cdot n)$.
:::

<!-- REVIEW: two theorems of algorithms/05 p47 in one container. As for 3-colouring, the bounds count factors such as c and poly(k) (c^{k+1} instead of c^k colourings, the work per colouring, O(kn) nodes of a nice decomposition) as constants; the text below says so. "With O(n) nodes" is added: the slide gives no number of nodes, but a decomposition can have arbitrarily many (repeated bags), and then the time is not bounded in k, c and n. Same hypothesis as on p41-42 and in the lemma of p49. -->

The lecture gives no proof, only a hint: **every graph of tree-width $k$ can be coloured with $k+1$
colours.**

::: intuition
Replace the 3 colours by $c$ colours. For the chromatic number, the smallest number of colours, try
1 colour, 2 colours, and so on. By the hint we stop at $k+1$ at the latest.
:::

As before, the bounds leave out smaller factors that depend only on $k$ and $c$.

```graph id=a05-ndp-chromatic widget=figure
caption: The example graph has a decomposition of width 2, so 3 colours are enough. One colour fails on every edge. With two colours an edge of each triangle fails; here it is bd in both. The number after the name is the colour.
intent: New example for the hint of algorithms/05 p47 on the graph of a05-ndp-opening.
layout: fixed
panel: 1 colour
vertex-label: "{id}{col}"
a [col=1 class=color1] @(0, 0.5); b [col=1 class=color1] @(1, 1); d [col=1 class=color1] @(1, 0); e [col=1 class=color1] @(2, 0.5)
a -- b [class=rejected]; a -- d [class=rejected]; b -- d [class=rejected]; b -- e [class=rejected]; d -- e [class=rejected]
panel: 2 colours
vertex-label: "{id}{col}"
a [col=2 class=color2] @(0, 0.5); b [col=1 class=color1] @(1, 1); d [col=1 class=color1] @(1, 0); e [col=2 class=color2] @(2, 0.5)
a -- b; a -- d; b -- d [class=rejected]; b -- e; d -- e
panel: 3 colours
vertex-label: "{id}{col}"
a [col=3 class=color3] @(0, 0.5); b [col=1 class=color1] @(1, 1); d [col=2 class=color2] @(1, 0); e [col=3 class=color3] @(2, 0.5)
a -- b; a -- d; b -- d; b -- e; d -- e
```

::: pitfall
The letter $c$ has two meanings: a colouring of the bag in the table, the number of colours in the
theorem.
:::

## The cookbook

Many NP-hard problems can be solved in linear or polynomial time on graphs of bounded tree-width.
The recipe:

1. Work on a nice tree decomposition.
2. Find out which information about the partial solution below a node must be stored. *For
   3-colouring: which colourings of the bag can be extended.*
3. Show how to compute it from the information of the children, separately for Leaf, Introduce,
   Forget and Join nodes.
4. Show how to obtain the solution from the information at the root. *For 3-colouring: is there a
   True?*

## Hamiltonian cycle: what to store

Here point 2 needs more than the state of each vertex.

::: definition {#def:td-hamiltonian-subproblems title="Hamiltonian cycle on nice tree decompositions: the subproblems" defines="subproblems of Hamiltonian cycle, (X_t^0, X_t^1, X_t^2, M)" source="algorithms/05 p57"}
**Hamiltonian cycle.** Input: a graph $G = (V, E)$. Task: find a cycle (closed path) which visits each
vertex of $V$ exactly once.

Let $H$ be a Hamiltonian cycle and $t$ a node such that $G_t$ does not contain all vertices of $G$.
Then $H[G_t]$, the part of $H$ inside $G_t$, is a set of paths with endpoints in $X_t$ (a path may be a
single vertex).

- For a given $H$, the bag $X_t$ can be partitioned by the degrees in $H[G_t]$:
  - $X_t^0$ – the vertices of degree 0
  - $X_t^1$ – the vertices of degree 1
  - $X_t^2$ – the vertices of degree 2
- For the vertices in $X_t^1$ there is a matching $M$: it pairs the two ends of each path. (A path
  starting in a vertex of $X_t^1$ can leave $G_t$ only through a vertex of $X_t$.)

The **subproblems** for $t$ are the tuples $(X_t^0, X_t^1, X_t^2, M)$. For $k \ge 2$ there are at most
$3^k \cdot k^k$ of them for each node $t$.
:::

<!-- REVIEW: additions to algorithms/05 p57. (1) If G_t contains all vertices (for instance at the root), H[G_t] is the cycle H itself, not a set of paths. (2) The bound 3^k·k^k needs k ≥ 2: for k = 1 a bag of two vertices has 5 tuples, more than 3. -->

::: intuition
Cut the cycle at the bag: pieces of it remain below. For each bag vertex we store how many of its
two cycle edges are already there. For the open ends we store which two belong to the same piece.
:::

We take the a–h graph of the chapter without $h$, which has only one neighbour. Let $t$ be a node
with the bag $b$, $c$, $f$, and with $a$ and $e$ below it.

```graph id=a05-ndp-ham widget=stepper
caption: A Hamiltonian cycle and its part below a node t with the bag bcf.
intent: New example for the idea of algorithms/05 p57 on the graph of p29 without h; the lecture did its demonstration on the blackboard only.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7); e @(0, 0); f @(1, 0); g @(2, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g
step: The thick edges form a Hamiltonian cycle H: a, b, e, f, g, d, c and back to a.
class bold: a--b b--e e--f f--g d--g c--d a--c
step: Below t we see only a, b, c, e, f. One path of H is left: c, a, b, e, f.
class muted: d g c--d d--f d--g f--g
step: The bag vertex b has degree 2. No bag vertex has degree 0.
class color2: b
step: The bag vertices c and f have degree 1. They are the ends of the path, so M pairs c with f.
class color1: c f
```

Why pairs? If we later join $c$ to $f$, the path closes to a cycle. This is allowed only when all
vertices are visited.

The lecture gives only this idea and no equations for the four node types.

## Check yourself

:::: quiz {#q:a05-ndp-join}
At a Join node we compute the value of a set $U$ of weight 5. The children have the values 12 and 9
for $U$. What is the value at the Join node?

- [ ] 21
- [x] 16
- [ ] 12

::: explanation
Both children count the weight 5 of $U$. So the value is $12 + 9 - 5 = 16$.
:::
::::

:::: quiz {#q:a05-ndp-conflict}
A colouring of the root bag of our example gives $b$ and $d$ the same colour. At which node type does
the algorithm notice that the edge $bd$ fails?

- [ ] Join
- [ ] Forget
- [x] Introduce

::: explanation
Only Introduce nodes compare colours. The node abd introduces $d$ and finds its neighbour $b$ in the
bag with the same colour. Forget and Join nodes only read the values of their children.
:::
::::

:::: quiz {#q:a05-ndp-count}
A nice tree decomposition has width 3. How many colourings does the 3-colouring algorithm check at
most for one node?

- [ ] 27
- [ ] 64
- [x] 81

::: explanation
A bag has at most $3 + 1 = 4$ vertices, and each has one of 3 colours: $3^4 = 81$.
:::
::::

:::: quiz {#q:a05-ndp-degree}
A Leaf node has the bag $\{a\}$. In which of the three sets is $a$ for the Hamiltonian cycle problem
(the graph has at least 3 vertices)?

- [x] degree 0
- [ ] degree 1
- [ ] degree 2

::: explanation
Below a Leaf node there is only the vertex $a$ and no edge. So no edge of $H$ is there yet, and $a$ has
degree 0.
:::
::::
