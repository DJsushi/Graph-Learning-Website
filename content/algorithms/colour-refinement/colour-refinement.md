---
title: "Colour refinement"
course: algorithms
chapter: colour-refinement
order: 1
lectures: [a07]
goal: Define the relations ≃_i and ≃_∞, and run NaiveColourRefinement by hand on a small graph.
needs: [algorithms/tree-isomorphism/graph-isomorphism-problem]
stage: taught
priority: nice
status: reviewed
---

Here is a path with seven vertices, $a$ to $g$. An isomorphism to itself may flip the path
end to end, so $a$ and $g$ play the same role. Which other vertices play the same role, and
can we find them by counting neighbours only?

```graph id=a07-cr-path widget=figure
caption: The path from the colour refinement tables of the lecture, with seven vertices a to g. Its two ends are ringed.
intent: The example graph of gitables.pdf (titled "P6", the path with 6 edges), with the same vertex names. Used on every figure of this page.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class highlight: a g
mark ends: a g
```

Start with one colour for all vertices. Then split a colour whenever two of its vertices see
different numbers of neighbours of some colour. Here [[fig:a07-cr-path#ends|the two ends]]
split off first: they have one neighbour, the others two. Repeat until nothing splits. The
final colours group $a$ with $g$, $b$ with $f$, $c$ with $e$, and leave $d$ alone.

## Three combinatorial algorithms

The lecture presents three combinatorial algorithms for graph isomorphism: **colour
refinement**, **Weisfeiler–Lehman** and **individualisation refinement**. They are simple and
generic: they do not depend on the properties of graph classes. Most practical tools, such as
Nauty, are based on individualisation refinement. This page covers colour refinement.

## The basic idea

A colouring is a map $C$ that gives every vertex a natural number. Colour refinement works in
three parts:

- **Initialisation.** Give all vertices the same colour.
- **Refinement step.** Two vertices $v$ and $w$ get different colours if there is some colour
  $c$ such that $v$ and $w$ have a different number of neighbours coloured $c$.
- **Termination.** Stop once the colouring no longer changes, that is, once it is **stable**.

The lecture demonstrates this on the blackboard. The relation below makes it precise.

::: definition {#def:colour-refinement-relation title="The colour refinement relation" source="algorithms/07 p32" defines="colour refinement relation, stable colouring"}
Let $G$ be a graph. For $i \in \mathbb{N}$ define relations $\simeq_i$ on $V(G)$:

- $v \simeq_0 w$ for all $v, w \in V(G)$;
- $v \simeq_{i+1} w$ if and only if $v \simeq_i w$ and for all $u \in V(G)$:
  $$|\{v' \in N(v) \mid v' \simeq_i u\}| = |\{w' \in N(w) \mid w' \simeq_i u\}|.$$

Finally $\simeq_\infty = \bigcap_{i \in \mathbb{N}} \simeq_i$. The equivalence classes of
$\simeq_\infty$ form the stable colouring.
:::

::: intuition
Round $i + 1$ keeps $v$ and $w$ together only if they were together in round $i$ and, for
every class of round $i$, they have equally many neighbours in it. The vertex $u$ only names
a class.
:::

On the path, follow the rounds in the stepper. Vertices with the same marking are
equivalent in that round.

```graph id=a07-cr-relation widget=stepper
caption: The classes of ≃₀ to ≃₃ on the path. Each step splits classes of the step before; ≃₃ is stable.
intent: New figure for the definition of slide 07 p32, on the path of gitables.pdf. The classes use the colour numbers that the naive player of this page ends with.
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
class color1: a b c d e f g
mark ends: a g
mark second: b f
mark middle: c d e
mark d: d
step: $\simeq_0$: one class.
step: $\simeq_1$: the ends have 1 neighbour in the class, the others 2.
unclass color1: b c d e f
class color2: b c d e f
step: $\simeq_2$: b and f have a neighbour among the ends; c, d and e do not.
unclass color2: c d e
class color3: c d e
step: $\simeq_3$: c and e have a neighbour in the class of b and f; d does not. Nothing splits after this.
unclass color3: d
class color4: d
```

In ≃₀ all seven vertices are equivalent. For ≃₁ take $u = a$: then every
vertex counts its neighbours, so [[fig:a07-cr-relation#ends|the ends]] $a, g$ (one neighbour)
separate from the rest (two). For ≃₂, [[fig:a07-cr-relation#second|$b$ and $f$]] have
one neighbour in the class of $a$, while [[fig:a07-cr-relation#middle|$c$, $d$ and $e$]] have
none. For ≃₃, $c$ and $e$ have one neighbour in the class of $b$, and
[[fig:a07-cr-relation#d|$d$]] has none.

After that nothing splits: ≃₄ equals ≃₃. The definition builds
each relation from the one before alone, so every later relation equals ≃₃ as well. So
here ≃∞ equals ≃₃, with four classes.

::: observation {#obs:colour-refinement-relation-properties title="Properties of the colour refinement relation" source="algorithms/07 p32"}
- $\simeq_i$ is an equivalence for each $i \in \mathbb{N} \cup \{\infty\}$.
- Equivalence classes are the colours.
- $\simeq_{i+1}$ is a refinement of $\simeq_i$: if $v \simeq_{i+1} w$, then $v \simeq_i w$.

The goal is to compute the stable equivalence (colouring) $\simeq_\infty$ efficiently.
:::

::: intuition
Each round can only split a class, never merge two classes. So the colours only get finer.
The lecture states these properties without proof.
:::

In the stepper each step only splits classes. For example $c$, $d$ and $e$ share a class in
≃₂, and ≃₃ splits it into a class $c, e$ and a class $d$.

## The naive algorithm

The first implementation computes every round from scratch.

::: algorithm {#alg:colour-refinement-naive title="NaiveColourRefinement" source="algorithms/07 p33"}
**Input:** a graph $G = (V, E)$. **Output:** the stable colouring $C$.

```pseudo
last ← 0
foreach v ∈ V do C(v) ← 1                               // @init
while last < max(C) do       // max(C) = max{C(v) | v ∈ V}
    last ← max(C)
    foreach v ∈ V do C'(v) ← (C(v), {{C(w) | w ∈ N(v)}})   // {{...}}: multiset
    create a sorted list S of the entries of C'
    C(v) ← position of C'(v) in the list S                  // @refine
return C                                                    // @stable
```

It runs in polynomial time, but it is not efficient.
:::

::: intuition
In each round every vertex writes down its own colour and the multiset of its neighbours'
colours. Equal records get equal new colours. When no new colour appears, stop.
:::

Step through the algorithm on the path. The pseudocode and the values of `last` and
`max(C)` are next to the graph.

```graph id=a07-cr-naive-player widget=player
caption: NaiveColourRefinement on the path. Four rounds; the fourth finds no new colour, so the colouring is stable.
intent: Hand-run of slide 07 p33 on the path of gitables.pdf (its final partition is that of table 1). The player sorts the pairs C'(v) lexicographically.
algo: colour-refinement
params: variant=naive
layout: fixed
a @(0, 0); b @(1, 0); c @(2, 0); d @(3, 0); e @(4, 0); f @(5, 0); g @(6, 0)
a -- b; b -- c; c -- d; d -- e; e -- f; f -- g
```

The same run by hand. A pair is written as `(own colour; neighbour colours)`. The slide does
not fix the order of the list $S$. Here it is sorted by the own colour first, then by the
sorted neighbour colours.

| Round | Sorted list S | a | b | c | d | e | f | g | max(C) |
|---|---|---|---|---|---|---|---|---|---|
| start | | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |
| 1 | `(1; 1)`, `(1; 1 1)` | 1 | 2 | 2 | 2 | 2 | 2 | 1 | 2 |
| 2 | `(1; 2)`, `(2; 1 2)`, `(2; 2 2)` | 1 | 2 | 3 | 3 | 3 | 2 | 1 | 3 |
| 3 | `(1; 2)`, `(2; 1 3)`, `(3; 2 3)`, `(3; 3 3)` | 1 | 2 | 3 | 4 | 3 | 2 | 1 | 4 |
| 4 | `(1; 2)`, `(2; 1 3)`, `(3; 2 4)`, `(4; 3 3)` | 1 | 2 | 3 | 4 | 3 | 2 | 1 | 4 |

In round 3, for example, $c$ has colour 3 and neighbours of colours 2 and 3, so its pair is
`(3; 2 3)`. That is the third entry of $S$, so $c$ gets colour 3. After round 4, `last` and
`max(C)` are both 4, so the loop stops.

After round $i$, two vertices have the same colour exactly when they are equivalent in
≃ᵢ: the pair `C'(v)` records what the definition compares. Compare the table with
the stepper above.

::: pitfall
A colour number means nothing across rounds; only the partition into classes does. Vertex $c$
has colour 2 after round 1 and colour 3 after round 2, although its class only lost $b$ and
$f$.
:::

::: pitfall
The loop stops when a round creates no new colour, not when some vertex keeps its number. In
round 3 the colours of $a$, $b$, $c$, $e$, $f$ and $g$ stay the same, but $d$ gets the new
colour 4, so the loop runs once more.
:::

## Check yourself

:::: quiz {#q:a07-cr-relation-classes}
Take the tree with vertices $x, a, b, c, d$ and edges $xa$, $xb$, $xc$ and $cd$. Which
statements are true?

```graph id=a07-cr-quiz-tree widget=figure
caption: A star with three leaves, one of whose edges is extended by a vertex d.
layout: fixed
x @(1, 0.6); a @(0, 0); b @(1, 0); c @(2, 0.6); d @(3, 0.6)
x -- a; x -- b; x -- c; c -- d
```

- [x] $a$ ≃₁ $d$
- [ ] $a$ ≃₂ $d$
- [x] $a$ ≃∞ $b$
- [ ] $c$ ≃₁ $x$

::: explanation
In $\simeq_1$ vertices are split by degree: $\{a, b, d\}$ have degree 1, $c$ degree 2, $x$
degree 3. In $\simeq_2$, $a$ and $b$ have their neighbour in the class of $x$, while $d$ has its
neighbour in the class of $c$, so $d$ splits off. The classes $\{a, b\}$, $\{d\}$, $\{c\}$,
$\{x\}$ do not split any more, so $a \simeq_\infty b$.
:::
::::

:::: quiz {#q:a07-cr-refinement}
In some graph, $v$ ≃₃ $w$. What follows for every such graph?

- [x] $v$ ≃₂ $w$
- [x] $v$ ≃₀ $w$
- [ ] $v$ ≃₄ $w$
- [ ] $v$ ≃∞ $w$

::: explanation
$\simeq_{i+1}$ refines $\simeq_i$, so $v \simeq_3 w$ gives $v \simeq_2 w$, then
$v \simeq_1 w$ and $v \simeq_0 w$. Later rounds may still split $v$ from $w$: on the path,
$c \simeq_2 d$ but not $c \simeq_3 d$, and on the longer path $v_1 \dots v_9$, $v_4 \simeq_3 v_5$ but not
$v_4 \simeq_4 v_5$. So $\simeq_4$ and $\simeq_\infty$ do not follow.
:::
::::

## More

The tables of the lecture (`gitables.pdf`) run three other versions of colour refinement on
the same path. They number the colours differently, but they end with the same partition:
$\{a, g\}$, $\{b, f\}$, $\{c, e\}$, $\{d\}$.
