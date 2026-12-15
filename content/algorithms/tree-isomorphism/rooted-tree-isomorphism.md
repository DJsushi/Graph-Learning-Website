---
title: "Rooted tree isomorphism and canonical names"
course: algorithms
chapter: tree-isomorphism
order: 2
lectures: [a07]
goal: Decide whether two rooted trees are isomorphic by computing canonical names, and see why the naive way is slow.
needs: [algorithms/tree-isomorphism/graph-isomorphism-problem]
stage: taught
priority: nice
long: true # three counterexamples asked for by slide 12, the code definition and two algorithms on one page
status: reviewed
---

The lecture draws two trees and hangs each one from a top vertex, $a$ and $A$. Can we rename
the vertices of the first so that it becomes the second, with $a$ going to $A$?

```graph id=a07-two-rooted-trees widget=figure
caption: Two rooted trees from the lecture, with roots $a$ and $A$. The renaming a→A, b→B, c→C, d→D keeps every edge, and it maps the root to the root.
intent: Transcription of slide 07 p14 (same drawing and vertex names). The slide uses the pair to show that isomorphic trees can get different codes; here it is also the opening question.
layout: fixed
panel: Root $a$
a @(0.8, 1.2); b @(0, 0.6); c @(1.6, 0.6); d @(1.6, 0)
a -- b; a -- c; c -- d
class highlight: a
panel: Root $A$
A @(0.8, 1.2); C @(0, 0.6); B @(1.6, 0.6); D @(0, 0)
A -- C; A -- B; C -- D
class highlight: A
```

Yes. Send $b$ to $B$, $c$ to $C$ and $d$ to $D$. The edges $ab$, $ac$, $cd$ become $AB$, $AC$,
$CD$, which are exactly the edges on the right. The drawings differ only in which child is
drawn on the left. For two small trees we can see this. For trees with thousands of vertices
we need a test that a computer can run.

## Rooted trees

::: definition {#def:rooted-tree-isomorphism title="Rooted tree and rooted tree isomorphism" defines="rooted tree, root, level, rooted tree isomorphism" source="algorithms/07 p12"}
A **rooted tree** is a pair $(T, r)$, where $T$ is a tree and $r \in V(T)$ is a selected
**root**. The **level** of a vertex is its distance from the root.

A **rooted tree isomorphism** from $(G, r_G)$ to $(H, r_H)$ is an
[[def:isomorphism|isomorphism]] from $G$ to $H$ in which the root of $G$ is mapped to the root
of $H$.
:::

::: intuition
The root is the top of the tree, and the level says how many steps down a vertex is. Two
rooted trees are the same when we can rename the vertices so that the edges match and the top
goes to the top.
:::

The root matters. Below is one path on three vertices, rooted at an end and rooted at the
middle.

```graph id=a07-root-matters widget=figure
caption: The same path p, q, s with two different roots. As trees the two are isomorphic. As rooted trees they are not: the root p has one child, the root q has two.
intent: New figure (slide 07 p12 has no drawing). Non-example for the definition: an isomorphism of the trees exists, but none maps the root p to the root q.
layout: fixed
panel: Root $p$
p @(0.5, 1.2); q @(0.5, 0.6); s @(0.5, 0)
p -- q; q -- s
class highlight: p
panel: Root $q$
q @(0.5, 1.2); p @(0, 0.6); s @(1, 0.6)
q -- p; q -- s
class highlight: q
```

A rooted tree isomorphism maps neighbours to neighbours. It also maps the root to the root, so
it maps the children of the root to the children of the root. The root $p$ has one child and
the root $q$ has two. So no renaming works, although the two trees have the same shape.

## Three tests that fail

What could an algorithm compare? The lecture lists three quick ideas. Each compares counts or lists
of degrees that every rooted tree isomorphism keeps: if the trees are isomorphic, the test says "equal".
The converse fails for all three. For each idea, here are two rooted trees that pass the test
and still are not isomorphic.

**Idea 1: the same number of levels and the same number of vertices on each level.**

```graph id=a07-fail-levels widget=figure
caption: Both trees have 1 vertex on level 0, 2 on level 1 and 2 on level 2. They are not isomorphic: in the first tree x has two children, in the second no vertex has two children except the root.
intent: New counterexample for idea 1 of slide 07 p12 (the slide marks the idea "fails" and gives no example). Idea 2 tells these two apart: degrees 2, 3, 1, 1, 1 against 2, 2, 2, 1, 1.
layout: fixed
panel: $T_1$
r @(0.8, 1.2); x @(0.3, 0.6); y @(1.3, 0.6); p @(0, 0); q @(0.6, 0)
r -- x; r -- y; x -- p; x -- q
class bold: x--p x--q
mark xpq: x--p x--q
panel: $T_2$
r @(0.8, 1.2); x @(0.3, 0.6); y @(1.3, 0.6); p @(0.3, 0); q @(1.3, 0)
r -- x; r -- y; x -- p; y -- q
```

Counting vertices per level forgets who hangs under whom: [[fig:a07-fail-levels#xpq|in
$T_1$]] both vertices of level 2 hang under $x$.

**Idea 2: the same degree spectrum**, that is, the same list of vertex degrees. Here the degree
is the number of neighbours in the tree. The example below also has the same numbers of
children, so it fails with either reading.

```graph id=a07-fail-degrees widget=figure
caption: One path v1, …, v5 rooted at v2 and at v3. Both have the degrees 1, 2, 2, 2, 1, and both roots have degree 2. The first has 4 levels, the second 3, so they are not isomorphic as rooted trees.
intent: New counterexample for idea 2 of slide 07 p12. The roots have the same degree, so the lists of children counts agree too (2, 1, 1, 0, 0). Idea 1 tells these two apart.
layout: fixed
panel: Root $v_2$
v2 @(0.5, 1.8); v1 @(0, 1.2); v3 @(1, 1.2); v4 @(1, 0.6); v5 @(1, 0)
v2 -- v1; v2 -- v3; v3 -- v4; v4 -- v5
class highlight: v2
panel: Root $v_3$
v3 @(0.5, 1.8); v2 @(0, 1.2); v4 @(1, 1.2); v1 @(0, 0.6); v5 @(1, 0.6)
v3 -- v2; v3 -- v4; v2 -- v1; v4 -- v5
class highlight: v3
```

The list of degrees forgets the root: the same tree gives the same list for every choice of
root. Ideas 1 and 2 each catch the other's counterexample, so the lecture combines them.
Idea 3 is stronger than both: equal degree lists on every level give equal level sizes and
equal degree lists overall.

**Idea 3: the same degree spectrum on each level.**

```graph id=a07-fail-level-degrees widget=figure
caption: Level by level both trees have the same degrees: 2; then 3 and 2; then 2, 1, 1; then 1. They are not isomorphic: t hangs under p, a child of x, in the first tree, and under s, a child of y, in the second.
intent: New counterexample for idea 3 of slide 07 p12. It also passes ideas 1 and 2 (levels 1, 2, 3, 1; the same degrees overall).
layout: fixed
panel: $T_1$
r @(0.9, 1.8); x @(0.4, 1.2); y @(1.5, 1.2); p @(0, 0.6); q @(0.8, 0.6); s @(1.5, 0.6); t @(0, 0)
r -- x; r -- y; x -- p; x -- q; y -- s; p -- t
class bold: p--t
mark t: t
panel: $T_2$
r @(0.9, 1.8); x @(0.4, 1.2); y @(1.5, 1.2); p @(0, 0.6); q @(0.8, 0.6); s @(1.5, 0.6); t @(1.5, 0)
r -- x; r -- y; x -- p; x -- q; y -- s; s -- t
class bold: s--t
```

Even the degrees per level do not say which vertex of level 1 is the grandparent of
[[fig:a07-fail-level-degrees#t|the deepest vertex $t$]]. In $T_1$ it is $x$, of degree 3; in
$T_2$ it is $y$, of degree 2. A rooted tree isomorphism keeps grandparents, so none exists. The
lesson: counting is not enough. We have to write down the whole shape.

## Codes of rooted trees

The shape is written as a string of brackets. Every opening bracket has its closing partner,
so the string is a balanced parentheses representation of the tree. The lecture also calls
these codes Knuth tuples.

To sort codes we compare them letter by letter, from the left, until two letters differ; the
length does not count. The slides fix no order of the two letters. The binary encoding of
slide 13 ($0 < 1$) suggests `(` before `)`, and we use that order. So `(())` comes before
`()`: they first differ at the second letter.

::: definition {#def:knuth-code title="Code of a rooted tree (Knuth tuples)" defines="code, Knuth tuples, balanced parentheses representation, canonical name" source="algorithms/07 p13–14"}
The **code** of a tree node is defined as follows:

- **leaf:** `()`
- **inner node:** `(` concatenated codes for the node's children `)`

This is a binary encoding: replace `(` and `)` with `0` and `1`.

If at every node the canonical names of the children are sorted lexicographically before they
are concatenated, the result is the **canonical name** of the node.
:::

::: intuition
A leaf is an empty pair of brackets. A vertex wraps the codes of its children in one more pair.
So the code of the root describes the whole tree. Sorting the children's codes makes the result
independent of the order in which the children are drawn.
:::

The lecture's example is the tree below. We work from the leaves up: any order in which every
child comes before its parent works. One such order is a post-order: visit the subtrees of the
children first, then the vertex itself.

```graph id=a07-knuth-codes widget=stepper
caption: Canonical names on the tree of slide 13, from the leaves up. The new names of each step are in the step caption.
intent: Tree and drawing from slide 07 p13 (vertex names are new; the slide has none). The steps go bottom-up, children before parents; a post-order such as c, d, e, a, i, j, f, g, k, l, h, b, r is one order that does this.
layout: fixed
r @(3.2, 2.4); a @(1.2, 1.6); b @(5, 1.6)
c @(0.4, 0.8); d @(1.2, 0.8); e @(2, 0.8); f @(4, 0.8); g @(5, 0.8); h @(6, 0.8)
i @(3.6, 0); j @(4.4, 0); k @(5.6, 0); l @(6.4, 0)
r -- a; r -- b; a -- c; a -- d; a -- e; b -- f; b -- g; b -- h; f -- i; f -- j; h -- k; h -- l
mark leaves: c d e g i j k l
step: Every leaf gets ().
class visited: c d e g i j k l
step: a has three leaf children: (()()()).
class visited: a
class current: a
step: f and h have two leaf children each: (()()).
unclass current: a
class visited: f h
class current: f h
step: b: sorted children (()()), (()()), () give ((()())(()())()).
unclass current: f h
class visited: b
class current: b
step: r: sorted children b, a give (((()())(()())())(()()())).
unclass current: b
class visited: r
class current: r
```

The [[fig:a07-knuth-codes#leaves|eight leaves]] all get `()`. The table lists the rest.

| vertex | children's codes, sorted | canonical name |
|---|---|---|
| $a$ | `()`, `()`, `()` | `(()()())` |
| $f$, $h$ | `()`, `()` | `(()())` |
| $b$ | `(()())`, `(()())`, `()` | `((()())(()())())` |
| $r$ | `((()())(()())())`, `(()()())` | `(((()())(()())())(()()()))` |

At $b$ the sorting matters: the leaf $g$ is drawn in the middle, but its code `()` goes last.
At $r$ the code of $b$ goes first: it starts `(((`, the code of $a$ starts `(()`,
so they first differ at the third letter.

## Sorting makes the code canonical

Without sorting, isomorphic trees can get different codes. The two trees of the opening show
it.

```graph id=a07-sort-codes widget=stepper
caption: The opening trees. Unsorted, the roots get different codes; sorted, the same canonical name.
intent: Trees of slide 07 p14 ("Problem: even isomorphic trees can have different codes for their roots"). The codes are computed in the steps; the stepper is new.
layout: fixed
a @(0.8, 1.2); b @(0, 0.6); c @(1.6, 0.6); d @(1.6, 0)
A @(3.6, 1.2); C @(2.8, 0.6); B @(4.4, 0.6); D @(2.8, 0)
a -- b; a -- c; c -- d
A -- C; A -- B; C -- D
mark roots: a A
step: Leaves b, d, B, D get (). Then c and C get (()).
class visited: b d B D c C
step: Unsorted, in drawing order: a gets (()(())), A gets ((())()). Different.
class visited: a A
class rejected: a A
step: Sorted: (()) comes before (), so both roots get ((())()). Equal.
unclass rejected: a A
class highlight: a A
```

The code of [[fig:a07-sort-codes#roots|the roots]] depends on the drawing order. Sorting the
children's codes removes that order: at $a$ the code `(())` of $c$ now comes before the code
`()` of $b$, as at $A$. The result is the canonical name.

## Computing canonical names

::: algorithm {#alg:compute-canonical title="ComputeCanonical" source="algorithms/07 p15"}
```pseudo
ComputeCanonical(T)
foreach v ∈ V(T) in a post-order do                          // @loop
    if v is a leaf then                                      // @leaf-test
        code[v] ← '()'                                       // @leaf
    else
        // let v_1, …, v_k be the children of v
        code[v] ← '(' concatenate(LexSort(code[v_1], …, code[v_k])) ')'   // @inner
return code                                                  // @return
```
:::

::: intuition
Walk through the tree from the leaves up. A leaf gets `()`. Every other vertex sorts the names
of its children, writes them one after another, and puts one pair of brackets around them.
:::

::: algorithm {#alg:naive-rooted-tree-iso title="NaiveRootedTreeIso" source="algorithms/07 p15"}
```pseudo
NaiveRootedTreeIso(T_1, r_1, T_2, r_2)
code1 ← ComputeCanonical(T_1)                                // @code1
code2 ← ComputeCanonical(T_2)                                // @code2
return code1[r_1] = code2[r_2]                               // @compare
```
:::

::: intuition
Two rooted trees are isomorphic exactly when their roots get the same canonical name. So we
compute both names and compare the two strings.
:::

The lecture uses this equivalence without proof. The idea: the only free choice in a code is
the order of the children, and sorting removes it; conversely, the tree can be rebuilt from
its name, one vertex per bracket pair. On the opening trees both roots get `((())())`, so the
answer is yes. On the counterexample of idea 3 the roots get `(((())())(()))` and
`(((()))(()()))`, so the answer is no.

## Why it is slow

ComputeCanonical processes each vertex exactly once, so it makes $O(n)$ iterations. But one
iteration takes more than constant time:

- **The codes are too long (space).** The code of a vertex has two brackets for every vertex
  below it, itself included. On the tree of slide 13 the root's name has 26 characters, and
  the 13 names together have 78.
  On a path the codes grow fastest.
- **Sorting costs time.** Each vertex sorts strings, and comparing two long strings takes many
  steps.

```graph id=a07-path-codes widget=figure
caption: A path rooted at its end u1. The codes from u5 up are (), (()), ((())), (((()))), ((((())))): 2, 4, 6, 8 and 10 characters, 30 together.
intent: New figure for "codes are too long" (slide 07 p16). On a path of n vertices the codes have 2, 4, …, 2n characters, n(n+1) together.
layout: fixed
u1 @(0, 0.4); u2 @(1, 0.4); u3 @(2, 0.4); u4 @(3, 0.4); u5 @(4, 0.4)
u1 -- u2; u2 -- u3; u3 -- u4; u4 -- u5
class highlight: u1
```

The lecture's fix: give each code a short name.

::: pitfall
Compare canonical names, not plain codes. Plain codes depend on the order in which the
children are drawn, and isomorphic trees can get different ones.
:::

::: pitfall
Equal counts are not enough. Level sizes, degrees, and degrees per level are all kept by an
isomorphism, but trees that agree on all of them can still differ.
:::

## Check yourself

```graph id=a07-quiz-tree widget=figure
caption: The tree of the first question, rooted at o.
intent: New figure for the quiz q:a07-canonical-name: the root o has the leaf l1 as first child and m, with the leaves l2 and l3, as second child.
layout: fixed
o @(1, 1.2); l1 @(0.4, 0.6); m @(1.6, 0.6); l2 @(1.2, 0); l3 @(2, 0)
o -- l1; o -- m; m -- l2; m -- l3
class highlight: o
```

:::: quiz {#q:a07-canonical-name}
What is the canonical name of the tree above: a root with two children, where the first child is a leaf and
the second child has two leaf children?

- [ ] `(()(()()))`
- [x] `((()())())`
- [ ] `(()()()())`
- [ ] `((())())`

::: explanation
The leaves get `()`. The second child gets `(()())`. At the root we sort `()` and `(()())`: they
first differ in the second letter, `)` against `(`, and `(` comes first. So the name is
`(` + `(()())` + `()` + `)` = `((()())())`. The first option is the unsorted code. With
the other order, `)` before `(`, the first option would be the sorted one: the order must be
fixed once.
:::
::::

:::: quiz {#q:a07-failing-tests}
Two rooted trees have the same number of vertices on every level and the same degrees on every
level. What follows?

- [ ] They are isomorphic as rooted trees.
- [x] Nothing: they may or may not be isomorphic.
- [ ] They are not isomorphic.

::: explanation
Idea 3 of the lecture fails: the two trees of the third counterexample agree on every level
and are not isomorphic. Two copies of one rooted tree also agree on every level, and they are
isomorphic. Only the canonical names decide.
:::
::::

## More

The next page gives each code a short name, a number, and computes these numbers level by level.
This is the AHU algorithm, and it runs in linear time. Trees without a root are handled by
choosing a special vertex as the root: the centre. The centre can also be two adjacent vertices.
