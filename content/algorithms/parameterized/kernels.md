---
title: Kernelization
course: algorithms
chapter: parameterized
order: 1
lectures: [a06]
goal: Define reduction rules and kernels, and prove that every fixed-parameter tractable problem has a kernel.
stage: taught
priority: must
long: true # one page for the whole framework of the readings: two definitions, the kernel lemma with its walkthrough, and the two stated results
status: reviewed
---

A vertex cover is a set of vertices that touches every edge. Does the graph below have a vertex
cover of at most 2 vertices? Picture the same graph with a thousand more leaves at $c$. Which
parts can we throw away before we start to search, without changing the answer?

```graph id=a06-opening widget=figure
caption: Is there a vertex cover with at most 2 vertices? The vertex $c$ has 4 neighbours, and $z$ touches no edge.
intent: New example (the readings have no drawing). One vertex of degree above k = 2 (Grohe's observation (i), kernelization-grohe p2) and one isolated vertex; the same graph and positions are used in a06-preprocess.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
mark c: c
mark leaves: a b d e
mark z: z
```

Look at [[fig:a06-opening#c|the vertex $c$]]. If a cover leaves out $c$, it must contain
[[fig:a06-opening#leaves|all four of its neighbours]], and 4 is more than 2. So every cover of
size 2 contains $c$. We take $c$, delete it, and look for one more vertex. The vertex
[[fig:a06-opening#z|$z$]] touches no edge, so it never helps: we delete it, and the leaves too
once $c$ is gone.

What is left is one edge with a budget of 1. The answer is yes, and it is the answer for the
whole graph: $c$ and $x$ cover every edge. The thousand extra leaves would have changed
nothing. This is preprocessing: cheap steps that keep the answer and leave a small hard core.
A kernel is preprocessing whose result has a size bounded by the budget alone. For vertex
cover, the next page adds a third rule (Buss's kernel) and gets at most $k^2$ edges and
$2k^2$ vertices.

## Parameterized problems

An instance of a parameterized problem is a pair $(I, k)$: an input $I$ and a number $k$, the
parameter. The problem $Q$ is the set of its yes-instances. Above, $I$ is the graph and $k$ is
the budget 2: on these pages, budget, parameter and $k$ mean the same thing. Formally, inputs
are strings over a finite alphabet $\Sigma$, and $\Sigma^*$ is the set of all such strings.

Recall fixed-parameter tractability (FPT): $Q$ is FPT if some algorithm decides it in time
$f(k) \cdot \abs{I}^c$, for a computable function $f$ and a constant $c$.

## Reduction rules

::: definition {#def:reduction-rule title="Reduction rule" defines="data reduction rule, reduction rule, equivalent instances, safeness, safe reduction rule" source="algorithms/supplementary/kernelization-cygan p2"}
A **data reduction rule**, or simply **reduction rule**, for a parameterized problem $Q$ is a
function $\phi \colon \Sigma^* \times \N \to \Sigma^* \times \N$ that maps an instance $(I, k)$
of $Q$ to an equivalent instance $(I', k')$ of $Q$ such that $\phi$ is computable in time
polynomial in $\abs{I}$ and $k$. Two instances of $Q$ are **equivalent** if
$(I, k) \in Q$ if and only if $(I', k') \in Q$. This property of the reduction rule $\phi$,
that it translates an instance to an equivalent one, is the **safeness** of the rule: we say
that the rule is **safe**.
:::

::: intuition
A reduction rule is one cheap step that changes the instance but never the answer: a
yes-instance stays a yes-instance, and a no-instance stays a no-instance. To show that a rule
is safe, you prove both directions of this "if and only if".
:::

The steps of the opening are reduction rules for vertex cover. Here they run one after the
other on the same graph.

```graph id=a06-preprocess widget=stepper
caption: Two reduction rules shrink the opening instance with budget 2 to one edge with budget 1.
intent: New example on the graph and positions of a06-opening. Step 2 is Grohe's observation (i) (kernelization-grohe p2): a vertex of degree above k is in every vertex cover of at most k vertices, so (G, k) becomes (G - v, k - 1). Step 4 deletes vertices without edges.
layout: fixed
c @(1, 0.7); a @(0.2, 1.4); b @(1.8, 1.4); d @(0.2, 0); e @(1.8, 0)
x @(2.8, 1.4); y @(2.8, 0); z @(3.6, 0.7)
c -- a; c -- b; c -- d; c -- e; x -- y
step: Budget 2. The vertex $c$ has 4 neighbours.
class highlight: c
class bold: c--a c--b c--d c--e
step: A cover without $c$ needs $a$, $b$, $d$, $e$: 4 vertices, more than 2.
unclass highlight: c
class highlight: a b d e
step: So $c$ is in every small cover: delete it, budget 1.
remove c
unclass highlight: a b d e
step: Vertices without edges never help: delete them.
remove a b d e z
step: One edge with budget 1: a yes-instance, for example $x$.
class highlight: x
```

## Kernels

::: definition {#def:kernel title="Kernelization, kernel" aka="kernelization algorithm, problem kernel, polynomial kernel, linear kernel" defines="kernelization algorithm, kernel, size of a kernel, polynomial kernel, linear kernel" source="algorithms/supplementary/kernelization-cygan p2–3"}
For a preprocessing algorithm $\mathcal{A}$ that maps instances $(I, k)$ of $Q$ to instances
$\mathcal{A}(I, k)$, the **output size** is
$$\begin{aligned}
\mathrm{size}_{\mathcal{A}} &\colon \N \to \N \cup \set{\infty}, \\
\mathrm{size}_{\mathcal{A}}(k) &= \sup\bigl\{\abs{I'} + k' : \\
&\qquad\quad (I', k') = \mathcal{A}(I, k),\ I \in \Sigma^* \bigr\}.
\end{aligned}$$

A **kernelization algorithm**, or simply a **kernel**, for a parameterized problem $Q$ is an
algorithm $\mathcal{A}$ that, given an instance $(I, k)$ of $Q$, works in polynomial time and
returns an equivalent instance $(I', k')$ of $Q$. Moreover, we require that
$\mathrm{size}_{\mathcal{A}}(k) \le g(k)$ for some computable function $g \colon \N \to \N$.

Equivalently: there is a computable function $g$ such that whenever $(I', k')$ is the output
for an instance $(I, k)$, then $\abs{I'} + k' \le g(k)$. If $g$ is a polynomial (linear)
function of the parameter, then $Q$ admits a **polynomial (linear) kernel**. The output
$(I', k')$ is often also called a kernel.
:::

::: intuition
A kernel is a polynomial-time preprocessing that never changes the answer and whose output is
small: its size is at most $g(k)$, however large the input was. Only the parameter decides how
big the hard core can be.
:::

The supremum (sup) is the least upper bound: the largest output size over all inputs with this
$k$, or infinity if the outputs grow without bound.

The opening run shows the idea, but its two rules alone are not a kernel. With budget 2, a
graph of $n$ disjoint edges loses nothing, so the output grows with $n$. Buss's kernel on the
next page adds a third rule: more than $k^2$ edges left means no. Grohe calls the method the
kernelization method: compute the kernel first, then decide it by brute force, or as
efficiently as possible.

Three conventions from the readings:

- **Trivial answers.** Sometimes a rule decides the instance outright. Then the kernel returns
  a constant-size trivial yes-instance or no-instance, fixed once for the problem. For vertex
  cover, Grohe takes the two instances in the figure below.
- **Size.** Formally the size is the number of bits of $I'$ plus the value of $k'$. For a graph problem we
  usually count vertices and edges: "a kernel with $O(k^2)$ vertices".
- **The parameter.** Early definitions required $k' \le k$, since a larger parameter means a
  harder instance. The definition above drops this, but the kernels in Cygan's chapter satisfy it, apart from the trivial instances.

```graph id=a06-trivial-instances widget=figure
caption: The trivial instances of vertex cover, both with $k = 1$. One vertex: covered by the empty set, so yes. Two disjoint edges: each needs its own cover vertex, so no.
intent: From the reading (kernelization-grohe p2): the trivial yes-instance (G+, 1), one vertex and no edges, and the trivial no-instance (G-, 1), two disjoint edges. Vertex names are new.
layout: fixed
panel: yes-instance
v @(0, 0.5)
panel: no-instance
p @(0, 1); q @(1, 1); r @(0, 0); s @(1, 0)
p -- q; r -- s
mark edges: p--q r--s
```

## Kernels and FPT

::: lemma {#lem:fpt-kernel title="FPT problems have kernels" aka="Lemma 2.2, FPT implies kernel" source="algorithms/supplementary/kernelization-cygan p4"}
If a parameterized problem $Q$ is FPT then it admits a kernelization algorithm.
:::

::: intuition
Run the FPT algorithm with a timer. If it finishes, we know the answer and return a tiny
trivial instance. If the timer runs out, the input must have been small compared with $f(k)$,
so the input itself is already a kernel.
:::

## Why it is true

The proof is a **clock argument**: we run the FPT algorithm for a fixed polynomial number of
steps, and show that running out of time is only possible on small inputs.

:::: walkthrough {for=lem:fpt-kernel}
```graph id=a06-fpt-kernel widget=stepper
caption: The kernelization of the proof. $I$: the input, $A$: the FPT algorithm with a timer, $Y$ and $N$: the trivial instances, $K$: the input returned unchanged.
intent: New figure (the reading has none): a flow chart of the kernelization in the proof of Lemma 2.2 (kernelization-cygan p4). The figure language has no boxes or notes, so the cases are vertices.
type: directed
layout: fixed
in [label="I"] @(0, 0.65); A @(1.5, 0.65)
yes [label="Y"] @(3, 1.3); no [label="N"] @(3, 0.65); out [label="K"] @(3, 0)
in -> A; A -> yes; A -> no; A -> out
mark A: A
mark in: in
mark trivial: yes no
mark out: out
step: $A$ decides $Q$ in time $f(k) \cdot \abs{I}^c$.
class current: A
step: Run $A$ on $(I, k)$ for at most $\abs{I}^{c+1}$ steps.
class path: in->A
step: $A$ answered: return a trivial instance.
class highlight: yes no A->yes A->no
step: $A$ did not answer: return $(I, k)$.
unclass highlight: yes no A->yes A->no
class muted: yes no A->yes A->no
class highlight: out A->out
step: Compare the two running times.
unclass current: A
class highlight: A
step: Not finished, so $\abs{I} < f(k)$.
class highlight: in
step: The output has size at most $f(k) + k$.
class visited: out
```

::: step
We use the hypothesis that $Q$ is FPT. So some algorithm [[fig:a06-fpt-kernel#A|$A$]] decides
every instance $(I, k)$ in time $f(k) \cdot \abs{I}^c$, with $f$ computable and $c$ a
constant. We build a kernelization algorithm around $A$.
:::

::: step
Given [[fig:a06-fpt-kernel#in|the input]], we run $A$ on it, but stop it after
$\abs{I}^{c+1}$ steps. Since $c$ is a constant, this is a polynomial in the input size. So our
algorithm works in polynomial time, as the definition of a kernel demands.
:::

::: step
Case 1: $A$ stops within the time and answers. The answer of $A$ is correct, so we return
[[fig:a06-fpt-kernel#trivial|the trivial yes-instance or the trivial no-instance]]. It is
equivalent to the input, and its size is a constant.
:::

::: step
Case 2: $A$ has not answered yet. Then we return [[fig:a06-fpt-kernel#out|the input itself]].
An instance is equivalent to itself, so this output is correct too. It remains to show that it
is small.
:::

::: step
By the hypothesis, $A$ always finishes within $f(k) \cdot \abs{I}^c$ steps. Here it did not
finish within $\abs{I}^{c+1}$ steps. So the first number must be the larger one.
:::

::: step
So $f(k) \cdot \abs{I}^c > \abs{I}^{c+1}$. Both sides contain the factor "input size to the
power $c$", which is positive for a non-empty input, so we divide by it and get $\abs{I} < f(k)$.
:::

::: step
So in case 2 the output has size $\abs{I} + k \le f(k) + k$, and in case 1 a constant size.
Both bounds depend on $k$ only, and they are computable because $f$ is. So this algorithm is a
kernelization algorithm for $Q$.
:::
::::

::: proof
Since $Q$ is FPT, there is an algorithm $A$ deciding if $(I, k) \in Q$ in time
$f(k) \cdot \abs{I}^c$ for some computable function $f$ and a constant $c$. We obtain a
kernelization algorithm for $Q$ as follows. Given an input $(I, k)$, the kernelization
algorithm runs $A$ on $(I, k)$ for at most $\abs{I}^{c+1}$ steps; as $c$ is a constant, this
takes polynomial time.

If $A$ terminates with an answer, use that answer to return either that $(I, k)$ is a
yes-instance or that it is a no-instance, that is, the trivial yes-instance or the trivial
no-instance, which are equivalent to $(I, k)$ and have constant size.

If $A$ does not terminate within $\abs{I}^{c+1}$ steps, then return $(I, k)$ itself as the
output of the kernelization algorithm. Since $A$ did not terminate in $\abs{I}^{c+1}$ steps,
we have $f(k) \cdot \abs{I}^c > \abs{I}^{c+1}$, and thus $\abs{I} < f(k)$. Consequently
$\abs{I} + k \le f(k) + k$, and we obtain a kernel of size at most $f(k) + k$ (or the constant
size of the trivial instances); this upper bound is computable as $f(k)$ is a computable
function.
:::

The converse holds as well. The reason: after the kernel,
the instance has size at most $g(k)$, so any algorithm that decides it, however slow, adds only
a function of $k$ to the polynomial time of the kernel.

::: observation {#obs:kernel-fpt title="A decidable problem with a kernel is FPT" source="algorithms/supplementary/kernelization-cygan p4"}
If a parameterized problem $Q$ admits a kernelization algorithm and some algorithm (with any
running time) decides whether $(I, k) \in Q$, then $Q$ is FPT. Together with
[[lem:fpt-kernel]]: a decidable problem admits a kernel if and only if it is fixed-parameter
tractable.
:::

::: intuition
For decidable problems, kernels are, in a sense, another way of defining FPT. Shrink the instance to size $g(k)$ first, then any
exact algorithm on the small instance costs only a function of $k$.
:::

The kernel of the lemma is usually useless in practice: its size $f(k) + k$ is often
exponential in $k$. Concrete reduction rules often give quadratic or even linear kernels, so for
each FPT problem one asks whether it has a polynomial kernel. Not every one has.

The next result is from Grohe, who writes an instance as one string $x$ and its parameter as a
function value $\kappa(x)$; with $\kappa(x) = k$ this is the same setting as the pairs above.
PTIME is the class of problems decidable in polynomial time. EXPTIME-complete problems are the
hardest problems decidable in exponential time, and they are not in PTIME.

::: proposition {#prop:fpt-no-polynomial-kernel title="Not every FPT problem has a polynomial kernel" aka="Example 9.3" source="algorithms/supplementary/kernelization-grohe p2"}
Let $Q \subseteq \Sigma^*$ be a problem that is EXPTIME-complete (and hence not in PTIME), and
let $\kappa \colon \Sigma^* \to \N$ be defined by $\kappa(x) := \lceil \log \log \max(\abs{x}, 4) \rceil$. Then
$(Q, \kappa)$ is fixed-parameter tractable, but if $(Q, \kappa)$ had a polynomial kernelization,
then $Q$ would be decidable in polynomial time.
:::

<!-- REVIEW: Grohe writes "Q ∈ Σ*", "κ : Σ* → Σ*" and "κ(x) := log log |x|"; changed to ⊆, codomain N, the ceiling, and max(|x|, 4) so that log log is defined for |x| ≤ 1, so that κ is a parameterization. -->

::: intuition
The parameter here is tiny, so a running time of the form $f(\kappa(x))$ can already pay for an
exponential-time algorithm. A polynomial kernel would shrink the input too much. Stated
without proof.
:::

::: pitfall
The size bound must depend on $k$ only. A polynomial-time step that makes every instance one bit
smaller is not a kernel, and for an NP-hard problem it would even give P = NP. Small
instances compared with $k$ need no further shrinking.
:::

::: pitfall
A rule that deletes a vertex usually has to change $k$ as well. Deleting a vertex of degree
above $k$ from a vertex cover instance is safe only together with lowering $k$ to $k - 1$: the
first quiz below shows what goes wrong otherwise. Buss's kernel for vertex cover on the next
page uses this rule with the lowered $k$.
:::

```graph id=a06-unsafe-rule widget=figure
caption: The instance of the first quiz with $k = 2$, before and after deleting $c$ without lowering $k$.
intent: New figure for the quiz q:a06-unsafe-rule: a star at c with four leaves and the disjoint edges xy and uw (smallest cover 3), and the same graph without c (smallest cover 2).
layout: fixed
panel: before
c @(0.8, 0.7); a @(0, 1.4); b @(1.6, 1.4); d @(0, 0); e @(1.6, 0)
x @(2.5, 1.4); y @(2.5, 0); u @(3.3, 1.4); w @(3.3, 0)
c -- a; c -- b; c -- d; c -- e; x -- y; u -- w
panel: after deleting c
a @(0, 1.4); b @(1.6, 1.4); d @(0, 0); e @(1.6, 0)
x @(2.5, 1.4); y @(2.5, 0); u @(3.3, 1.4); w @(3.3, 0)
x -- y; u -- w
```

## Check yourself

:::: quiz {#q:a06-unsafe-rule}
A graph consists of a star with centre $c$ and four leaves, and two more edges $xy$ and $uw$,
disjoint from the star and from each other. The budget is $k = 2$. A rule deletes $c$ because
its degree is above $k$, but keeps $k = 2$. What happens?

- [ ] Nothing goes wrong: both instances are yes-instances.
- [x] The rule is not safe: the input is a no-instance, the output a yes-instance.
- [ ] The rule is not safe: the input is a yes-instance, the output a no-instance.

::: explanation
Every cover of size 2 must contain $c$, otherwise it needs the four leaves. Then it needs one
more vertex for $xy$ and one for $uw$: 3 vertices, so the input is a no-instance. After deleting
$c$, the two edges $xy$ and $uw$ remain, and $\set{x, u}$ covers them with 2 vertices: a
yes-instance. With $k$ lowered to 1, the output would correctly be a no-instance.
:::
::::

:::: quiz {#q:a06-kernel-bound}
An FPT algorithm $A$ runs in time $2^k \cdot \abs{I}^2$. The kernelization from the proof of
[[lem:fpt-kernel|the lemma]] runs it on an instance with $k = 10$, and $A$ does not answer in time. What is the
bound $f(k) + k$ on the size of the output that the proof gives?

answer: 1034

::: explanation
Here $f(k) = 2^k$ and $c = 2$. The timer stops $A$ after $\abs{I}^3$ steps. Not answering in
time gives $2^{10} \cdot \abs{I}^2 > \abs{I}^3$, so $\abs{I} < 2^{10} = 1024$. The output is the
input, so its size is $\abs{I} + k \le f(k) + k = 1024 + 10 = 1034$. Since sizes are whole
numbers, $\abs{I} \le 1023$ and even 1033 holds; the proof states the bound $f(k) + k$.
:::
::::

## More

- Why the size is measured against $k$ (kernelization-cygan p1): a polynomial-time algorithm
  that shrinks every instance of an NP-hard problem by one bit would give P = NP. So
  preprocessing is defined to shrink large instances with a small parameter, while instances
  that are small compared with their parameter need no further processing.
- Grohe's form of the definition (kernelization-grohe p2): a polynomial-time computable
  function $K$ with $x \in Q \iff K(x) \in Q$ and $\abs{K(x)} \le h(\kappa(x))$ for a
  computable $h$. It is polynomial (Definition 9.1) if $\abs{K(x)} \le p(\kappa(x))$ for a
  polynomial $p$. Grohe adds that we usually want $\kappa(K(x)) \le \kappa(x)$, the condition $k' \le k$; it is not part of his definition.
- Buss's kernel for vertex cover (its reduction rules, the bound of $k^2$ edges, and what to do
  when no rule applies) is on the next page of this chapter.
