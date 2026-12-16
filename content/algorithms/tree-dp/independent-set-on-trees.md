---
title: Maximum independent set on trees
course: algorithms
chapter: tree-dp
order: 1
lectures: [a05]
goal: Use rooted-tree notation, prove that some maximum independent set contains a given leaf, and run FOREST-INDEPENDENT-SET with its correctness argument.
needs: [theory/basics/cliques-and-independent-sets, theory/trees/leaves, theory/trees/forests-and-trees]
stage: taught
priority: must
long: true # three walkthroughs: the two cases of Lemma MISt and the correctness of the algorithm
status: reviewed
---

Here is a tree with 11 vertices, hung from the top vertex $r$. The task: choose as many of its
vertices as possible so that no two chosen vertices are joined by an edge. Such a set is an
[[def:clique|independent set]]. On a general graph, finding the largest one is a hard problem.
On a tree, where do we start?

```graph id=a05-mis-opening widget=figure
caption: A tree with 11 vertices, drawn with r at the top. How many vertices can we pick so that no two are adjacent?
intent: The tree of algorithms/05 p9 without its weights; the vertex names are new. Same tree as the player below.
layout: tree root=r
r; a; b; c; d; e; f; g; h; i; j
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

Start at the bottom. A [[def:leaf|leaf]] such as $c$ has only one neighbour, $a$. Choosing $c$
rules out only $a$. Choosing $a$ instead would rule out its four neighbours. So the leaf is never
the worse choice. We choose it, delete it and its neighbour, and repeat on what is left. The rest of
the page makes this exact and proves it.

## Rooted trees

::: definition {#def:rooted-tree-notation title="Tree terminology and notation" defines="parent, children, root, subtree rooted at v" source="algorithms/05 p5"}
$T$ – tree, $F$ – forest, $G$ – graph. We consider all trees to be rooted:

- $\mathrm{parent}(v)$ – the neighbour of $v$ closest to the root
- $\mathrm{children}(v)$ – the other neighbours of $v$
- $r(T)$ – the root of $T$ (often just $r$)
- $T_v$ – the subtree of $T$ rooted at $v$ (which means $T_r = T$)
:::

::: intuition
Pick one vertex as the root and hang the tree from it. Each other vertex has one neighbour
above it, its parent, and the neighbours below it are its children. The subtree $T_v$ is $v$
and everything that hangs below $v$.
:::

```graph id=a05-rooted-notation widget=figure
caption: The root r is ringed. The parent of d is a (thick), its children are h and i (filled). The subtree with root d is the marked part.
intent: Same tree as the opening (algorithms/05 p9 without weights); the marks illustrate the notation of algorithms/05 p5, which has no drawing.
layout: tree root=r
r [class=current]; a [class=bold]; b; c; d [class=highlight]; e; f; g; h [class=visited]; i [class=visited]; j
r -- a; r -- b; a -- c; a -- d [class=bold]; a -- e; b -- f; b -- g; d -- h [class=highlight]; d -- i [class=highlight]; g -- j
mark root: r
mark parent: a
mark children: h i
mark subtree: d h i d--h d--i
```

In the figure, [[fig:a05-rooted-notation#root|the root]] is $r$. The vertex $d$ has
[[fig:a05-rooted-notation#parent|parent $a$]] and [[fig:a05-rooted-notation#children|children
$h$ and $i$]]. The [[fig:a05-rooted-notation#subtree|subtree $T_d$]] has three vertices:
$d$ and its two children. A leaf other than the root has no children.

## Maximum independent set

::: definition {#def:maximum-independent-set title="Maximum Independent Set" defines="Maximum Independent Set, maximum independent set" source="algorithms/05 p3, p6"}
**Maximum Independent Set.**
Input: Graph $G$.
Task: Compute the maximum size of a set $S \subseteq V(G)$ such that no two vertices in $S$ share an edge.
:::

::: intuition
A set with no edge inside it is an [[def:clique|independent set]]. We want one that is as
large as possible. On general graphs this is NP-hard; on trees it is fast.
:::

## Leaves are safe

::: lemma {#lem:mist title="Lemma MISt" source="algorithms/05 p6"}
If $v$ is a leaf, then there exists a maximum independent set in $G$ containing $v$.
:::

::: intuition
The name MISt is short for Maximum Independent Set on trees. Some best set takes the leaf. Whatever a best set does at a leaf, we can change it to take the
leaf and lose nothing.
:::

## Why it is true

The proof is an **exchange argument**. We take a maximum independent set $S$ without $v$ and look
at the one neighbour $u$ of $v$. There are two cases. If $u$ is not in the set, we can add the
leaf, so the set was not maximum.

:::: walkthrough {for=lem:mist}
```graph id=a05-mist-add widget=stepper
caption: Case u not in S: the leaf v can join S.
intent: New small tree; the lecture has no drawing for this proof (algorithms/05 p6).
layout: fixed
u @(1.5, 1.3); v @(0, 0.65); c @(1.5, 0.65); x @(3, 0.65); d @(1, 0); e @(2, 0); y @(3, 0)
u -- v; u -- c; u -- x; c -- d; c -- e; x -- y
mark v: v
mark u: u
mark S: d e y
mark new: v
step: The leaf v and its only neighbour u, the parent of v.
class current: v
class bold: u u--v
step: S is an independent set without v and without u (filled).
class highlight: d e y
step: The only neighbour of v is outside S, so v can join.
class muted: u--c u--x c--d c--e x--y
step: S with v added is independent and larger: S was not maximum.
class highlight: v
unclass muted: u--c u--x c--d c--e x--y
```

::: step
Let [[fig:a05-mist-add#v|$v$]] be a leaf. It has exactly one neighbour,
[[fig:a05-mist-add#u|$u$]]; the proof calls it the parent of $v$. If $v$ is the root with one
neighbour, $u$ is its child instead; the proof never uses which. If some maximum independent set
contains $v$, we are done. So assume that none does.
:::

::: step
Let [[fig:a05-mist-add#S|$S$]] be a maximum independent set. By our assumption $v$ is not in
$S$. In this first case, $u$ is not in $S$ either. The picture shows such a set, $\set{d, e, y}$;
step 4 shows why it cannot be maximum.
:::

::: step
Every edge at $v$ goes to $u$, because $v$ is a leaf. Here we use the hypothesis. Since this
neighbour is not in the set, no edge joins [[fig:a05-mist-add#new|$v$]] to a vertex of $S$.
:::

::: step
So $S$ with $v$ added is still independent, and it has one vertex more. Then the set was not
maximum: a contradiction. This case cannot happen. Here: 4 vertices against 3.
:::
::::

In the second case $u$ is in $S$. We **swap** it for the leaf: the size stays the same, and now the
set contains $v$.

:::: walkthrough {for=lem:mist}
```graph id=a05-mist-swap widget=stepper
caption: Case u in S: swapping u and v keeps the size.
intent: Same new tree as the previous walkthrough; the lecture has no drawing (algorithms/05 p6).
layout: fixed
u @(1.5, 1.3); v @(0, 0.65); c @(1.5, 0.65); x @(3, 0.65); d @(1, 0); e @(2, 0); y @(3, 0)
u -- v; u -- c; u -- x; c -- d; c -- e; x -- y
mark S: u d e y
mark u: u
mark v: v
mark rest: d e y
step: A maximum independent set S (filled) that contains u, not v.
class highlight: u d e y
class current: v
step: Remove u from S: what is left is still independent.
unclass highlight: u
class muted: u
step: Add v: its only neighbour u is no longer in the set.
class highlight: v
step: The new set has the same size as S and contains v.
unclass current: v
class bold: v d e y
```

::: step
Now let [[fig:a05-mist-swap#S|$S$]] be a maximum independent set without $v$ that contains
[[fig:a05-mist-swap#u|$u$]]. Here $S = \set{u, d, e, y}$ has 4 vertices, and no independent set
of this tree has more.
:::

::: step
We remove $u$. A subset of an independent set is independent, because removing vertices
creates no edge inside the set. [[fig:a05-mist-swap#rest|The rest]] has one vertex less.
:::

::: step
We add [[fig:a05-mist-swap#v|$v$]]. Its only neighbour is $u$, again because it is a leaf,
and $u$ has just left. So no edge joins $v$ to the set, and the set stays independent.
:::

::: step
We removed one vertex and added one, so the new set has the size of $S$. It is a maximum
independent set, and it contains $v$. Here we get $\set{v, d, e, y}$, again 4.
:::
::::

::: proof {for=lem:mist}
- let $S$ be a maximum independent set not containing $v$
- let $u$ be the parent of $v$
  - $u \notin S$ – then $S$ is not maximal, contradiction
  - $u \in S$ – swapping $u$ and $v$ gives us an independent set of the same cardinality
:::

The proof says "not maximal": no vertex can be added to $S$. Here both readings hold. Adding
$v$ gives a larger independent set, so $S$ is neither maximal nor maximum.

The proof never uses the rest of the tree. It only needs that $v$ has exactly one neighbour. So
the lemma holds for a leaf of a [[def:forest-tree|forest]] as well, and the algorithm below
relies on that.

## The algorithm

The lemma says: take a leaf. Its neighbour $u$ can then never join, so we delete both and
repeat.

::: algorithm {#alg:forest-independent-set title="FOREST-INDEPENDENT-SET" source="algorithms/05 p7"}
```pseudo
S ← ∅                                           // @init
while V(F) ≠ ∅ do
    v ← any leaf of F                  // there must be at least two
    u ← the unique vertex s.t. (u, v) ∈ E(F)
    S ← S ∪ {v}                                 // @add
    F ← F \ {u, v}
return S                                        // @return
```
:::

::: intuition
Repeat: pick a leaf, keep it, throw away the leaf and its neighbour. Deleting a vertex from a
tree may disconnect it. This is the reason the algorithm runs on forests.
:::

The player runs the algorithm on the opening tree. It always takes the first leaf in the order
$r, a, b, \dots, j$. Watch the tree fall apart into pieces.

```graph id=a05-forest-mis-player widget=player
caption: FOREST-INDEPENDENT-SET on the opening tree. It takes c, r, e, f, g, h, i: 7 vertices, a maximum independent set.
intent: Algorithm player on the tree of algorithms/05 p9 without weights. The leaf order (first leaf by name) is the player's choice.
algo: forest-independent-set
layout: tree root=r
r; a; b; c; d; e; f; g; h; i; j
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; d -- h; d -- i; g -- j
```

After the first round, $c$ and $a$ are gone. The rest falls apart into three pieces:
$\set{r, b, f, g, j}$, $\set{d, h, i}$ and $e$, which is already isolated: it has no
neighbour at all. Now the root $r$ is a leaf. Later $f$ and $i$ become isolated too. The player
takes isolated vertices by the rule in [Isolated vertices](#isolated-vertices).

## Why it is correct

The lecture says: correct "by Lemma MISt". Here is how the lemma gives correctness. We show
that **one round loses nothing**, then repeat the argument for the smaller forest. Write
$\alpha(F)$ for the size of a maximum independent set of $F$.

:::: walkthrough
```graph id=a05-forest-mis-round widget=stepper
caption: One round of the algorithm: a maximum independent set of F is v plus a maximum independent set of what is left.
intent: Same new tree as the proof of the lemma; the lecture argues correctness in one line (algorithms/05 p7).
layout: fixed
u @(1.5, 1.3); v @(0, 0.65); c @(1.5, 0.65); x @(3, 0.65); d @(1, 0); e @(2, 0); y @(3, 0)
u -- v; u -- c; u -- x; c -- d; c -- e; x -- y
mark v: v
mark u: u
mark S: v d e y
mark rest: c d e x y
step: The algorithm picks the leaf v; u is its neighbour.
class current: v
class bold: u u--v
step: By the lemma, a maximum independent set S of F contains v.
class highlight: v d e y
step: Delete u and v. S without v lies in what is left, which is a forest.
class muted: u v u--v u--c u--x
step: Any independent set of what is left, plus v, is independent in F.
class visited: c d e x y
step: So keeping v and solving the rest is optimal. Repeat on the smaller forest.
unclass visited: c d e x y
class bold: d e y
```

::: step
The algorithm picks a leaf [[fig:a05-forest-mis-round#v|$v$]] of $F$ and its unique
neighbour [[fig:a05-forest-mis-round#u|$u$]]. Write $F'$ for the forest without these two vertices. Here
a maximum independent set of $F$ has 4 vertices.
:::

::: step
By [[lem:mist|Lemma MISt]], applied to the forest $F$, some maximum independent set
[[fig:a05-forest-mis-round#S|$S$]] of $F$ contains $v$. Then $u$ is not in the set, because the two
are adjacent. Here $S = \set{v, d, e, y}$.
:::

::: step
So $S$ without $v$ lies in [[fig:a05-forest-mis-round#rest|$F'$]] and is independent there.
So $F'$ has an independent set with one vertex less than $S$. Here $F'$ has two pieces:
deleting $u$ split the tree.
:::

::: step
Conversely, take any independent set of $F'$ and add $v$. The only neighbour of $v$ is
$u$, which is not in $F'$. So the set stays independent in the whole forest. A maximum independent set of
$F$ is at least one larger than one of $F'$.
:::

::: step
Both bounds together give $\alpha(F) = \alpha(F') + 1$. Here: 4 and 3. The algorithm adds $v$
and goes on with $F'$, which has fewer vertices. By induction on the number of vertices, it
returns a maximum independent set. The isolated case is in the next section.
:::
::::

## Isolated vertices

<!-- REVIEW: this section fills a gap of algorithms/05 p7. Lines 3 and 4 assume a leaf and its neighbour; once only isolated vertices are left there is neither. The rule below is what the player does; the slide does not state it. -->

An isolated vertex has degree 0, so it is not a leaf. Line 3 picks "any leaf of
$F$", with the comment "there must be at least two". That is true while $F$ has an edge: a
component with an edge is a tree with at least two vertices, and it has two leaves. It is false
once only isolated vertices are left. Then line 3 finds no leaf, and line 4 would find no $u$.

```graph id=a05-isolated-stuck widget=stepper
caption: The end of the player's run on the opening tree: after one more round, only the isolated vertex i is left.
intent: The last two rounds of the player above (tree of algorithms/05 p9); the stuck state shows the gap in the slide's pseudocode.
layout: fixed
h @(0, 0); d @(1, 0); i @(2, 0)
h -- d; d -- i
step: Left of the opening tree after five rounds: the path h, d, i.
step: Line 3 picks the leaf h; line 4 gives d. Keep h, delete h and d.
class highlight: h
class muted: d h--d d--i
step: Only i is left. It has degree 0: line 3 finds no leaf.
class current: i
step: The rule: keep i and delete only i. Now F is empty.
unclass current: i
class highlight: i
```

The rule: when $F$ has an isolated vertex $v$, add $v$ to $S$ and delete only $v$. This is
correct. An isolated vertex has no neighbour, so adding it to an independent set keeps the set
independent. So every maximum independent set contains it, and
$\alpha(F) = \alpha(F - v) + 1$. The induction above goes through with $F - v$ in place of $F'$.

**Running time.** Write $n$ for the number of vertices of $F$. Each iteration removes two
vertices, $u$ and $v$, or one when $v$ is isolated. So there are at most $n$ iterations.
Deleting $u$ also deletes its edges, so it costs time proportional to the degree of $u$, not a
constant.

In a forest the degrees add up to twice the number of edges, at most $2(n - 1)$. So all
deletions together take $O(n)$ time. The lecture says only that "we need to manage $F$
efficiently". This needs the current degree of each vertex and a list of the vertices of
degree at most 1, so isolated vertices from the start are on it too. When a deletion drops a
degree to 1 or 0, the vertex joins the list. A vertex taken off the list that is already deleted
is skipped.

::: pitfall
The lemma says that **some** maximum independent set contains the leaf $v$, not every one. On
the path $a, b, c, d$ with leaf $a$, the set $\set{b, d}$ is maximum and does not contain $a$.
The set $\set{a, c}$ is maximum too, and it contains $a$.
:::

```graph id=a05-path-two-maxima widget=figure
caption: Two maximum independent sets of the path a, b, c, d, each with 2 vertices (filled). Only the first contains the leaf a.
intent: New figure for the pitfall: the lemma claims existence, not that every maximum set contains the leaf.
layout: fixed
panel: contains a
a @(0, 0) [class=highlight]; b @(1, 0); c @(2, 0) [class=highlight]; d @(3, 0)
a -- b; b -- c; c -- d
panel: avoids a
a @(0, 0); b @(1, 0) [class=highlight]; c @(2, 0); d @(3, 0) [class=highlight]
a -- b; b -- c; c -- d
```

::: pitfall
The comment "there must be at least two" in line 3 is false once only isolated vertices are
left: then there is no leaf at all. Without the rule for [isolated vertices](#isolated-vertices)
the loop gets stuck with vertices still in $F$.
:::

## Check yourself

```graph id=a05-ex-mis widget=exercise
task: select-vertices
prompt: Select a maximum independent set of this tree.
check: is-max-weight-independent-set
hint: Start at a leaf: take it, and cross out its neighbour. Repeat on what is left.
solution: For example $p$, $s$, $t$, $w$, $y$: take the leaves $p$, $s$, $t$, $w$ and $y$; their neighbours $q$, $r$ and $x$ are crossed out. No independent set of this tree has 6 vertices.
layout: tree root=q
q; p; r; s; t; x; w; y
q -- p; q -- r; r -- s; r -- t; q -- x; x -- w; x -- y
```

:::: quiz {#q:a05-mis-path}
FOREST-INDEPENDENT-SET runs on the path $1, 2, 3, 4, 5$ and picks the leaf 1 first. How many
iterations does it make, and how large is $S$?

- [ ] 2 iterations; $S$ has 2 vertices
- [x] 3 iterations; $S$ has 3 vertices
- [ ] 5 iterations; $S$ has 3 vertices

::: explanation
Round 1 keeps 1 and deletes 1 and 2. On the path $3, 4, 5$, round 2 keeps a leaf, say 3, and
deletes 3 and 4. Vertex 5 is left alone. It is isolated, not a leaf, so round 3 keeps it by
the rule for [isolated vertices](#isolated-vertices). So $S = \set{1, 3, 5}$.
:::
::::

```graph id=a05-path-run widget=stepper
caption: The run of the quiz on the path 1, 2, 3, 4, 5: three iterations, S = {1, 3, 5}.
intent: New figure; the answer to the quiz above.
layout: fixed
1 @(0, 0); 2 @(0.95, 0); 3 @(1.9, 0); 4 @(2.85, 0); 5 @(3.8, 0)
1 -- 2; 2 -- 3; 3 -- 4; 4 -- 5
step: F is the path; S is empty.
step: Iteration 1: keep the leaf 1, delete 1 and 2.
class highlight: 1
class muted: 2 1--2 2--3
step: Iteration 2: keep the leaf 3, delete 3 and 4.
class highlight: 3
class muted: 4 3--4 4--5
step: Iteration 3: 5 is isolated; keep it and delete it. S has 3 vertices.
class highlight: 5
```

:::: quiz {#q:a05-mist-claim}
What does Lemma MISt say about a leaf $v$?

- [ ] Every maximum independent set contains $v$.
- [x] Some maximum independent set contains $v$.
- [ ] Some maximum independent set contains $v$ and its parent.

::: explanation
The proof swaps $u$ for $v$ in a maximum independent set $S$. This builds a different maximum
set; it does not show that $S$ itself contained $v$. The parent and $v$ are adjacent, so no
independent set contains both.
:::
::::

## More

The next step of the lecture gives each vertex a weight and asks for an independent set of
maximum total weight. Taking a leaf is then no longer safe: a heavy parent may be worth more.
The lecture solves this with dynamic programming over the rooted tree, processing the
vertices from the leaves up to the root and using the notation $T_v$ and
$\mathrm{children}(v)$ of this page.
