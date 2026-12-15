---
title: "Colour refinement as an isomorphism test"
course: algorithms
chapter: colour-refinement
order: 2
lectures: [a07]
goal: Test two graphs with colour refinement on their disjoint union, and explain why C6 and C3 ⊎ C3 are not distinguished.
needs: [algorithms/colour-refinement/colour-refinement]
stage: taught
priority: nice
status: reviewed
---

Here are two graphs with six vertices each: the cycle $C_6$ and two disjoint triangles,
$C_3 \uplus C_3$. They are not isomorphic, because one is connected and the other is not. Does
colour refinement see the difference?

```graph id=a07-cr-c6-vs-2c3 widget=figure
caption: The cycle C6 (left) and two disjoint triangles C3 ⊎ C3 (right), drawn as one graph G ⊎ H. Every vertex has degree 2.
intent: The example of slide 07 p49 ("Colour refinement is not enough"); the vertex names g1 to g6 and h1 to h6 are new.
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
h1 @(3, 0.3); h2 @(3, 1.43); h3 @(4, 0.87); h4 @(4.6, 0.87); h5 @(5.6, 0.3); h6 @(5.6, 1.43)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
group G: g1 g2 g3 g4 g5 g6 [label="$G$"]
group H: h1 h2 h3 h4 h5 h6 [label="$H$"]
```

To compare two graphs, put them side by side as one graph and run
[[alg:colour-refinement-naive|colour refinement]] on it. Then count, for each final colour, how
many vertices of each graph have it. Different counts prove that the graphs are not isomorphic.
Here every vertex has two neighbours, so no colour ever splits: all twelve vertices keep one
colour, six in each graph. Colour refinement does not see the difference.

## Distinguishing two graphs

::: definition {#def:cr-distinguishes title="Distinguishing and identifying" source="algorithms/07 p34" defines="distinguishes, identifies"}
To test two graphs $G$ and $H$ for isomorphism, apply the Colour Refinement algorithm to their
disjoint union $G \uplus H$.

- Colour refinement **distinguishes** $G$ and $H$ if there is a colour $c$ of the stable
  colouring such that $G$ and $H$ have different numbers of vertices of colour $c$.
- Colour refinement **identifies** $G$ if it distinguishes $G$ from all other graphs.
:::

::: intuition
Run refinement once on both graphs together, so the colours mean the same in both. Then
compare the colour counts. "Identifies $G$" means: every graph not isomorphic to $G$ gets
different counts somewhere.
:::

A small example where the counts differ: the star $K_{1,3}$ and the path $P_4$. Both are trees
with four vertices and three edges.

```graph id=a07-cr-star-vs-path widget=figure
caption: The stable colouring of K1,3 ⊎ P4. Equal markings mean equal colours. The colour of the centre s0 occurs once in G and never in H.
intent: New example for the definition of slide 07 p34: two trees with the same numbers of vertices and edges that colour refinement distinguishes.
layout: fixed
s0 @(1, 0.6); s1 @(0, 0); s2 @(1, 1.4); s3 @(2, 0)
p1 @(3, 0.6); p2 @(4, 0.6); p3 @(5, 0.6); p4 @(6, 0.6)
s0 -- s1; s0 -- s2; s0 -- s3; p1 -- p2; p2 -- p3; p3 -- p4
group G: s0 s1 s2 s3 [label="$G$"]
group H: p1 p2 p3 p4 [label="$H$"]
class color1: s1 s2 s3
class color2: p1 p4
class color3: p2 p3
class color4: s0
mark centre: s0
```

The stable colouring has four classes: the leaves of the star, the ends of the path, the inner
vertices of the path, and [[fig:a07-cr-star-vs-path#centre|the centre]] $s_0$. The colour of
$s_0$ occurs once in $G$ and zero times in $H$. So colour refinement distinguishes $G$ and $H$.

## What colour refinement can and cannot do

::: theorem {#thm:cr-identifies-forests title="Colour refinement identifies forests" source="algorithms/07 p34"}
Colour refinement identifies all forests [Immerman, Lander 1990].
:::

::: intuition
If $G$ is a forest and $H$ is any graph not isomorphic to $G$, the colour counts of $G$ and $H$
differ. The lecture states this without proof.
:::

::: theorem {#thm:cr-identifies-almost-all title="Colour refinement identifies almost all graphs" source="algorithms/07 p34"}
Colour refinement identifies almost all graphs [Babai, Erdős, Selkow 1980].
:::

::: intuition
Among all graphs with $n$ vertices, the share that colour refinement identifies tends to 1 as
$n$ grows. So for a random graph the test almost always settles the question. The lecture
states this without proof.
:::

::: observation {#obs:cr-regular-graphs title="Regular graphs are not distinguished" source="algorithms/07 p34"}
Colour refinement does not distinguish any two regular graphs with the same number of vertices
and edges.
:::

::: intuition
In a regular graph every vertex has the same number of neighbours, so the first round splits
nothing. All vertices of both graphs keep one colour. The lecture states this without proof.
:::

The pair from the start is the example of the lecture. Step through the naive algorithm on
$C_6 \uplus C_3 \uplus C_3$.

```graph id=a07-cr-c6-vs-2c3-player widget=player
caption: NaiveColourRefinement on C6 ⊎ C3 ⊎ C3. The first round creates no new colour, so the colouring is stable with one class.
intent: Hand-run of slide 07 p33 on the example of slide 07 p49, with the vertices of the opening figure.
algo: colour-refinement
params: variant=naive
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
h1 @(3, 0.3); h2 @(3, 1.43); h3 @(4, 0.87); h4 @(4.6, 0.87); h5 @(5.6, 0.3); h6 @(5.6, 1.43)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
```

All vertices start with colour 1. In round 1 every vertex has the pair `(1; 1 1)`: its own
colour 1 and two neighbours of colour 1. One pair gives one new colour, so `max(C)` stays 1 and
the loop stops. The only colour has 6 vertices in $G$ and 6 in $H$: not distinguished.

Both graphs are 2-regular with 6 vertices and 6 edges, so this is an instance of
[[obs:cr-regular-graphs|the observation on regular graphs]]. Refinement only counts the
neighbours of each colour. It does not see whether two neighbours of a vertex are adjacent:
in a triangle they are, in $C_6$ they are not.

::: pitfall
The test works in one direction only. Different colour counts prove that $G$ and $H$ are not
isomorphic. Equal counts prove nothing: $C_6$ and $C_3 \uplus C_3$ have equal counts and are
not isomorphic.
:::

::: pitfall
Run refinement on $G \uplus H$, not on $G$ and $H$ separately. Colour numbers mean nothing
across two separate runs: colour 2 of one run and colour 2 of the other can describe different
vertices.
:::

## Check yourself

:::: quiz {#q:a07-cr-which-distinguished}
Which pairs does colour refinement distinguish?

- [ ] $C_8$ and $C_4 \uplus C_4$
- [x] $C_6$ and the path $P_6$ with six vertices
- [ ] $K_{3,3}$ and the prism $C_3 \square K_2$ (two triangles joined by a perfect matching)
- [x] two non-isomorphic trees with seven vertices each

::: explanation
$C_8$ and $C_4 \uplus C_4$ are both 2-regular with 8 vertices and 8 edges. $K_{3,3}$ and the
prism are both 3-regular with 6 vertices and 9 edges. By the observation on regular graphs,
neither pair is distinguished, although neither pair is isomorphic. $P_6$ has two vertices of
degree 1 and $C_6$ has none; the stable colouring refines the split by degree, so some colour
has different counts. Colour refinement identifies all forests, so it distinguishes any two
non-isomorphic trees.
:::
::::

:::: quiz {#q:a07-cr-not-distinguished-consequences}
Colour refinement does not distinguish $G$ and $H$. What follows?

- [x] $G$ and $H$ have the same number of vertices.
- [x] $G$ and $H$ have the same degree sequence.
- [ ] $G$ and $H$ are isomorphic.
- [ ] $G$ and $H$ are regular.

::: explanation
Every colour has equal counts in $G$ and $H$; summing over the colours gives equal numbers of
vertices. Vertices of one stable colour are equivalent in $\simeq_1$, so they have the same
degree. So both graphs have the same number of vertices of each degree. $C_6$ and
$C_3 \uplus C_3$ show that isomorphism does not follow. Two isomorphic paths are not
distinguished and are not regular.
:::
::::

## More

The lecture continues with a blackboard part on graphs that colour refinement does not
distinguish (slide 07 p35). Slide 07 p49 then asks what is missing: colouring single vertices
only sees the number of neighbours of each colour, not how the neighbours are connected. The
idea of Weisfeiler–Lehman is to colour tuples of vertices instead.
