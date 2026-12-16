---
title: Separation by bags
course: algorithms
chapter: treewidth
order: 3
lectures: [a05]
goal: Use a bag, or the shared part of two neighbouring bags, as an interface that separates the two sides of a tree decomposition.
needs: [algorithms/treewidth/tree-decompositions, algorithms/treewidth/tree-width, algorithms/tree-dp/independent-set-on-trees]
priority: should
stage: taught
status: reviewed
---

Take the decomposition of the a–h graph from the previous pages, with the root cdf at the top.
Delete the node bcf from the tree: three pieces remain. What do these pieces do to the graph?

```graph id=a05-sep-opening widget=figure
caption: The a–h graph and its tree decomposition, rooted at cdf. Deleting the node bcf leaves three pieces of the tree: cdf with dfg and gh, then abc, then bef.
intent: New figure. The graph and the decomposition of algorithms/05 p29, same names and positions as a05-td-slide29. The lecture has no figure on p36-37.
layout: fixed
panel: graph G
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
panel: tree T
t1 [bag="c d f" label="cdf"] @(1.5, 1.4); t2 [bag="b c f" label="bcf"] @(0.75, 0.7)
t3 [bag="d f g" label="dfg"] @(2.25, 0.7); t4 [bag="a b c" label="abc"] @(0, 0)
t5 [bag="b e f" label="bef"] @(1.5, 0); t6 [bag="g h" label="gh"] @(2.5, 0)
t1 -- t2; t1 -- t3; t2 -- t4; t2 -- t5; t3 -- t6
```

The answer: apart from the bag $X_t = \{b, c, f\}$, the three pieces of the tree hold three
parts of the graph. The parts share no vertex and have no edge between them. The bag is the
only link. The two lemmas below say this in general. First we need a name for "the part of the
graph that a piece of the tree holds".

## Notation

Here $T$ is a [[def:tree-decomposition|tree decomposition]] of $G$, and we use the
[[def:rooted-tree-notation|rooted-tree notation]] of the tree DP chapter.

::: definition {#def:td-subgraph-notation title="The graph of a subtree" defines="G_{T'}, G_t, V_t" source="algorithms/05 p36"}
**Notation:** Let $T'$ be a subtree of $T$.

- $G_{T'}$ is the subgraph of $G$ induced by the set $\bigcup_{t \in T'} X_t$
- if $T$ is clear from the context, $G_t = G_{T_t}$ and $V_t = V(G_t)$

(we assume all our trees to be rooted)
:::

::: intuition
Take a piece of the tree, collect all its bags, and keep the vertices of $G$ in them with the
edges of $G$ between them. For the subtree hanging below $t$ we write $G_t$, and $V_t$ for its
vertices.
:::

We build the graphs of some subtrees of the example, from small to large.

```graph id=a05-sep-notation widget=stepper
caption: The graph $G_{T'}$ for four subtrees $T'$. Filled vertices belong to $G_{T'}$, thick edges are its edges.
intent: New stepper on the graph of algorithms/05 p29 (rooted at cdf) for the notation of algorithms/05 p36.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
step: The subtree with the two nodes bcf and bef. Its bags cover b, c, e, f. The induced graph has the 4 edges bc, be, cf, ef.
class highlight: b c e f
class bold: b--c b--e c--f e--f
step: The subtree $T_t$ below the node $t$ = bcf also has abc. Now $V_t$ is a, b, c, e, f, and $G_t$ has 6 edges.
class highlight: a
class bold: a--b a--c
step: Below dfg we find the nodes dfg and gh. Then $V_t$ is d, f, g, h, and $G_t$ has 4 edges.
unclass highlight: a b c e
unclass bold: a--b a--c b--c b--e c--f e--f
class highlight: d g h
class bold: d--f d--g f--g g--h
step: For the root cdf, $T_t$ is the whole tree and $G_t$ is $G$: 8 vertices and 11 edges.
class highlight: a b c e
class bold: a--b a--c b--c b--e c--f e--f c--d
```

## Node separation

Delete one node $t$ from $T$. The tree breaks into components. Each component holds one part
of the graph, once we leave out the bag of $t$.

::: lemma {#lem:node-separation title="Node separation" source="algorithms/05 p36"}
Suppose that the graph $T \setminus \{t\}$ has components $T_1, T_2, \dots, T_d$. Then the
subgraphs
$$G_{T_1} \setminus X_t,\; G_{T_2} \setminus X_t,\; \dots,\; G_{T_d} \setminus X_t$$
have no vertices in common, and there are no edges between any of these graphs.
:::

The lecture states this without proof.

::: intuition
Vertices in $X_t$ form an interface separating the graphs $G_{T_i}$. Remove the bag, and the
pieces fall apart.
:::

In the example, $t$ is the node bcf and the bag is $\{b, c, f\}$.

```graph id=a05-sep-node widget=stepper
caption: Node separation at the node bcf. The ringed vertices b, c, f are the bag. The three parts outside the bag are filled in three different ways.
intent: New stepper for the node-separation lemma of algorithms/05 p36, on the graph of p29. Deleting bcf leaves T_1 = cdf, dfg, gh, then T_2 = abc, then T_3 = bef.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
mark interface: b c f
mark north: a
mark east: d g h
mark south: e
step: The node $t$ is bcf. Its bag $X_t$ is the interface.
class highlight: b c f
step: The three components of $T \setminus \{t\}$ hold the parts d g h, then a, then e once the bag is removed.
class color1: d g h
class color2: a
class color3: e
step: Every edge inside a part is thick. All other edges touch the bag.
class bold: d--g g--h
class muted: a--b a--c b--c b--e c--d c--f d--f e--f f--g
```

Look at [[fig:a05-sep-node#interface|the bag]]. The parts
[[fig:a05-sep-node#east|d, g, h]], [[fig:a05-sep-node#north|a]] and
[[fig:a05-sep-node#south|e]] have no vertex in common. Every edge that leaves a part ends in the bag.
Without removing $X_t$ the graphs $G_{T_i}$ do overlap: the vertex $c$ lies in the graph of
cdf, dfg, gh and in the graph of abc.

## Edge separation

Now delete an edge $(s, t)$ of $T$. The tree breaks into exactly two components. The two bags
$X_s$ and $X_t$ share some vertices.

::: lemma {#lem:edge-separation title="Edge separation" source="algorithms/05 p37"}
Let $T_s$ and $T_t$ be the two component subtrees of $T$ obtained by deleting an edge
$(s, t) \in E(T)$. Then the graphs
$$G_{T_s} \setminus (X_s \cap X_t) \quad\text{and}\quad G_{T_t} \setminus (X_s \cap X_t)$$
have no vertices in common, and there are no edges between these two graphs.
:::

The lecture states this without proof.

::: intuition
Vertices in $X_s \cap X_t$ form an interface between $G_{T_s}$ and $G_{T_t}$. This interface is
often smaller than a bag.
:::

In the example, take the edge between cdf and bcf. The shared vertices are $c$ and $f$.

```graph id=a05-sep-edge widget=stepper
caption: Edge separation at the edge between cdf and bcf. The ringed vertices c, f are the interface. The two sides are filled in two different ways.
intent: New stepper for the edge-separation lemma of algorithms/05 p37, on the graph of p29. Deleting the edge leaves cdf, dfg, gh on one side and bcf, abc, bef on the other.
layout: fixed
a @(0.5, 1.4); b @(0, 0.7); c @(1, 0.7); d @(2, 0.7)
e @(0, 0); f @(1, 0); g @(2, 0); h @(3, 0)
a -- b; a -- c; b -- c; b -- e; c -- d; c -- f; d -- f; d -- g; e -- f; f -- g; g -- h
mark interface: c f
mark left: a b e
mark right: d g h
step: The bags cdf and bcf share exactly c and f. This pair is the interface.
class highlight: c f
step: The side of bcf, abc, bef holds a, b, e outside the interface. The side of cdf, dfg, gh holds d, g, h.
class color1: a b e
class color2: d g h
step: Only 4 edges avoid c and f. All of them lie inside one side.
class bold: a--b b--e d--g g--h
class muted: a--c b--c c--d c--f d--f e--f f--g
```

The interface is [[fig:a05-sep-edge#interface|c and f]], two vertices where the bag had three.
The two sides are [[fig:a05-sep-edge#left|a, b, e]] and [[fig:a05-sep-edge#right|d, g, h]].

::: pitfall
We must remove the interface before we compare the two graphs. The graphs $G_{T_i}$ and
$G_{T_s}$, $G_{T_t}$ themselves usually share the vertices of the interface. In the example,
the vertex $c$ lies in both sides of the edge between cdf and bcf.
:::

::: pitfall
In the edge lemma, $T_s$ and $T_t$ are the two components of $T$ minus the edge. They need not
be the rooted subtrees $T_s$ and $T_t$ of the earlier notation: only one of them is a subtree
below a node, the other contains the root.
:::

## Check yourself

:::: quiz {#q:a05-sep-interface}
Take the edge between the nodes dfg and gh of the example decomposition. Which set is the
interface of the edge-separation lemma?

- [x] $\{g\}$
- [ ] $\{d, f, g\}$
- [ ] $\{g, h\}$

::: explanation
The interface is the intersection of the two bags. The bags are $\{d, f, g\}$ and $\{g, h\}$,
and they share only $g$. The side of gh holds $h$ outside the interface. The other side holds
$a, b, c, d, e, f$.
:::
::::

:::: quiz {#q:a05-sep-overlap}
Delete the node bcf. Which vertices lie in the graph of the component with abc and in the
graph of the component with cdf, dfg, gh?

- [ ] none
- [x] only $c$
- [ ] $b$, $c$ and $f$

::: explanation
The first graph is induced by $a, b, c$ and the second by $c, d, f, g, h$. They share only
$c$. The lemma does not claim that these graphs are disjoint. It claims this after removing
the bag $\{b, c, f\}$, and then nothing is left in common.
:::
::::
