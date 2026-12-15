---
title: Maximum-weight independent set on trees
course: algorithms
chapter: tree-dp
order: 2
lectures: [a05]
goal: Solve maximum-weight independent set on a tree with two values per vertex in post-order, explain why it works, and reuse the method.
needs: [algorithms/tree-dp/independent-set-on-trees, theory/trees/leaves]
stage: taught
priority: must
long: true # two walkthroughs (Lemma MwISt and the recurrences), the worked table and the reusable recipe
status: reviewed
---

This is the tree of the [[alg:forest-independent-set|previous page]], and now every vertex has a
weight. Each circle shows the name and then the weight: $g$ weighs 11 and $j$ weighs 8. We want
an independent set of maximum total weight.

```graph id=a05-mwis-opening widget=figure
caption: The tree of the lecture with its weights. Each label is the vertex name followed by its weight, so g11 is the vertex g of weight 11.
intent: The demonstration tree of algorithms/05 p9 with its weights, vertex names as on the previous page. Same tree as the player below.
layout: tree root=r
vertex-label: "{id}{w}"
r [w=10]; a [w=5]; b [w=8]; c [w=4]; d [w=4]; e [w=9]; f [w=3]; g [w=11]; h [w=2]; i [w=7]; j [w=8]
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

The leaf rule of the previous page, always take a leaf, now fails. It allows us to take the
leaf $j$. But $j$
blocks $g$, which is heavier. Every best set here leaves $j$ out: the best set with $j$
weighs 43, the best set overall weighs 46.

So we stop deciding early. Instead, every vertex computes two numbers for the part of the tree
below it: the best weight if it is in the set, and the best weight if it is not. Its parent
needs only these two numbers from each child. We start at the leaves and finish at the root.

## Maximum-weight independent set

::: definition {#def:maximum-weight-independent-set title="Maximum-Weight Independent Set" defines="Maximum-Weight Independent Set, maximum-weight independent set" source="algorithms/05 p8"}
**Maximum-Weight Independent Set.**
Input: Graph $G$, weight function $w : V(G) \to \mathbb{R}^+$.
Task: Find an independent set $S \subseteq V(G)$ such that the value $\sum_{v \in S} w(v)$ is maximized.
:::

::: intuition
The same task as [[def:maximum-independent-set|maximum independent set]], but every vertex
counts with its weight. With all weights 1 it is the old problem. All weights are positive.
:::

## What remains of the leaf rule

::: lemma {#lem:mwist title="Lemma MwISt" source="algorithms/05 p8"}
If $S$ is a maximum-weight independent set and $(u, v) \in E(G)$ s.t. $v$ is a leaf, then
either $u \in S$ or all leaf children of $u$ are in $S$.
:::

::: intuition
The tree is rooted: the leaf children of $u$ are its children that are leaves. If $u$ is out,
any one missing leaf could join for free and add weight.
:::

The lecture says the proof is similar to [[lem:mist|Lemma MISt]]. It repeats the case of that
proof where the neighbour is not in the set. It is an **adding argument**: if a leaf can join
the set, the set was not the heaviest.

:::: walkthrough {for=lem:mwist}
```graph id=a05-mwist-add widget=stepper
caption: If u is not in S, a leaf child x of u that is missing from S can join it.
intent: New small tree; the weights are those of the subtree of a on algorithms/05 p9, with r renamed p. The lecture has no drawing for this proof (algorithms/05 p8).
layout: fixed
vertex-label: "{id}{w}"
p [w=10] @(0, 1.3); u [w=5] @(1.2, 1.3); v [w=4] @(0.4, 0.65); d [w=4] @(1.6, 0.65); x [w=9] @(2.8, 0.65); h [w=2] @(1.2, 0); i [w=7] @(2, 0)
p -- u; u -- v; u -- d; u -- x; d -- h; d -- i
mark v: v
mark u: u
mark x: x
mark S: p v h i
step: The leaf v and its neighbour u. Assume u is not in S.
class current: v
class bold: u u--v
step: Suppose a leaf child x of u is missing from S (S is drawn filled).
class highlight: p v h i
class visited: x
step: The only neighbour of x is u, which is outside S, so x can join.
class muted: p--u u--d u--v d--h d--i
step: S with x added is independent and heavier: S was not maximum.
class highlight: x
unclass muted: p--u u--d u--v d--h d--i
```

::: step
Let $S$ be a maximum-weight independent set and [[fig:a05-mwist-add#v|$v$]] a leaf with
neighbour [[fig:a05-mwist-add#u|$u$]]. If $u$ is in $S$, the lemma holds. So assume that $u$
is not in $S$. We must show that every leaf child of $u$ is in $S$.
:::

::: step
Suppose some leaf child [[fig:a05-mwist-add#x|$x$]] of $u$ is not in $S$; $x$ may be $v$
itself. The picture shows such a set [[fig:a05-mwist-add#S|$S$]], here $\set{p, v, h, i}$ of
weight 23. Step 4 shows that it cannot be maximum.
:::

::: step
Since $x$ is a leaf, its only edge goes to $u$. Here we use that $x$ is a leaf. And $u$ is not
in $S$. So no edge joins $x$ to a vertex of $S$, as in the first case of Lemma MISt.
:::

::: step
So $S$ with $x$ added is still independent. Its weight grows by the weight of $x$, which is
positive: here we use that all weights are positive. So $S$ was not maximum, a contradiction.
Here: 32 against 23.
:::
::::

::: proof {for=lem:mwist}
Similar to Lemma MISt.
:::

The lemma tells us what a best set does at a leaf only when $u$ is out. Whether $u$ is in
depends on the rest of the tree. So we compute both possibilities.

## Two values per vertex

Recall the [[def:rooted-tree-notation|subtree]] $T_u$: the vertex $u$ and everything that hangs
below it.

::: definition {#def:opt-in-out title="Dynamic programming for maximum-weight independent set" defines="OPT_in, OPT_out" source="algorithms/05 p10"}
Process the tree from leaves to root. For each vertex $u$ compute the following two values:

- $\mathrm{OPT}_{\mathrm{in}}(u)$ – max-weight of an independent set of $T_u$ containing $u$
- $\mathrm{OPT}_{\mathrm{out}}(u)$ – max-weight of an independent set of $T_u$ not containing $u$

Computing OPT:

$$\mathrm{OPT}_{\mathrm{in}}(u) = w(u) + \sum_{v \in \mathrm{children}(u)} \mathrm{OPT}_{\mathrm{out}}(v)$$

$$\mathrm{OPT}_{\mathrm{out}}(u) = \sum_{v \in \mathrm{children}(u)} \max(\mathrm{OPT}_{\mathrm{in}}(v), \mathrm{OPT}_{\mathrm{out}}(v))$$
:::

::: intuition
Each vertex reports two numbers about its own subtree $T_u$: the
best weight with $u$ in the set, and the best weight with $u$ out. We call them the in-value
and the out-value.
:::

## Why the recurrences hold

The lecture gives the reason in one line: the parts of $T_u$ below $u$ meet only at $u$. We
**split** the subtree at $u$ and solve each part on its own.

:::: walkthrough
```graph id=a05-mwis-recurrence widget=stepper
caption: The subtree of a from the opening tree: deleting a leaves one subtree per child.
intent: The subtree T_a of the tree of algorithms/05 p9; it illustrates "why does it work?" of algorithms/05 p12 for the recurrences of p10, which have no drawing.
layout: fixed
vertex-label: "{id}{w}"
a [w=5] @(1.5, 1.3); c [w=4] @(0.3, 0.65); d [w=4] @(1.5, 0.65); e [w=9] @(2.7, 0.65); h [w=2] @(1, 0); i [w=7] @(2, 0)
a -- c; a -- d; a -- e; d -- h; d -- i
mark u: a
mark children: c d e
mark Td: d h i d--h d--i
mark leaves: c e h i
step: Delete u: one subtree per child is left, and no edge joins two of them.
class dashed: a--c a--d a--e
class color1: c
class color2: d h i d--h d--i
class color3: e
step: Put u in the set: no child may join.
class highlight: a
class rejected: c d e
step: In each part take the best set without the top vertex of the part, and add up.
class highlight: h i
step: Leave u out: in each part take the better of the two values.
unclass highlight: a
unclass rejected: c d e
class muted: a
class highlight: c e
step: A leaf has no children: in-value is its weight, out-value 0.
unclass highlight: c e h i
unclass muted: a
class current: c e h i
```

::: step
Take a vertex [[fig:a05-mwis-recurrence#u|$u$]], here $a$, and delete it from $T_u$. One subtree $T_v$
is left for each [[fig:a05-mwis-recurrence#children|child]] $v$. No edge joins two of them:
in a tree, every path between them runs through $u$. Here the parts are $T_c$,
[[fig:a05-mwis-recurrence#Td|$T_d$]] and $T_e$.
:::

::: step
Put $u$ into the set. Its children are its neighbours, so none of them may join. Inside each
$T_v$ we need an independent set without $v$. The best weight of such a set is, by
definition, the out-value of $v$.
:::

::: step
The parts do not interact: an edge that leaves $T_v$ goes from $v$ to $u$, and $v$ is out. So
the best sets of the parts, together with $u$, form an independent set. Conversely, any such
set splits into these pieces. This gives the first recurrence. Here: 5 + 0 + 9 + 0 = 14.
:::

::: step
Now leave $u$ out. Nothing forces a child in or out, so in each $T_v$ we take the better of
the in-value and the out-value of $v$. The parts again do not interact, because $u$ is out.
This is the second recurrence. Here: 4 + 9 + 9 = 22.
:::

::: step
A [[fig:a05-mwis-recurrence#leaves|leaf]] $v$ has no children, so $T_v$ is $v$ alone and both
sums are empty. Taking $v$ gives its weight, leaving it out gives 0. These are the values the
algorithm starts with. Here $c$: 4 and 0.
:::
::::

## The algorithm

A vertex needs the values of all its children first. A **post-order** gives exactly that:
every vertex comes after all vertices below it.

::: algorithm {#alg:tree-mwis title="MAXIMUM-WEIGHT-INDEPENDENT-SET" source="algorithms/05 p11"}
```pseudo
MAXIMUM-WEIGHT-INDEPENDENT-SET(T)
forall vertices u ∈ T in a post-order do
    if u is a leaf then
        M_in[u] ← w(u)                                        // @leaf
        M_out[u] ← 0
    else
        M_in[u] ← w(u) + Σ_{v ∈ children(u)} M_out[v]         // @inner
        M_out[u] ← Σ_{v ∈ children(u)} max(M_in[v], M_out[v])
return max(M_in[r], M_out[r])                                 // @return
```

Comments:

- $M_{\mathrm{in}}$ and $M_{\mathrm{out}}$ – arrays of size $n$
- it is easy to reconstruct the solution (by recording the best solution in each step)
- the time complexity is $O(n)$
:::

::: intuition
Fill a table with two rows, in and out, one column per vertex, from the leaves up. The best
set either takes the root or not, so the answer is the larger of its two entries.
:::

Step through the algorithm on the opening tree. Each vertex gets a badge with its two values
when the algorithm reaches it.

```graph id=a05-mwis-player widget=player
caption: MAXIMUM-WEIGHT-INDEPENDENT-SET on the tree of the lecture. The answer is 46, with the set r, c, e, f, g, h, i.
intent: Algorithm player on the demonstration tree of algorithms/05 p9 with its weights; the post-order visits children in the order of the edge list.
algo: tree-mwis
layout: tree root=r
vertex-label: "{id}{w}"
r [w=10]; a [w=5]; b [w=8]; c [w=4]; d [w=4]; e [w=9]; f [w=3]; g [w=11]; h [w=2]; i [w=7]; j [w=8]
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

This is the filled table, in the order of the player:

| vertex | c | h | i | d | e | a | f | j | g | b | r |
|---|---|---|---|---|---|---|---|---|---|---|---|
| in | 4 | 2 | 7 | 4 | 9 | 14 | 3 | 8 | 11 | 16 | 46 |
| out | 0 | 0 | 0 | 9 | 0 | 22 | 0 | 0 | 8 | 14 | 38 |

The answer is the larger value at $r$: 46.

**Recovering the set.** The table holds weights, not the set. We read the set from the root
down, parents before children, with one rule for every vertex $u$:

- if the parent of $u$ is in the set, $u$ is out;
- otherwise (also for the root) $u$ is in exactly when its in-value is at least its out-value.
  On a tie we take $u$; both choices give the same weight.

Here $r$ is in (46 against 38), so $a$ and $b$ are out. Their children decide freely: $c$,
$e$, $f$ are in, $d$ is out (4 against 9), $g$ is in (11 against 8). Then $h$ and $i$ are in,
and $j$ is out because $g$ is in. We get $r, c, e, f, g, h, i$, of weight 46.

**Running time.** The post-order takes $O(n)$ time. At a vertex $u$ the work is one step per
child. Every vertex except the root is the child of exactly one vertex. So all sums together
have $n - 1$ terms, and the whole table costs $O(n)$.

::: pitfall
When $u$ is out, its children are free, not forced in. The out-value takes the better of
both values of each child. Here $d$ is out, and so is its parent $a$: the better choice is
the pair $h$, $i$.
:::

::: pitfall
The answer is the larger of the two values at the root, not its in-value. In the exercise
below the best set leaves the root out.
:::

## The method: dynamic programming on trees

::: algorithm {#alg:tree-dp title="Dynamic programming on trees" source="algorithms/05 p12"}
Generic algorithm:

1. start in the leaves – compute the values there
2. having computed the values for all children of a vertex $v$, merge them together to obtain a solution for $v$ ($T_v$)
3. read the answer from the solution for $r$ ($T_r$)

Why does it work?

- the components of $T \setminus v$ can interact only through $v$ (removing $v$ disconnects the graph)
- the subproblems for the components of $T \setminus v$ are fully determined by the fact what happens to $v$ w.r.t. the problem we are solving (in the case of independent set: is $v$ in the set or not?)
:::

::: intuition
A vertex is the only bridge between the subtrees of its children. Once we fix what happens
at the vertex, each subtree is a separate smaller problem.
:::

The page used this method in six moves. Each move is a question you answer for a new problem:

1. **States.** What can happen at $v$? For independent set: $v$ is in or out. One value per
   case, for the subtree $T_v$.
2. **Recurrence.** How do the values of the children give the value of $v$? Each case of $v$
   says which cases of a child are allowed. Our remark, not on the slides: a case may need a
   condition on all children together, such as "at least one child is in". Do not try every
   child in turn. Sum the best allowed value of each child, then add the smallest extra cost
   of forcing one child into the required case. This stays linear in the number of children.
3. **Base case.** What are the values at a leaf? Here its weight and 0. Our remark: a case
   that cannot happen gets the value $\infty$ when we minimise ($-\infty$ when we maximise).
   For example, a leaf has no child that could help it.
4. **Order.** Children before parents: a post-order.
5. **Answer.** Combine the values at the root $r$. Here the larger of the two. Our remark: a
   case that still waits for help from a parent is invalid at the root, because the root has
   no parent. Take the best only over the valid cases.
6. **Running time.** Constant work per child gives $O(n)$ in total.

Then recover the solution from the table, top-down, and argue correctness as in the
walkthrough above: the parts meet only at $v$.

## Check yourself

```graph id=a05-ex-mwis widget=exercise
task: select-vertices
prompt: Select an independent set of maximum total weight. Each label is the vertex name followed by its weight.
check: is-max-weight-independent-set
hint: Compute the in-value and the out-value of every vertex from the leaves up. Then read the set from the root down.
solution: $p$, $y$, $z$, of weight 11. The root $q$ has in-value 10 and out-value 11, so $q$ is out. Then $p$ (6 against 2) is in, and $x$ (2 against 5) is out. The children of $p$ must stay out, so $s$ and $t$ are out. The children of $x$ decide freely: $y$ (4 against 0) and $z$ (1 against 0) are in.
layout: tree root=q
vertex-label: "{id}{w}"
q [w=3]; p [w=6]; x [w=2]; s [w=1]; t [w=1]; y [w=4]; z [w=1]
q -- p; q -- x; p -- s; p -- t; x -- y; x -- z
```

:::: quiz {#q:a05-mwis-b}
In the opening tree, $b$ (weight 8) has the children $f$ (weight 3, a leaf) and $g$ (weight
11), and $g$ has the leaf child $j$ (weight 8). What are the two values of $b$?

- [x] in-value 16, out-value 14
- [ ] in-value 8, out-value 14
- [ ] in-value 16, out-value 22

::: explanation
First the children: $f$ has 3 and 0; $g$ has $11 + 0 = 11$ and 8. The in-value of $b$ is
$8 + 0 + 8 = 16$: both children out. The out-value is $\max(3, 0) + \max(11, 8) = 14$.
:::
::::

:::: quiz {#q:a05-mwis-out}
A student writes the out-value of $u$ as the sum of the in-values of its children. Why is
this wrong?

- [ ] It counts the weight of $u$ twice.
- [x] A child of an excluded vertex may also be out; the formula forces every child in.
- [ ] It is correct only when $u$ is the root.

::: explanation
When $u$ is out, a child may be in or out, whichever is better. In the opening tree, $a$ is
out and its child $d$ is out too: the out-value of $d$ (9) beats its in-value (4).
:::
::::

## More

The slides apply this method on trees only to the independent set. The next part of the
lecture uses the same idea on tree decompositions, where a whole bag plays the part of $v$.

For practice: the sample exam asks for a linear-time tree algorithm for **minimum-weight
dominating set** (every vertex is in $S$ or has a neighbour in $S$; minimise the weight of
$S$). The slides do not solve it, so this page leaves it to you. Go through the six moves.
For move 1, "in or out" is not enough: an out-vertex must also know whether it is already
dominated. The figure names the three states; the recurrences are your exercise.

```graph id=a05-domset-states widget=figure
caption: A dominating set S = {a, f} (filled), seen from each subtree. Filled: in S. Thick ring: out of S, dominated by a child. Dashed ring: out of S and not dominated inside its own subtree, so its parent must be in S.
intent: New figure for practice (the slides have no dominating-set example); it names the three states per vertex for sample-exam Q3 without giving the recurrences.
layout: tree root=r
r [class=path]; a [class=highlight]; b [class=path]; c [class=frontier]; e [class=frontier]; f [class=highlight]
r -- a; r -- b; a -- c; a -- e; b -- f
```
