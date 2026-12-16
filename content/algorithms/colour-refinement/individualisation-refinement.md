---
title: "Individualisation refinement"
course: algorithms
chapter: colour-refinement
order: 7
lectures: [a07]
goal: Run IsoIR on two small graphs, explain why it is always correct, and compare it with k-WL.
needs: [algorithms/colour-refinement/colour-refinement, algorithms/colour-refinement/refinement-as-isomorphism-test, algorithms/colour-refinement/fast-colour-refinement]
stage: taught
priority: nice
status: reviewed
---

Colour refinement gives all twelve vertices of $C_6$ and $C_3 \uplus C_3$ one colour, so it
cannot tell the two graphs apart. What happens if we recolour one vertex of each graph by hand
and refine again?

```graph id=a07-ir-opening widget=figure
caption: C6 (left) and C3 ⊎ C3 (right). Both graphs are regular of degree 2. The vertices g1 and h1 have a new colour; all other vertices still share one colour.
intent: The example of slide 07 p58, drawn with the vertex names and positions of a07-cr-c6-vs-2c3. Here v is g1 and w is h1.
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
h1 @(3, 0.3); h2 @(3, 1.43); h3 @(4, 0.87); h4 @(4.6, 0.87); h5 @(5.6, 0.3); h6 @(5.6, 1.43)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
group G: g1 g2 g3 g4 g5 g6 [label="$G$"]
group H: h1 h2 h3 h4 h5 h6 [label="$H$"]
class color1: g2 g3 g4 g5 g6 h2 h3 h4 h5 h6
class color2: g1 h1
mark chosen: g1 h1
```

## The idea: break the symmetry by hand

Colour refinement often stops with several vertices in one class. If every class had only one
vertex, the colours would order the vertices, and we would be done. So we help:

1. Refine the current colouring.
2. If some class has more than one vertex, pick such a class.
3. Pick a vertex $v$ in it and give $v$ a new colour.
4. Go to step 1.

With two graphs, we pick $v$ in $G$. An isomorphism may send it to any vertex $w$ of $H$ with
the same colour, so we try them all. This is the branching.

::: definition {#def:individualisation title="Individualisation" source="algorithms/07 p55" defines="individualise, discrete colouring"}
A colouring is **discrete** if all its colour classes are singletons.

To **individualise** a vertex $v$ in a colouring means to give $v$ a new, unique colour.
:::

::: intuition
We mark one vertex by hand. When we compare two graphs, we mark one vertex in each, with the
same fresh colour.
:::

Here are the rounds of [[alg:colour-refinement-naive|refinement]] after we individualise
[[fig:a07-ir-opening#chosen|$g_1$ and $h_1$]].

```graph id=a07-ir-c6 widget=stepper
caption: C6 and C3 ⊎ C3 after individualising v = g1 and w = h1. Equal markings mean equal colours. In the end every class is the set of vertices at one distance from the chosen vertex of its graph; h4, h5 and h6 cannot be reached.
intent: The example of slide 07 p58. The slide shows only the final colours; the rounds are new.
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
h1 @(3, 0.3); h2 @(3, 1.43); h3 @(4, 0.87); h4 @(4.6, 0.87); h5 @(5.6, 0.3); h6 @(5.6, 1.43)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
group G: g1 g2 g3 g4 g5 g6 [label="$G$"]
group H: h1 h2 h3 h4 h5 h6 [label="$H$"]
class color1: g1 g2 g3 g4 g5 g6 h1 h2 h3 h4 h5 h6
mark near: g2 g6 h2 h3
mark two: g3 g5
step: The stable colouring has one class, with 6 vertices in each graph.
step: Individualise g1 and h1: both get the same fresh colour.
unclass color1: g1 h1
class color2: g1 h1
step: Round 1: the neighbours of g1 and h1 split off, 2 in each graph.
unclass color1: g2 g6 h2 h3
class color3: g2 g6 h2 h3
step: Round 2: g3 and g5 split off, and no vertex of H has their colour. Also g2, g6 separate from h2, h3.
unclass color1: g3 g5
class color4: g3 g5
unclass color3: h2 h3
class color5: h2 h3
step: Round 3: g1 separates from h1, and g4 from h4, h5, h6. The colouring is stable.
unclass color2: h1
class color6: h1
unclass color1: g4
class color7: g4
```

In round 2, [[fig:a07-ir-c6#two|two vertices of $G$]] split off, because they have a neighbour
in [[fig:a07-ir-c6#near|the class of round 1]]. In $H$ no remaining vertex has one. So a colour
appears that has 2 vertices in $G$ and none in $H$.

| Distance from the chosen vertex | 0 | 1 | 2 | 3 | not reached |
|---|---|---|---|---|---|
| $G$ | 1 | 2 | 2 | 1 | – |
| $H$ | 1 | 2 | – | – | 3 |

The class sizes are 1, 2, 2, 1 against 1, 2, 3, so the branch fails. By symmetry this happens for
all 6 choices of $w$. The two graphs are not isomorphic.

## Why does this work?

::: observation {#obs:individualisation-invariance title="Refinement is isomorphism invariant" source="algorithms/07 p56"}
Let $f \colon G \to H$ be an isomorphism.

- For the stable colouring $C$ of $G \uplus H$: $C(x) = C(f(x))$ for all $x \in V(G)$.
- The same holds after individualising: if $f(v) = w$, then individualising $v$ in $G$ and $w$ in
  $H$ (with the same new colour) and refining again gives colourings that still agree on $f$.
:::

::: intuition
Refinement only counts neighbours of each colour, and an isomorphism keeps neighbours. So a vertex
and its image see the same counts and get the same colour. The lecture states this without proof.
:::

```graph id=a07-ir-invariance widget=figure
caption: Two isomorphic graphs. The isomorphism f sends a, b, c, v to p, q, r, w. After individualising v and w and refining, every vertex has the same marking as its image.
intent: New example for slide 07 p56 (the slide has no drawing). The walkthroughs below use the same two graphs.
layout: fixed
a @(0, 0.6); b @(0.8, 0.6); c @(1.6, 1.2); v @(1.6, 0)
p @(2.3, 0.6); q @(3.1, 0.6); r @(3.9, 1.2); w @(3.9, 0)
a -- b; b -- c; b -- v; c -- v
p -- q; q -- r; q -- w; r -- w
class color1: a p
class color2: b q
class color3: c r
class color4: v w
```

::: observation {#obs:ir-consequences title="What the refined colours tell us" source="algorithms/07 p56"}
Individualise $v \in V(G)$ and $w \in V(H)$ of the same colour and refine again.

1. If some colour has different numbers of vertices in $G$ and in $H$, then no isomorphism maps
   $v$ to $w$. We discard this branch.
2. It is enough to fix one vertex $v \in V(G)$ and to branch over the vertices $w \in V(H)$ of
   the same colour.
3. If every colour class has exactly one vertex in $G$ and one in $H$, then the colouring defines
   the only candidate for an isomorphism that maps $v$ to $w$.
:::

::: intuition
Unequal counts: wrong $w$. All $w$ wrong: not isomorphic. One vertex of each colour per graph: match equal
colours and check this one map.
:::

We prove each part directly from [[obs:individualisation-invariance|the invariance]]. Part 1:

:::: walkthrough {for=obs:ir-consequences}
```graph id=a07-ir-count widget=stepper
caption: An isomorphism that sends v to w sends each colour class of G onto the class of H with the same marking.
intent: Part 1 of the proof (slide 07 p56), on the graphs of a07-ir-invariance. New figure.
layout: fixed
a @(0, 0.6); b @(0.8, 0.6); c @(1.6, 1.2); v @(1.6, 0)
p @(2.3, 0.6); q @(3.1, 0.6); r @(3.9, 1.2); w @(3.9, 0)
a -- b; b -- c; b -- v; c -- v
p -- q; q -- r; q -- w; r -- w
class color1: a p
class color2: b q
class color3: c r
class color4: v w
mark pair: v w
mark cls: c r
step: Suppose f sends v to w. Then equal markings belong together.
step: f matches the vertices of one colour.
class muted: a b p q v w
step: All counts are equal, so a difference rules out f.
unclass muted: a b p q v w
class bold: a b c v p q r w
```

::: step
Suppose an isomorphism $f$ sends [[fig:a07-ir-count#pair|$v$ to $w$]]. By the second part of the
invariance, every vertex $x$ of $G$ has the same colour as its image $f(x)$. Here the image is the
vertex with the same marking.
:::

::: step
Take any colour, here [[fig:a07-ir-count#cls|the colour of $c$ and $r$]]. The map $f$ sends the
vertices of $G$ with this colour to vertices of $H$ with this colour. Its inverse sends them back.
So both graphs have equally many vertices of this colour.
:::

::: step
This holds for every colour. So if some colour has different numbers in the two graphs, then no
isomorphism sends $v$ to $w$, and we discard the branch. Here every count is 1 against 1, so we
keep it.
:::
::::

Part 2:

:::: walkthrough {for=obs:ir-consequences}
```graph id=a07-ir-one-vertex widget=stepper
caption: Before individualising, c, v, r and w share a colour. So there are two branches for v: one with w and one with r.
intent: Part 2 of the proof (slide 07 p56), on the graphs of a07-ir-invariance. New figure.
layout: fixed
a @(0, 0.6); b @(0.8, 0.6); c @(1.6, 1.2); v @(1.6, 0)
p @(2.3, 0.6); q @(3.1, 0.6); r @(3.9, 1.2); w @(3.9, 0)
a -- b; b -- c; b -- v; c -- v
p -- q; q -- r; q -- w; r -- w
class color1: a p
class color2: b q
class color3: c v r w
mark v: v
mark cand: r w
step: The stable colouring: v can only go to r or w.
step: The branch with w: v and w get the same fresh colour.
unclass color3: v w
class color4: v w
step: The branch with r. After it, no possible image of v is left.
unclass color4: w
class color3: w
unclass color3: r
class color4: r
```

::: step
Fix [[fig:a07-ir-one-vertex#v|$v$]] in $G$, and let $f$ be any isomorphism from $G$ to $H$. By the
first part of the invariance, $f(v)$ has the colour of $v$. So it is one of
the vertices of $H$ with this colour, here [[fig:a07-ir-one-vertex#cand|$r$ and $w$]].
:::

::: step
We branch over all of them, so one branch pairs $v$ with $f(v)$. Part 1 says that all counts are equal
there. So this branch is not discarded.
:::

::: step
So if the graphs are isomorphic, some branch for this one $v$ keeps an isomorphism. If no branch
has one, they are not isomorphic. No other vertex of $G$ is needed.
:::
::::

Part 3:

:::: walkthrough {for=obs:ir-consequences}
```graph id=a07-ir-discrete widget=stepper
caption: Each marking occurs once in G and once in H, so the markings define one map from G to H.
intent: Part 3 of the proof (slide 07 p56), on the graphs of a07-ir-invariance. New figure.
layout: fixed
a @(0, 0.6); b @(0.8, 0.6); c @(1.6, 1.2); v @(1.6, 0)
p @(2.3, 0.6); q @(3.1, 0.6); r @(3.9, 1.2); w @(3.9, 0)
a -- b; b -- c; b -- v; c -- v
p -- q; q -- r; q -- w; r -- w
class color1: a p
class color2: b q
class color3: c r
class color4: v w
mark x: a
mark y: p
mark edgesG: a--b b--c b--v c--v
mark edgesH: p--q q--r q--w r--w
step: A vertex x of G, here a, and the one vertex of H with its colour.
class muted: b c v q r w
step: The same for every vertex: one candidate map.
unclass muted: b c v q r w
step: Check the candidate: the four edges of G go to the four edges of H.
class bold: a--b b--c b--v c--v p--q q--r q--w r--w
```

::: step
Let $f$ be an isomorphism that sends $v$ to $w$, and let $x$ be a vertex of $G$, here
[[fig:a07-ir-discrete#x|$a$]]. By the invariance, its image has the same colour. Only one vertex of $H$
has this colour, here [[fig:a07-ir-discrete#y|$p$]]. So this vertex is the image $f(x)$.
:::

::: step
This holds for every $x$. So the colours fix all values of $f$, and no other isomorphism sends $v$ to
$w$. The colouring defines the only candidate.
:::

::: step
So we check this one map. Here [[fig:a07-ir-discrete#edgesG|the four edges of $G$]] go to
[[fig:a07-ir-discrete#edgesH|the four edges of $H$]], so the map is an isomorphism.
:::
::::

::: proof
1. Suppose that an isomorphism $f$ maps $v$ to $w$. By the invariance, $C(x) = C(f(x))$ for all
   $x \in V(G)$. So for every colour $c_0$, $f$ maps the vertices of $G$ of colour $c_0$ to vertices of
   $H$ of colour $c_0$, and $f^{-1}$ maps them back. Hence every colour has the same number of vertices
   in $G$ and in $H$. So if some colour has different numbers, no isomorphism maps $v$ to $w$.
2. Fix $v \in V(G)$ and let $f$ be any isomorphism. Before we individualise $v$, the vertices $v$
   and $f(v)$ have the same colour, by the invariance. So one branch has $w = f(v)$, and by part 1
   it is not discarded. If no branch contains an isomorphism, then $G \not\cong H$.
3. Let $f$ be an isomorphism that maps $v$ to $w$, and let $x \in V(G)$. By the invariance, $f(x)$ is
   a vertex of $H$ of colour $C(x)$, and there is only one. So the colouring determines $f(x)$ for
   every $x$. The map it defines is the only candidate, and we check it.
:::

## The isomorphism test

::: algorithm {#alg:iso-ir title="IsoIR" source="algorithms/07 p57"}
**Call:** $\textsf{IsoIR}(G, H, C)$. **Input:** graphs $G$ and $H$, and a colouring $C$ of
$V(G) \uplus V(H)$, initially constant. **Output:** TRUE if $G \cong H$, otherwise FALSE.

```pseudo
C ← ColourRefinement(G ⊎ H, C)
if some colour has different numbers of vertices in G and in H then return FALSE
if every colour class has exactly one vertex in G and one in H then
    f ← the bijection V(G) → V(H) given by C
    return IsIsomorphism(f, G, H)
choose a colour c with more than one vertex in G
choose v ∈ V(G) with C(v) = c
foreach w ∈ V(H) with C(w) = c do
    C′ ← C with v and w both recoloured by a fresh colour
    if IsoIR(G, H, C′) then return TRUE
return FALSE
```
:::

::: intuition
Refine. Unequal counts: FALSE. One vertex per colour in each graph: check the only map. Otherwise mark
one $v$ and try every $w$ of its colour.
:::

[[alg:colour-refinement|ColourRefinement]] starts here from the given colouring $C$, not from one
colour. `IsIsomorphism` checks whether $f$ maps edges to edges and
non-edges to non-edges.

On the opening graphs, the first call takes $g_1$. Line 8 runs through the 6 vertices of $H$. Each
recursive call returns FALSE in line 2, so line 11 returns FALSE. Here is a run that returns
TRUE.

```graph id=a07-ir-true-run widget=stepper
caption: IsoIR on the two isomorphic graphs from above, G on the left and H on the right. Equal markings mean equal colours.
intent: New worked example for slide 07 p57 (the slide has no run), on the graphs of a07-ir-invariance.
layout: fixed
a @(0, 0.6); b @(0.8, 0.6); c @(1.6, 1.2); v @(1.6, 0)
p @(2.3, 0.6); q @(3.1, 0.6); r @(3.9, 1.2); w @(3.9, 0)
a -- b; b -- c; b -- v; c -- v
p -- q; q -- r; q -- w; r -- w
step: Line 1: the degrees 1, 3 and 2 give three classes. Line 2: each has equally many vertices in G and in H.
class color1: a p
class color2: b q
class color3: c v r w
step: Lines 6 to 8: only the class of c, v, r, w has more than one vertex in G. Take v in G and try w in H.
class current: v w
step: Line 9 and the recursive call: v and w have a fresh colour. Now every class has one vertex in each graph.
unclass current: v w
unclass color3: v w
class color4: v w
step: Lines 4 and 5: the map a to p, b to q, c to r, v to w sends the 4 edges of G to the 4 edges of H. Return TRUE.
class bold: a--b b--c b--v c--v p--q q--r q--w r--w
```

The algorithm is **always correct**. A deeper call fixes several pairs, and the three parts hold
for them in the same way. Every recursive call has more colours than the one
before, so the recursion ends. The running time is **exponential in the worst case**.

::: pitfall
One failed branch only says that no isomorphism sends $v$ to this $w$ and respects the colouring
$C$. Once IsoIR branches, the answer FALSE needs all choices of $w$.
:::

## The search tree

The branching forms a **search tree**. Its nodes are refined colourings, its edges are
individualised vertices, and its leaves are discrete colourings.

```graph id=a07-ir-search-tree widget=figure
caption: The triangle K3 and its search tree. An edge label is the individualised vertex. After two choices the third vertex is alone in its class, so the colouring is discrete. The 6 leaves (filled) are the 6 orderings of the vertices.
intent: New figure for slide 07 p59 (the slide only states that K_n has n! leaves), with n = 3.
layout: fixed
panel: $K_3$
1 @(0, 0.4); 2 @(1.2, 0.4); 3 @(0.6, 1.4)
1 -- 2; 2 -- 3; 3 -- 1
panel: Search tree
r [label=""] @(2.5, 2)
x1 [label=""] @(0.5, 1); x2 [label=""] @(2.5, 1); x3 [label=""] @(4.5, 1)
y12 [label=""] @(0, 0); y13 [label=""] @(1, 0); y21 [label=""] @(2, 0); y23 [label=""] @(3, 0); y31 [label=""] @(4, 0); y32 [label=""] @(5, 0)
r -- x1 [label="1"]; r -- x2 [label="2"]; r -- x3 [label="3"]
x1 -- y12 [label="2"]; x1 -- y13 [label="3"]; x2 -- y21 [label="1"]; x2 -- y23 [label="3"]; x3 -- y31 [label="1"]; x3 -- y32 [label="2"]
class color1: y12 y13 y21 y23 y31 y32
```

It can be exponentially large: for $K_n$ there are $n!$ leaves.

## Check yourself

:::: quiz {#q:a07-ir-branch-fails}
IsoIR has fixed $v$ in $G$. The branch with $w_1$ returns FALSE. What do we know?

- [x] No isomorphism sends $v$ to $w_1$ and respects the colouring $C$.
- [ ] $G$ and $H$ are not isomorphic.
- [x] If another vertex $w_2$ of $H$ has the colour of $v$, we still have to try it.
- [ ] We have to try the same $w_1$ with another vertex of $G$.

::: explanation
A branch only tests the isomorphisms that send $v$ to its $w$. Another $w$ of the same colour can still
work, so FALSE needs all of them. By part 2 of the observation one vertex $v$ is enough, so no other
vertex of $G$ is tried.
:::
::::

:::: quiz {#q:a07-ir-c8}
IsoIR individualises $v$ in $C_8$ and $w$ in $C_4 \uplus C_4$. Which class sizes does the
stable colouring have in each graph?

- [ ] 8 in both graphs
- [x] 1, 2, 2, 2, 1 in $C_8$, and 1, 2, 1, 4 in $C_4 \uplus C_4$
- [ ] 1, 2, 2, 2, 1 in both graphs

::: explanation
Refinement colours the vertices by their distance from the individualised vertex. In $C_8$ the
distances 0 to 4 occur 1, 2, 2, 2, 1 times. In $C_4 \uplus C_4$ the 4-cycle of $w$ gives 1, 2, 1, and
the other 4-cycle keeps one class of 4 vertices. The counts differ, so the branch fails.
:::
::::

:::: quiz {#q:a07-ir-k4-leaves}
How many leaves does the search tree of $K_4$ have?

answer: 24

::: explanation
After each individualisation, the remaining vertices still share one colour. So there are 4 choices,
then 3, then 2, and then the last vertex is alone in its class. This gives $4! = 24$ leaves.
:::
::::

## More

Practical tools (Nauty, Traces, Bliss) add four things to the search:

- **Canonical labelling.** A leaf is an ordering of the vertices. Pick the leaf with the
  lexicographically largest adjacency matrix. This matrix is the canonical form. Two graphs are
  isomorphic if and only if their canonical forms are equal.
- **Automorphism pruning.** Two leaves that give the same graph yield an automorphism of $G$. So
  equivalent subtrees need not be explored again. In $K_3$ all 6 leaves give the same matrix.
- **Good heuristics** for choosing the colour class to branch on.
- **Invariants** that cut off hopeless branches early.

The lecture ends with a comparison of the last two methods. Both start from colour refinement and use
it as a subroutine.

| | $k$-WL (Weisfeiler–Lehman) | Individualisation refinement |
|---|---|---|
| colours | $k$-tuples of vertices | single vertices |
| extra tool | higher dimension $k$ | branching |
| time | $n^{O(k)}$ | exponential (worst case) |
| correctness | incomplete for every fixed $k$ | always correct |
| answer | "not isomorphic" or "don't know" | yes or no, canonical form, automorphisms |
| used for | theory, logic | practical tools (Nauty) |
