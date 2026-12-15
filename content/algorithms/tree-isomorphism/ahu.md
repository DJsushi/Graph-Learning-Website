---
title: "The AHU algorithm"
course: algorithms
chapter: tree-isomorphism
order: 3
lectures: [a07]
goal: Run the AHU algorithm level by level on two rooted trees, say why it is correct, and show that it runs in linear time.
needs: [algorithms/tree-isomorphism/rooted-tree-isomorphism]
stage: taught
priority: nice
long: true # the slide example as a hand-run table, the correctness argument and the linear-time proof on one page
status: reviewed
---

The lecture draws two rooted trees with 13 vertices each. Are they isomorphic as rooted trees?

```graph id=a07-ahu-trees widget=figure
caption: The two trees of the AHU example. The first is the tree of the canonical-names example; the second is drawn with its subtrees in another order.
intent: Transcription of slides 07 p19 and p20 (same drawings; the vertex names are new: the first tree keeps the names of a07-knuth-codes, the second uses the capital letters of the matching vertices, as the opening of the previous page does).
layout: fixed
panel: $T_1$, root $r$
r @(3.2, 2.4); a @(1.2, 1.6); b @(5, 1.6)
c @(0.4, 0.8); d @(1.2, 0.8); e @(2, 0.8); f @(4, 0.8); g @(5, 0.8); h @(6, 0.8)
i @(3.6, 0); j @(4.4, 0); k @(5.6, 0); l @(6.4, 0)
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; b -- h; f -- i; f -- j; h -- k; h -- l
class highlight: r
panel: $T_2$, root $R$
R @(3.7, 2.4); B @(2.2, 1.6); A @(5.2, 1.6)
F @(0.8, 0.8); H @(2.4, 0.8); G @(3.4, 0.8); C @(4.4, 0.8); D @(5.2, 0.8); E @(6, 0.8)
I @(0.4, 0); J @(1.2, 0); K @(2, 0); L @(2.8, 0)
R -- B; R -- A; B -- F; B -- H; B -- G; F -- I; F -- J; H -- K; H -- L; A -- C; A -- D; A -- E
class highlight: R
```

The [[def:knuth-code|canonical names]] answer it: both roots get
`(((()())(()())())(()()()))`. But each such name has 26 characters, and the names grow with
the tree. The fix of the lecture: replace each name by a small number.

## Short names

Two vertices on the same level with the same canonical name get the same number. A leaf gets 0.
The other names on a level get 1, 2, 3, and so on, in the sorted order of their tuples. A vertex is then described by the sorted
list of its children's numbers: a short tuple instead of a long string.

```graph id=a07-short-names widget=stepper
caption: Short names on the first tree, from the deepest level up. Each vertex label is replaced by its number.
intent: The tree of slide 07 p17 (the same drawing as slides 13 and 19, positions of a07-knuth-codes). The slide shows the tree without numbers; the numbers are computed by the steps.
layout: fixed
r @(3.2, 2.4); a @(1.2, 1.6); b @(5, 1.6)
c @(0.4, 0.8); d @(1.2, 0.8); e @(2, 0.8); f @(4, 0.8); g @(5, 0.8); h @(6, 0.8)
i @(3.6, 0); j @(4.4, 0); k @(5.6, 0); l @(6.4, 0)
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; b -- h; f -- i; f -- j; h -- k; h -- l
mark fh: f h
step: Level 3: the leaves i, j, k, l get 0.
set i [label=0 class=visited]
set j [label=0 class=visited]
set k [label=0 class=visited]
set l [label=0 class=visited]
step: Level 2: the leaves c, d, e, g get 0; f and h have the tuple (0,0) and get 1.
set c [label=0 class=visited]
set d [label=0 class=visited]
set e [label=0 class=visited]
set g [label=0 class=visited]
set f [label=1 class=current]
set h [label=1 class=current]
step: Level 1: a has (0,0,0) and gets 1; b has (0,1,1) and gets 2.
unclass current: f h
class visited: f h
set a [label=1 class=current]
set b [label=2 class=current]
step: Level 0: r has (1,2) and gets 1.
unclass current: a b
class visited: a b
set r [label=1 class=current]
```

[[fig:a07-short-names#fh|The vertices $f$ and $h$]] both have the name `(()())`, so both get 1.
The number 1 on level 2 and the number 1 on level 1 stand for different names. That is
harmless: the algorithm only compares numbers on one level.

| level | vertex | name | sorted children's numbers | number |
|---|---|---|---|---|
| 3 | $i$, $j$, $k$, $l$ | `()` | leaf | 0 |
| 2 | $c$, $d$, $e$, $g$ | `()` | leaf | 0 |
| 2 | $f$, $h$ | `(()())` | (0, 0) | 1 |
| 1 | $a$ | `(()()())` | (0, 0, 0) | 1 |
| 1 | $b$ | `((()())(()())())` | (0, 1, 1) | 2 |
| 0 | $r$ | the 26 characters above | (1, 2) | 1 |

## The algorithm

Aho, Hopcroft and Ullman compute these numbers on both trees at once, level by level. On each
level they compare the two trees.

::: algorithm {#alg:ahu title="Aho–Hopcroft–Ullman (AHU) algorithm" source="algorithms/07 p18"}
```pseudo
AHU(T_1, r_1, T_2, r_2)
assign the number 0 to every leaf of T_1 and of T_2
for i ← d, d − 1, …, 0 do                          // d: the deepest level
    foreach vertex v on level i that is not a leaf do
        tuple[v] ← the sorted tuple (c_1, …, c_k) of the numbers of the children of v
    sort the tuples of level i lexicographically: S_1 for T_1, S_2 for T_2
    if S_1 ≠ S_2 then return "not isomorphic"
    replace the first distinct tuple in S_1 (S_2) by 1, the second by 2, …
return "isomorphic" if r_1 and r_2 have the same number, else "not isomorphic"
```
:::

::: intuition
Work on both trees from the bottom up. Leaves get 0. On each level, every other vertex collects
its children's numbers in sorted order. If the two trees give different sorted lists of tuples,
stop: they differ. Otherwise number the distinct tuples 1, 2, 3, ….
:::

## The example, level by level

Press play to run AHU on the two trees. Each vertex first shows its tuple, then its number.

```graph id=a07-ahu-player widget=player
caption: AHU on the two trees of the example. On every level the sorted sequences agree, and both roots get the number 1, so the trees are isomorphic.
intent: The example of slides 07 p19–20, run by the ahu player. Vertex names and positions as in a07-ahu-trees, the second tree moved to the right.
algo: ahu
params: r1=r r2=R
show: state
layout: fixed
r @(3.2, 2.4); a @(1.2, 1.6); b @(5, 1.6)
c @(0.4, 0.8); d @(1.2, 0.8); e @(2, 0.8); f @(4, 0.8); g @(5, 0.8); h @(6, 0.8)
i @(3.6, 0); j @(4.4, 0); k @(5.6, 0); l @(6.4, 0)
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; b -- h; f -- i; f -- j; h -- k; h -- l
R @(10.7, 2.4); B @(9.2, 1.6); A @(12.2, 1.6)
F @(7.8, 0.8); H @(9.4, 0.8); G @(10.4, 0.8); C @(11.4, 0.8); D @(12.2, 0.8); E @(13, 0.8)
I @(7.4, 0); J @(8.2, 0); K @(9, 0); L @(9.8, 0)
R -- B; R -- A; B -- F; B -- H; B -- G; F -- I; F -- J; H -- K; H -- L; A -- C; A -- D; A -- E
```

This is the table to write when you run AHU by hand. For each level, list the vertices of both
trees with their sorted tuples, compare the sequences, then number the distinct tuples.

| level | vertices of $T_1$ | vertices of $T_2$ | sorted children's numbers | $S_1$ and $S_2$ | number |
|---|---|---|---|---|---|
| 3 | $i$, $j$, $k$, $l$ | $I$, $J$, $K$, $L$ | leaf | both empty | 0 |
| 2 | $c$, $d$, $e$, $g$ | $C$, $D$, $E$, $G$ | leaf | | 0 |
| 2 | $f$, $h$ | $F$, $H$ | (0, 0) | both (0,0) (0,0) | 1 |
| 1 | $a$ | $A$ | (0, 0, 0) | both (0,0,0) (0,1,1) | 1 |
| 1 | $b$ | $B$ | (0, 1, 1) | | 2 |
| 0 | $r$ | $R$ | (1, 2) | both (1,2) | 1 |

On level 1, $b$ has the children $f$, $g$, $h$ with the numbers 1, 0, 1. Sorted, this is
(0, 1, 1). The tuple (0, 0, 0) comes first: the two tuples first differ at the second entry.
Both roots end with the number 1, so the answer is "isomorphic". The renaming $a \to A$,
$b \to B$, and so on, is a rooted tree isomorphism.

## Why AHU is correct

Our remark, not on the slides: the lecture gives no proof. The argument is an induction from
the deepest level up. It uses that two rooted trees are isomorphic exactly when their roots
have the same canonical name, as on the previous page.

The claim for level $i$, as long as AHU has not stopped: two vertices on level $i$, in either
tree, get the same number exactly when their subtrees have the same canonical name.

- **Leaves.** Every leaf has the name `()` and the number 0. A vertex that is not a leaf gets
  a number of at least 1.
- **From level i+1 to level i.** Assume the claim on level i+1. The tuple of a vertex then
  records which names its children have, with repetitions. The canonical name of the vertex
  is these names, sorted, inside one pair of brackets. Each child's name is one balanced
  block, so the children's names can be read back from it. So two vertices have equal tuples
  exactly when they have equal names.
- **One numbering for both trees.** The step numbers the distinct tuples only when
  $S_1 = S_2$. Then the two sequences contain the same distinct tuples in the same order. So
  equal tuples in the two trees get the same number, and the claim holds on level $i$.
- **A stop is correct.** A rooted tree isomorphism maps level $i$ onto level $i$ and each
  subtree onto an isomorphic subtree. Then the two trees have the same names on level $i$,
  so $S_1 = S_2$. When $S_1 \ne S_2$, no isomorphism exists.

At level 0 the claim says: the roots get the same number exactly when they have the same
canonical name, so exactly when the trees are isomorphic.

## Linear time

Each level has short tuples, but we still sort them. The lecture builds and sorts them with
two tricks.

- **Building the tuples.** Let $L$ be the list of vertices on level i+1. Give each vertex of
  level $i$ that is not a leaf an empty tuple. Scan $L$ from left to right and append the number
  of each vertex to the tuple of its parent.
- **Sorting the tuples.** Radix sort.

::: theorem {#thm:ahu-linear title="AHU runs in linear time" source="algorithms/07 p21"}
With the implementation above, the AHU algorithm decides whether two rooted trees are
isomorphic in time $O(n)$, where $n$ is the number of their vertices.
:::

::: intuition
Every vertex is touched a constant number of times: once on its own level and once as a child
of its parent. The sorting on a level costs no more than the vertices it handles.
:::

The proof adds up the work, level by level. Each step below is one cost of the algorithm.

:::: walkthrough {for=thm:ahu-linear}
```graph id=a07-ahu-cost widget=stepper
caption: The costs of AHU on one tree. The other tree is handled in the same way, at the same time.
intent: New figure. The tree is T_1 of a07-fail-level-degrees (previous page), drawn wider. From step 2 on, a vertex label is replaced by its AHU number, as in a07-short-names; tuples are in the step captions. The numbers are those of the AHU run on it: t, q, s get 0, p gets (0) and 1, y gets (0) and 1, x gets (0,1) and 2, r gets (1,2) and 1.
layout: fixed
r @(1.6, 1.8); x @(0.8, 1.2); y @(2.6, 1.2); p @(0.2, 0.6); q @(1.4, 0.6); s @(2.6, 0.6); t @(0.2, 0)
r -- x; r -- y; x -- p; x -- q; y -- s; p -- t
mark L: p q s
mark xy: x y
step: Levels by breadth-first search from the root.
class color1: r
class color2: x y
class color3: p q s
class color4: t
step: The leaves q, s, t get 0.
set q [label=0 class=bold]
set s [label=0 class=bold]
set t [label=0 class=bold]
step: Level 2: L = t; scanning it gives p the tuple (0).
class current: p t
class highlight: p--t
step: Level 2 sorted: the only tuple (0) gets 1, so p gets 1.
unclass current: t
set p [label=1]
step: Level 1: L = q, s, p gives x (0,1) and y (0); sorted, y gets 1, x gets 2.
unclass current: p
class current: x y
class highlight: x--p x--q y--s
set y [label=1]
set x [label=2]
step: Each vertex is counted on its level and at most once as a child; r gets 1.
unclass current: x y
class highlight: r--x r--y
set r [label=1]
```

::: step
We compute the level of every vertex and the list of vertices on each level. A breadth-first
search from each root does this. It visits every vertex and every edge once, and a tree has
fewer edges than vertices, so this costs $O(n)$. The figure shades the four levels of the tree.
:::

::: step
We give every leaf the number 0. One pass over all vertices does this, in time $O(n)$. Here
$q$, $s$ and $t$ get 0.
:::

::: step
We build the tuples of level $i$. Each vertex of the list $L$ of level i+1 appends its number
to its parent: linear in the size of $L$. Here $i$ is 2, $L$ is $t$, and $p$ gets the tuple
(0).
:::

::: step
We sort the tuples of level $i$ by radix sort, compare $S_1$ with $S_2$ and number the
distinct tuples. Our remark: this is linear in the sizes of levels $i$ and i+1 (see the
proof). Here level 2 has the one tuple (0), so $p$ gets 1.
:::

::: step
The same two steps on [[fig:a07-ahu-cost#xy|level 1]]. Now [[fig:a07-ahu-cost#L|the list
$L$]] is $q$, $s$, $p$ with 0, 0, 1. Our remark: $L$ is in the order of the numbers, so the
tuples come out sorted: $x$ gets (0, 1), $y$ gets (0). Sorted, (0) comes first: $y$ gets 1,
$x$ gets 2.
:::

::: step
We add up. Each vertex is counted once on its own level and at most once in the list $L$ of
its parent's level; the root has no parent. So all levels together cost time linear in $2n$.
With the first two steps the total is $O(n)$. Here: 7 vertices, 6 of them children.
:::
::::

::: proof
Computing the levels takes time $O(n)$, for example by breadth-first search from the roots.
Assigning 0 to the leaves takes time $O(n)$.

Let $n_i$ be the number of vertices on level $i$ of both trees. On level $i$, the tuples are
built by one scan of the list of level $i+1$, in time $O(n_{i+1})$. Our remark: when this list
is in the order of the numbers, the tuples are built in sorted order.

The tuples are sorted by radix sort. The slide gives the time $O(k)$ for $k = n_i$ and counts
the scan in the previous level. Our remark: the tuples have $n_{i+1}$ entries in total, each a
number between 0 and $n_{i+1}$, and they have different lengths. A plain radix sort that pads
them to equal length can take quadratic time. The radix sort for tuples of different lengths
first sorts the tuples by length. Then it handles position $j$ only for the tuples of length at
least $j$, and collects only the non-empty buckets. This takes time $O(n_i + n_{i+1})$.
Comparing $S_1$ with $S_2$ and numbering the distinct tuples is one pass over the sorted
sequences, again $O(n_i + n_{i+1})$.

Each vertex is counted in $n_i$ for one level $i$ and in $n_{i+1}$ for at most one level $i$ (the root for none),
so the sum over all levels of $n_i + n_{i+1}$ is at most $2n$. The total time is $O(n)$.
:::

::: pitfall
A number means nothing on its own. The 1 of $f$ on level 2 and the 1 of $a$ on level 1 stand
for different names. Compare numbers only within one level.
:::

::: pitfall
Sort each tuple before you compare. $b$ has the children $f$, $g$, $h$ with 1, 0, 1, and its
tuple is (0, 1, 1), not (1, 0, 1). Then sort the tuples of the level as well.
:::

## Check yourself

:::: quiz {#q:a07-ahu-stop}
Run AHU on the two trees of the third counterexample on the
[[fig:a07-fail-level-degrees|previous page]] (idea 3, degrees per level). What happens?

- [ ] It reaches the roots, and they get different numbers.
- [ ] It stops on level 2.
- [x] It stops on level 1.
- [ ] It answers "isomorphic".

::: explanation
Level 3: $t$ is a leaf in both trees and gets 0. Level 2: in $T_1$ only $p$ has a child, in
$T_2$ only $s$; both get (0), so $S_1 = S_2$ and both get 1. Level 1: in $T_1$, $x$ has the
children $p$, $q$ with 1, 0, and $y$ has $s$ with 0, so $S_1$ is (0) (0,1). In $T_2$, $x$ gets
(0,0) and $y$ gets (1), so $S_2$ is (0,0) (1). They differ: not isomorphic.
:::
::::

:::: quiz {#q:a07-ahu-cost}
On level $i$, the tuples of all vertices together have how many entries?

- [ ] The number of vertices on level $i$.
- [x] The number of vertices on level i+1.
- [ ] The number of leaves of the tree.

::: explanation
Each entry is the number of one child, and every vertex on level i+1 is the child of exactly
one vertex on level $i$. So the entries are the vertices of level i+1, one each. This is why
the sorting on level $i$ costs time linear in the sizes of levels $i$ and i+1.
:::
::::

## More

The leaves get 0 and every other vertex at least 1, so a leaf never shares a number with a
vertex that has children. AHU needs roots. For trees without a root, the next page roots both
trees at a special vertex, the centre, and then runs AHU.
