---
title: "Weisfeiler-Lehman"
course: algorithms
chapter: colour-refinement
order: 6
lectures: [a07]
goal: Define k-WL, run one step of 2-WL by hand, and prove that 2-WL distinguishes C6 from C3 ⊎ C3.
needs: [algorithms/colour-refinement/colour-refinement, algorithms/colour-refinement/refinement-as-isomorphism-test, algorithms/treewidth/tree-width]
stage: taught
priority: nice
status: reviewed
---

Colour refinement gives all twelve vertices below one colour, so it
[[obs:cr-regular-graphs|does not distinguish]] $C_6$ and $C_3 \uplus C_3$. Now look at an edge.
Does some third vertex have both ends of the edge as neighbours?

```graph id=a07-wl-opening widget=figure
caption: C6 (left) and C3 ⊎ C3 (right). The ends of the thick edge h1h2 have a common neighbour, h3 (ringed). The ends of the thick edge g1g2 have none.
intent: The example of slides 07 p49 and p51, with the vertex names and positions of the page on colour refinement as an isomorphism test.
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
h1 @(3, 0.3); h2 @(3, 1.43); h3 @(4, 0.87); h4 @(4.6, 0.87); h5 @(5.6, 0.3); h6 @(5.6, 1.43)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
class bold: g1--g2 h1--h2
class highlight: h3
mark third: h3
mark edgeG: g1 g2 g1--g2
mark edgeH: h1 h2 h1--h2
```

## Colour tuples, not vertices

For the edge [[fig:a07-wl-opening#edgeH|$h_1 h_2$]] of a triangle the answer is yes: take
[[fig:a07-wl-opening#third|$h_3$]]. For the edge [[fig:a07-wl-opening#edgeG|$g_1 g_2$]] of
$C_6$ it is no.

Colour refinement colours single vertices, so it only sees the number of neighbours of each
colour. It does not see how the neighbours are connected. The idea of Weisfeiler-Lehman is to
colour tuples of vertices instead.

## The algorithm

::: definition {#def:weisfeiler-lehman title="The Weisfeiler-Lehman algorithm (k-WL)" source="algorithms/07 p50" defines="k-WL, Weisfeiler-Lehman algorithm"}
The algorithm **$k$-WL** computes a colouring $C : V(G)^k \to \N$ of the vertex $k$-tuples
$\bar v = (v_1, \dots, v_k)$. Write $\bar v[w/j]$ for $\bar v$ with the $j$-th entry replaced
by $w$.

- **Initialisation.** $\bar v$ and $\bar w$ get the same colour if and only if the map
  $v_i \mapsto w_i$ is an isomorphism of the induced subgraphs, that is, for all $i, j$:
  $v_i = v_j \iff w_i = w_j$ and $\{v_i, v_j\} \in E \iff \{w_i, w_j\} \in E$.
- **Refinement step.**
  $$C'(\bar v) = \Bigl(C(\bar v),\ \{\!\{\, \bigl(C(\bar v[w/1]), \dots, C(\bar v[w/k])\bigr) \mid w \in V(G) \,\}\!\}\Bigr)$$
- **Termination.** Stop once the colouring of $V(G)^k$ is stable.

1-WL is colour refinement: $k = 1$ is handled by the rule of that algorithm.

To test $G$ and $H$, run $k$-WL on $G \uplus H$ and compare the numbers of tuples of each colour.
:::

::: intuition
Put every vertex $w$ of the graph into each place of the tuple in turn, and write down the $k$
colours you get. The tuple's new colour is its old colour with the multiset of these lists.
Tuples with equal records keep a common colour.
:::

As before, **distinguishes** means that some stable colour has different numbers of tuples in $G$
and $H$, and **identifies** means: distinguishes from all other graphs.

### The case k = 2

2-WL colours the ordered pairs $u$, $v$. There are three initial colours:

- colour 1: the two vertices are equal;
- colour 2: they are adjacent;
- colour 3: they are different and not adjacent.

In the refinement step, $w$ first replaces $u$ and then $v$. So each $w$ contributes the colours of
$w$, $v$ and of $u$, $w$: the halves of the "two-step path" from $u$ over $w$ to $v$.

Step through it for the pair $g_1$, $g_3$ in $C_6$ alone. Its own colour is 3.

```graph id=a07-wl-two-step widget=stepper
caption: One refinement step of 2-WL in C6 for the pair u = g1, v = g3 (filled). The vertex w is ringed. The thick lines are the two halves of the two-step path; a dashed line joins two vertices that are not adjacent.
intent: New worked example for the rule of slide 07 p50 and the two-step paths of slide 07 p51. The dashed lines are not edges of C6.
layout: fixed
g1 @(0.5, 0); g2 @(1.5, 0); g3 @(2, 0.87); g4 @(1.5, 1.73); g5 @(0.5, 1.73); g6 @(0, 0.87)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
class color2: g1 g3
step: w = g2 is adjacent to both. It contributes (2, 2).
class current: g2
class bold: g1--g2 g2--g3
step: w = g4 is adjacent to v only. It contributes (2, 3).
unclass current: g2
unclass bold: g1--g2 g2--g3
class current: g4
g1 -- g4 [id=x14 class="bold dashed"]
class bold: g3--g4
step: w = g6 is adjacent to u only. It contributes (3, 2).
unclass current: g4
unclass bold: g3--g4
remove @x14
class current: g6
g6 -- g3 [id=x63 class="bold dashed"]
class bold: g6--g1
step: w = g5 is adjacent to neither. It contributes (3, 3).
unclass current: g6
unclass bold: g6--g1
remove @x63
class current: g5
g1 -- g5 [id=x15 class="bold dashed"]
g5 -- g3 [id=x53 class="bold dashed"]
step: w = u = g1 contributes (3, 1), and w = v = g3 contributes (1, 3).
unclass current: g5
remove @x15
remove @x53
g1 -- g3 [id=x13 class="bold dashed"]
class current: g1 g3
```

The new record of the pair is its old colour 3 with these six contributions. The pair $g_1$, $g_4$ also has
old colour 3, but no vertex is adjacent to both. Its record has no `(2, 2)`, so the two pairs get
different colours.

## 2-WL on C6 and C3 ⊎ C3

Now run 2-WL on both graphs together. Row $u$, column $v$ holds the colour of the pair $u$, $v$.

```graph id=a07-wl-matrix widget=stepper
caption: The colours of all ordered pairs in C6 (rows g1 to g6) and in C3 ⊎ C3 (rows h1 to h6), before and after one refinement step of 2-WL on C6 ⊎ C3 ⊎ C3.
intent: Transcription of the two colour matrices of slide 07 p52 (there the vertices are 0 to 5 in each graph and the colours have no numbers); the first step adds the initial colours of slide 07 p51. The new colours are numbered by the sorted list of records, as in NaiveColourRefinement.
layout: fixed
cg1 [label="$g_1$" class=muted] @(0.5, 0); cg2 [label="$g_2$" class=muted] @(1, 0); cg3 [label="$g_3$" class=muted] @(1.5, 0); cg4 [label="$g_4$" class=muted] @(2, 0); cg5 [label="$g_5$" class=muted] @(2.5, 0); cg6 [label="$g_6$" class=muted] @(3, 0)
rg1 [label="$g_1$" class=muted] @(0, -0.5); p11 [label=1] @(0.5, -0.5); p12 [label=2] @(1, -0.5); p13 [label=3] @(1.5, -0.5); p14 [label=3] @(2, -0.5); p15 [label=3] @(2.5, -0.5); p16 [label=2] @(3, -0.5)
rg2 [label="$g_2$" class=muted] @(0, -1); p21 [label=2] @(0.5, -1); p22 [label=1] @(1, -1); p23 [label=2] @(1.5, -1); p24 [label=3] @(2, -1); p25 [label=3] @(2.5, -1); p26 [label=3] @(3, -1)
rg3 [label="$g_3$" class=muted] @(0, -1.5); p31 [label=3] @(0.5, -1.5); p32 [label=2] @(1, -1.5); p33 [label=1] @(1.5, -1.5); p34 [label=2] @(2, -1.5); p35 [label=3] @(2.5, -1.5); p36 [label=3] @(3, -1.5)
rg4 [label="$g_4$" class=muted] @(0, -2); p41 [label=3] @(0.5, -2); p42 [label=3] @(1, -2); p43 [label=2] @(1.5, -2); p44 [label=1] @(2, -2); p45 [label=2] @(2.5, -2); p46 [label=3] @(3, -2)
rg5 [label="$g_5$" class=muted] @(0, -2.5); p51 [label=3] @(0.5, -2.5); p52 [label=3] @(1, -2.5); p53 [label=3] @(1.5, -2.5); p54 [label=2] @(2, -2.5); p55 [label=1] @(2.5, -2.5); p56 [label=2] @(3, -2.5)
rg6 [label="$g_6$" class=muted] @(0, -3); p61 [label=2] @(0.5, -3); p62 [label=3] @(1, -3); p63 [label=3] @(1.5, -3); p64 [label=3] @(2, -3); p65 [label=2] @(2.5, -3); p66 [label=1] @(3, -3)
ch1 [label="$h_1$" class=muted] @(4.4, 0); ch2 [label="$h_2$" class=muted] @(4.9, 0); ch3 [label="$h_3$" class=muted] @(5.4, 0); ch4 [label="$h_4$" class=muted] @(5.9, 0); ch5 [label="$h_5$" class=muted] @(6.4, 0); ch6 [label="$h_6$" class=muted] @(6.9, 0)
rh1 [label="$h_1$" class=muted] @(3.9, -0.5); q11 [label=1] @(4.4, -0.5); q12 [label=2] @(4.9, -0.5); q13 [label=2] @(5.4, -0.5); q14 [label=3] @(5.9, -0.5); q15 [label=3] @(6.4, -0.5); q16 [label=3] @(6.9, -0.5)
rh2 [label="$h_2$" class=muted] @(3.9, -1); q21 [label=2] @(4.4, -1); q22 [label=1] @(4.9, -1); q23 [label=2] @(5.4, -1); q24 [label=3] @(5.9, -1); q25 [label=3] @(6.4, -1); q26 [label=3] @(6.9, -1)
rh3 [label="$h_3$" class=muted] @(3.9, -1.5); q31 [label=2] @(4.4, -1.5); q32 [label=2] @(4.9, -1.5); q33 [label=1] @(5.4, -1.5); q34 [label=3] @(5.9, -1.5); q35 [label=3] @(6.4, -1.5); q36 [label=3] @(6.9, -1.5)
rh4 [label="$h_4$" class=muted] @(3.9, -2); q41 [label=3] @(4.4, -2); q42 [label=3] @(4.9, -2); q43 [label=3] @(5.4, -2); q44 [label=1] @(5.9, -2); q45 [label=2] @(6.4, -2); q46 [label=2] @(6.9, -2)
rh5 [label="$h_5$" class=muted] @(3.9, -2.5); q51 [label=3] @(4.4, -2.5); q52 [label=3] @(4.9, -2.5); q53 [label=3] @(5.4, -2.5); q54 [label=2] @(5.9, -2.5); q55 [label=1] @(6.4, -2.5); q56 [label=2] @(6.9, -2.5)
rh6 [label="$h_6$" class=muted] @(3.9, -3); q61 [label=3] @(4.4, -3); q62 [label=3] @(4.9, -3); q63 [label=3] @(5.4, -3); q64 [label=2] @(5.9, -3); q65 [label=2] @(6.4, -3); q66 [label=1] @(6.9, -3)
class color1: p11 p22 p33 p44 p55 p66 q11 q22 q33 q44 q55 q66
class color2: p12 p16 p21 p23 p32 p34 p43 p45 p54 p56 p61 p65 q12 q13 q21 q23 q31 q32 q45 q46 q54 q56 q64 q65
class color3: p13 p14 p15 p24 p25 p26 p31 p35 p36 p41 p42 p46 p51 p52 p53 p62 p63 p64 q14 q15 q16 q24 q25 q26 q34 q35 q36 q41 q42 q43 q51 q52 q53 q61 q62 q63
mark near: p12 p16 p21 p23 p32 p34 p43 p45 p54 p56 p61 p65
mark dist2: p13 p15 p24 p26 p31 p35 p42 p46 p51 p53 p62 p64
mark tri: q12 q13 q21 q23 q31 q32 q45 q46 q54 q56 q64 q65
step: Initial colours. 1: equal, 2: adjacent, 3: not adjacent. Both graphs have 6, 12 and 18 of them.
step: After one refinement step. Colours 3 and 4 occur only on the left, colour 2 only on the right.
unclass color2: p12 p16 p21 p23 p32 p34 p43 p45 p54 p56 p61 p65
unclass color3: p13 p15 p24 p26 p31 p35 p42 p46 p51 p53 p62 p64 p14 p25 p36 p41 p52 p63 q14 q15 q16 q24 q25 q26 q34 q35 q36 q41 q42 q43 q51 q52 q53 q61 q62 q63
set p12 [label=3]; set p16 [label=3]; set p21 [label=3]; set p23 [label=3]; set p32 [label=3]; set p34 [label=3]
set p43 [label=3]; set p45 [label=3]; set p54 [label=3]; set p56 [label=3]; set p61 [label=3]; set p65 [label=3]
class color3: p12 p16 p21 p23 p32 p34 p43 p45 p54 p56 p61 p65
set p13 [label=4]; set p15 [label=4]; set p24 [label=4]; set p26 [label=4]; set p31 [label=4]; set p35 [label=4]
set p42 [label=4]; set p46 [label=4]; set p51 [label=4]; set p53 [label=4]; set p62 [label=4]; set p64 [label=4]
class color4: p13 p15 p24 p26 p31 p35 p42 p46 p51 p53 p62 p64
set p14 [label=5]; set p25 [label=5]; set p36 [label=5]; set p41 [label=5]; set p52 [label=5]; set p63 [label=5]
set q14 [label=5]; set q15 [label=5]; set q16 [label=5]; set q24 [label=5]; set q25 [label=5]; set q26 [label=5]
set q34 [label=5]; set q35 [label=5]; set q36 [label=5]; set q41 [label=5]; set q42 [label=5]; set q43 [label=5]
set q51 [label=5]; set q52 [label=5]; set q53 [label=5]; set q61 [label=5]; set q62 [label=5]; set q63 [label=5]
class color5: p14 p25 p36 p41 p52 p63 q14 q15 q16 q24 q25 q26 q34 q35 q36 q41 q42 q43 q51 q52 q53 q61 q62 q63
```

The new colours are numbered by the sorted list of records. Colour 2 is now an [[fig:a07-wl-matrix#tri|edge of a triangle]]. In $C_6$, colour 3 is
[[fig:a07-wl-matrix#near|an edge]] and colour 4 is
[[fig:a07-wl-matrix#dist2|a pair at distance 2]]. All other pairs of different vertices have
colour 5.

| After | Graph | Colour 1 | Colour 2 | Colour 3 | Colour 4 | Colour 5 |
|---|---|---|---|---|---|---|
| start | both | 6 | 12 | 18 | | |
| one step | C6 | 6 | 0 | 12 | 12 | 6 |
| one step | C3 ⊎ C3 | 6 | 12 | 0 | 0 | 18 |

After one step the counts differ. Pairs with one vertex in each graph count for neither graph.

::: observation {#obs:2wl-distinguishes-c6 title="2-WL distinguishes C6 from C3 ⊎ C3" source="algorithms/07 p51–52"}
After one refinement step of 2-WL on $C_6 \uplus (C_3 \uplus C_3)$, the adjacent pairs of $C_6$ and
the adjacent pairs of $C_3 \uplus C_3$ have different colours. So 2-WL distinguishes $C_6$ from
$C_3 \uplus C_3$.
:::

::: intuition
An edge of a triangle has a vertex adjacent to both its ends. An edge of $C_6$ has none. The
refinement step looks at every third vertex, so it sees this.
:::

We compare the records of two adjacent pairs and find an entry that only one of them has.

:::: walkthrough {for=obs:2wl-distinguishes-c6}
```graph id=a07-wl-proof widget=stepper
caption: The adjacent pair u, v in a triangle and the adjacent pair u′, v′ in C6.
intent: The two graphs of slides 07 p51 and p52 with the vertex names of this page, drawn flatter. The steps follow the reason given on these slides.
layout: fixed
g1 @(0.4, 0); g2 @(1.2, 0); g3 @(1.6, 0.6); g4 @(1.2, 1.2); g5 @(0.4, 1.2); g6 @(0, 0.6)
h1 @(2.3, 0); h2 @(2.3, 1.2); h3 @(2.85, 0.6); h4 @(3.4, 0.6); h5 @(3.95, 0); h6 @(3.95, 1.2)
g1 -- g2; g2 -- g3; g3 -- g4; g4 -- g5; g5 -- g6; g6 -- g1
h1 -- h2; h2 -- h3; h3 -- h1; h4 -- h5; h5 -- h6; h6 -- h4
mark G: g1 g2 g3 g4 g5 g6
mark H: h1 h2 h3 h4 h5 h6
mark uv: h1 h2 h1--h2
mark w: h3
mark uv2: g1 g2 g1--g2
mark nbs: g3 g6
step: Adjacent pairs have colour 2 at the start.
class bold: g1--g2 g2--g3 g3--g4 g4--g5 g5--g6 g6--g1 h1--h2 h2--h3 h3--h1 h4--h5 h5--h6 h6--h4
step: The third vertex of the triangle is adjacent to u and to v.
unclass bold: g1--g2 g2--g3 g3--g4 g4--g5 g5--g6 g6--g1 h1--h2 h4--h5 h5--h6 h6--h4
class highlight: h1 h2
class color4: h3
step: No vertex is adjacent to both u′ and v′.
unclass bold: h2--h3 h3--h1
class muted: h3 h4 h5 h6
class highlight: g1 g2
class bold: g1--g6 g2--g3
class color4: g3 g6
step: The two pairs get different colours.
unclass bold: g1--g6 g2--g3
unclass color4: g3 g6 h3
class muted: g3 g4 g5 g6
class color2: h1 h2 h1--h2
class color3: g1 g2 g1--g2
step: No pair of C6 has the colour of u, v.
unclass muted: g3 g4 g5 g6
class color3: g3 g4 g5 g6 g2--g3 g3--g4 g4--g5 g5--g6 g6--g1
step: Later steps keep different colours different.
unclass muted: h3 h4 h5 h6
class color2: h3 h4 h5 h6 h2--h3 h3--h1 h4--h5 h5--h6 h6--h4
unclass highlight: g1 g2 h1 h2
```

::: step
Let $G$ be [[fig:a07-wl-proof#G|the cycle]] and $H$ be
[[fig:a07-wl-proof#H|the two triangles]]. We run 2-WL on the disjoint union of $G$ and $H$. At
the start, equal vertices have colour 1, adjacent pairs (thick edges) colour 2, and all other pairs
colour 3.
:::

::: step
Take an adjacent pair [[fig:a07-wl-proof#uv|$u$, $v$]] of $H$. Both lie in one triangle. Its
third vertex [[fig:a07-wl-proof#w|$w$]] is adjacent to both. So the pair $w$, $v$ and the pair
$u$, $w$ have colour 2, and $w$ contributes `(2, 2)` to the multiset of the pair $u$, $v$.
:::

::: step
Take an adjacent pair [[fig:a07-wl-proof#uv2|$u'$, $v'$]] of $G$. Only a $w$ adjacent to both
contributes `(2, 2)`. No edge joins $G$ to $H$, so such a $w$ lies in $G$ and forms a triangle
with $u'$ and $v'$. But $G$ has no triangle: here the
[[fig:a07-wl-proof#nbs|other neighbours]] are two different vertices.
:::

::: step
The multiset of $u$, $v$ contains `(2, 2)`. The multiset of $u'$, $v'$ does not. The new colour
records this multiset, so the two pairs get different colours. Both pairs
were arbitrary, so this proves the first claim.
:::

::: step
Could another pair of $G$ have the new colour of $u$, $v$? No: its old colour is 1 or 3, the old
colour of $u$, $v$ is 2, and the new colour records the old one. So after this step the colour of
$u$, $v$ occurs in $H$ but on no pair of $G$.
:::

::: step
Every later step also records the old colour, so pairs with different colours never get the same
colour again. In the stable colouring the colour of $u$, $v$ still occurs in $H$ and on no pair of
$G$. The counts differ, so 2-WL distinguishes $G$ and $H$.
:::
::::

::: proof {title="Proof that 2-WL distinguishes C6 from C3 ⊎ C3" for=obs:2wl-distinguishes-c6}
Let $G = C_6$ and $H = C_3 \uplus C_3$, and run 2-WL on $G \uplus H$. Initially a pair $(u, v)$ has
colour 1 if $u = v$, colour 2 if $\{u, v\} \in E$, and colour 3 otherwise.

Let $(u, v)$ be an adjacent pair of $H$. Then $u$ and $v$ lie in a triangle; let $w$ be its third
vertex. It is adjacent to both $u$ and $v$, so $(C(w, v), C(u, w)) = (2, 2)$ is in the multiset
of $(u, v)$.

Let $(u', v')$ be an adjacent pair of $G$. If some $w$ had $(C(w, v'), C(u', w)) = (2, 2)$, then
$w$ would be adjacent to both $u'$ and $v'$. There are no edges between $G$ and $H$, so
$u', v', w$ would be a triangle in $G = C_6$, which has none. So $(2, 2)$ is not in the multiset
of $(u', v')$. Hence $C'(u, v) \neq C'(u', v')$, which is the first claim.

Every other pair of $G$ has the initial colour 1 or 3, and $C'$ contains the old colour. So after
this step no pair of $G$ has the colour of $(u, v)$. Every further refinement step also contains
the old colour, so different colours stay different. In the stable colouring the colour of
$(u, v)$ occurs on a pair of $H$ and on no pair of $G$. So 2-WL distinguishes $G$ and $H$.
:::

::: pitfall
Do not use the k-WL rule for $k$ equal to 1. Replacing the only entry by every $w$ gives every
vertex the same multiset, so nothing would split.
:::

## What k-WL can do

::: theorem {#thm:wl-power title="What Weisfeiler-Lehman can do" source="algorithms/07 p53"}
- $k$-WL runs in time $n^{\O(k)}$, which is polynomial for every fixed $k$.
- More dimensions give more power: $(k+1)$-WL distinguishes more graphs than $k$-WL.
- $k$-WL identifies, for example, all graphs of [[def:tree-width|tree-width]] at most $k$, and
  already 3-WL identifies all planar graphs.
:::

::: intuition
A larger $k$ takes more time and sees more. For $k = 1$ the third item is the
[[thm:cr-identifies-forests|result on forests]], because forests have tree-width at most 1. The
lecture states the theorem without proof.
:::

Every cycle has tree-width 2, so 2-WL identifies it. Here is an example without triangles.

```graph id=a07-wl-c8 widget=figure
caption: C8 (left) and C4 ⊎ C4 (right). Both are 2-regular, so colour refinement does not distinguish them. 2-WL does. The ringed pair on the left has one common neighbour, the ringed pair on the right has two (thick two-step paths).
intent: New example for slide 07 p53 (graphs of treewidth at most k, here k = 2).
layout: fixed
a1 @(0.7, 0); a2 @(1.5, 0); a3 @(2.1, 0.6); a4 @(2.1, 1.3); a5 @(1.5, 1.9); a6 @(0.7, 1.9); a7 @(0.1, 1.3); a8 @(0.1, 0.6)
b1 @(3.1, 0.45); b2 @(4.1, 0.45); b3 @(4.1, 1.45); b4 @(3.1, 1.45)
c1 @(4.9, 0.45); c2 @(5.9, 0.45); c3 @(5.9, 1.45); c4 @(4.9, 1.45)
a1 -- a2 -- a3 -- a4 -- a5 -- a6 -- a7 -- a8 -- a1
b1 -- b2 -- b3 -- b4 -- b1; c1 -- c2 -- c3 -- c4 -- c1
class highlight: a1 a3 b1 b3
class bold: a1--a2 a2--a3 b1--b2 b2--b3 b3--b4 b4--b1
```

## What k-WL cannot do

::: theorem {#thm:wl-limits title="What Weisfeiler-Lehman cannot do" source="algorithms/07 p53"}
- For every $k$ there are non-isomorphic graphs that $k$-WL does not distinguish, even with
  $\O(k)$ vertices and maximum degree 3.
- $k$-WL is still a one-sided test: the "yes" answer may be incorrect.
- Even 2-WL fails on strongly regular graphs with the same parameters.
:::

::: intuition
In a strongly regular graph all degrees are equal, and the number of common neighbours of two
vertices depends only on whether they are adjacent. So inside a graph 2-WL never splits its three
initial colours. The lecture states the theorem without proof.
:::

Here is such a pair. Each graph has 16 vertices; we draw only one vertex with its neighbours.

```graph id=a07-wl-srg widget=figure
caption: A vertex v and its six neighbours in two graphs with 16 vertices. In both graphs every vertex has degree 6 and any two different vertices have exactly 2 common neighbours. In the first graph the six neighbours form C3 ⊎ C3, in the second C6 (thick edges). So the graphs are not isomorphic, but 2-WL does not distinguish them.
intent: New example for slide 07 p53 (strongly regular graphs with the same parameters). Left, the 4 × 4 rook's graph; right, the Shrikhande graph. Every vertex of each graph has the neighbourhood drawn here.
layout: fixed
panel: First graph
v @(0, 0); 1 @(0.6, 1); 2 @(1.2, 0); 3 @(0.6, -1); 4 @(-0.6, -1); 5 @(-1.2, 0); 6 @(-0.6, 1)
v -- 1; v -- 2; v -- 3; v -- 4; v -- 5; v -- 6
1 -- 2; 2 -- 3; 4 -- 5; 5 -- 6
1 -- 3 [via="(1.75, 0)"]; 4 -- 6 [via="(-1.75, 0)"]
class bold: 1--2 2--3 1--3 4--5 5--6 4--6
class highlight: v
panel: Second graph
v @(0, 0); 1 @(0.6, 1); 2 @(1.2, 0); 3 @(0.6, -1); 4 @(-0.6, -1); 5 @(-1.2, 0); 6 @(-0.6, 1)
v -- 1; v -- 2; v -- 3; v -- 4; v -- 5; v -- 6
1 -- 2; 2 -- 3; 3 -- 4; 4 -- 5; 5 -- 6; 6 -- 1
class bold: 1--2 2--3 3--4 4--5 5--6 6--1
class highlight: v
```

In both graphs 2-WL ends with the counts 16, 96 and 144.

## Check yourself

:::: quiz {#q:a07-wl-initial-colours}
Run 3-WL on $C_6 \uplus (C_3 \uplus C_3)$ with the vertex names of this page. Which triples have the
same initial colour as $(g_1, g_2, g_3)$?

- [x] $(g_5, g_4, g_3)$
- [ ] $(h_1, h_2, h_3)$
- [ ] $(g_2, g_1, g_3)$
- [ ] $(g_1, g_2, g_1)$

::: explanation
In $(g_1, g_2, g_3)$ all entries are different, entries 1 and 2 are adjacent, entries 2 and 3 are
adjacent, and entries 1 and 3 are not. The triple $(g_5, g_4, g_3)$ has the same pattern. In
$(h_1, h_2, h_3)$ entries 1 and 3 are adjacent. In $(g_2, g_1, g_3)$ entries 2 and 3 are not
adjacent. In $(g_1, g_2, g_1)$ entries 1 and 3 are equal.
:::
::::

:::: quiz {#q:a07-wl-counts}
Run one refinement step of 2-WL on $C_8 \uplus (C_4 \uplus C_4)$. How many ordered pairs of $C_8$ have a
record of old colour 3 that contains `(2, 2)`?

answer: 16

::: explanation
Old colour 3 means different and not adjacent. The entry `(2, 2)` means that some $w$ is
adjacent to both vertices. In $C_8$ these are the pairs at distance 2. Each of the 8 vertices
has two vertices at distance 2, so there are $8 \cdot 2 = 16$ ordered pairs.
:::
::::

:::: quiz {#q:a07-wl-consequences}
4-WL does not distinguish two graphs $G$ and $H$. What follows?

- [ ] $G$ and $H$ are isomorphic.
- [x] 3-WL does not distinguish $G$ and $H$.
- [x] If $G$ is planar, then $G$ and $H$ are isomorphic.
- [ ] 5-WL does not distinguish $G$ and $H$.

::: explanation
For every $k$ there are non-isomorphic graphs that $k$-WL does not distinguish, so the first
statement does not follow. A higher dimension distinguishes at least the pairs that a lower one
does: this gives the second statement, and 5-WL can succeed where 4-WL fails. 3-WL identifies
every planar graph, so if $G$ is planar and $H$ is not isomorphic to $G$, then 3-WL, and so also
4-WL, distinguishes them.
:::
::::
