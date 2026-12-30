---
title: "research"
description: "I've always been awed by all the word 'research' implies and encapsulates: standing at the bleeding edge of all of human knowledge, daring to take the leap, and pushing at the frontiers to go beyond. It comes close to the other very daunting things I've imagined over the years, like being lost in space, our imminent mortality, and running out of time in the exam hall."
showDate: false
showTableOfContents: true
---
## A normal form and bounds for minimal knots on the lattice

<!-- AIWROTE -->
*B.Tech project (MA 498 and MA 499), Department of Mathematics, IIT Guwahati, 2025 to the present (ongoing). Supervised by Prof. K. V. Srikanth, with Srinjoy Som.*

{{< claim kind="Definition" name="minimal lattice length" >}}
A knot can be realised as a closed self-avoiding polygon in the simple cubic lattice \\(\mathbb{Z}^3\\). The **minimal lattice length** of a knot type \\(K\\) is the fewest unit edges any such polygon needs.
{{< /claim >}}

{{< mn tilt="-2" >}}The [home page](/) is running exactly this search, live, in your browser.{{< /mn >}}

{{< walks >}}

The best known general bounds for a knot given its crossing number give us loose inequalities from both sides. Only for a few handpicked knots do we know the exact minimal length in the lattice.

<!-- AIWROTE -->
| Knot | | Minimal length | Known since |
|---|---|---|---|
| \\(0_1\\) | unknot | 4 | trivially |
| \\(3_1\\) | trefoil | 24 | Diao, 1993 |
| \\(4_1\\) | figure-eight | 30 | Scharein et al., 2009 |
| \\(5_1\\) | cinquefoil | 34 | Scharein et al., 2009 |
| \\(5_2\\) | three-twist | 36 | Chhabra & Som, 2026 |

Our project attacks the gap with a tetradent:

{{< steps >}}
{{< step title="Better upper bounds, found numerically" >}}
Searching for shorter lattice embeddings of specific knots with stochastic search and learning-based methods, {{< unfold "including reinforcement learning" >}}The moves are the BFACF moves, which shuffle a polygon around without ever changing its knot type. The search is over which moves to make, and in what order.{{< /unfold >}}, with every candidate certified by computing its knot type.
{{< /step >}}
<!-- AIWROTE -->
{{< step title="Better lower bounds" >}}
Exhibiting a knot of length \\(N\\) proves an upper bound for its knot type. Proving a lower bound \\(M\\) is harder: we must show that *no* closed self-avoiding polygon of length \\(< M\\) realizes that knot. Raw polygon counts grow like \\(\mu^n\\) with \\(\mu \approx 4.684\\) (roughly \\(21.9\times\\) per two steps), making brute force at \\(n = 34\\) intractable. We instead choose a canonical shortest representative (pushed down via height potentials and square moves) that must satisfy seven local conditions, {{< unfold "the DMON1–DMON7 tests" >}}(Dynamic Midwalk Obligation Neutralizer){{< /unfold >}}. The **PanDMONium theorem** proves completeness of mid-walk pruning, cutting the growth factor from about \\(21.9\\) down to about \\(6\\) per two steps. Across \\(1{,}358\\) split runs up to \\(n = 34\\) (about \\(2.27 \times 10^{12}\\) search nodes, formalised in **Lean 4** and cross-checked in C++), the search returns \\(33{,}000\\) words—none of length \\(\le 22\\), giving a new computational proof that \\(\operatorname{Len}(3_1) = 24\\)—and each returned word is ruled out as \\(5_2\\) by a **Fox 7-colouring** certificate (all constant colourings, whereas \\(5_2\\) has \\(49\\)).
{{< /step >}}
<!-- AIWROTE -->
{{< step title="Better analytic bounds" >}}
Tightening general upper and lower bounds on minimal length as a function of crossing number, and finding stronger DMON conditions that can be checked mid-walk—reaching length \\(40\\) (to settle \\(6_1, 6_2, 6_3\\), and \\(3_1 \# 3_1\\)) would otherwise take roughly \\(50\times\\) the computation used for \\(5_2\\).
{{< /step >}}
<!-- AIWROTE -->
{{< step title="From knots to links" >}}
Extending results that are currently stated only for knots to multi-component links.
{{< /step >}}
{{< /steps >}}

<!-- AIWROTE -->
The first half of the project was a survey: group presentations, Tietze transformations, and computing knot groups with the Seifert–van Kampen theorem. The second half was the computational study above. Both halves were graded AA.

<!-- AIWROTE -->
So far: no lattice lengths were published for knots with eleven crossings, except for two. We now have a certified polygon for every one of the 552 prime knots with eleven crossings. These are upper bounds, not exact values; a deeper second search shortened 30 of them, each by exactly two edges.

<!-- AIWROTE -->
{{< claim kind="Conjecture" name="arc index" >}}
\\(\operatorname{Len}(K) \ge 4\alpha(K) + 4\\), where \\(\alpha(K)\\) is the arc index. It holds for all 801 prime knots up to eleven crossings in our tables, with equality only for the trefoil.
{{< /claim >}}

<!-- AIWROTE -->
### Preprint

<!-- AIWROTE -->
{{< claim kind="Preprint" name="arXiv:2612.27837" >}}
**The knot \\(5_2\\) needs 36 steps on the cubic lattice.**
Chaitanya Chhabra, Srinjoy Som. December 17, 2026.
Geometric Topology (`math.GT`), Combinatorics (`math.CO`).

arXiv: [arXiv:2612.27837](https://arxiv.org/abs/2612.27837) · DOI: [10.48550/arXiv.2612.27837](https://doi.org/10.48550/arXiv.2612.27837)
{{< /claim >}}

<!-- AIWROTE -->
See [projects](/projects/lattice-knots/) for the code repositories.

## The uniformisation theorem

<!-- AIWROTE -->
*Visiting Students' Research Programme, School of Mathematics, Tata Institute of Fundamental Research, Colaba, Mumbai. 20 May to 21 June 2024.*

<!-- AIWROTE -->
Nineteen students were selected nationally for the mathematics programme that year. Mine was a reading project that ended in a talk.

<!-- AIWROTE -->
{{< claim kind="Theorem" name="Klein, Koebe, Poincaré" >}}
Every simply connected Riemann surface is conformally equivalent to exactly one of the open unit disc \\(\mathbb{D}\\), the complex plane \\(\mathbb{C}\\), or the Riemann sphere \\(\hat{\mathbb{C}}\\).
{{< /claim >}}

{{< surfaces >}}

<!-- AIWROTE -->
{{< mn tilt="1.5" >}}Klein is said to have thought of it at 2:30 am, mid asthma attack.{{< /mn >}}

<!-- AIWROTE -->
The route I followed goes through potential theory, after the last chapter of Gamelin's *Complex Analysis*.

{{< steps >}}
<!-- AIWROTE -->
{{< step title="Subharmonic functions on a Riemann surface" >}}
Harmonic and subharmonic functions make sense chart by chart, and the maximum principle survives the move from the plane.
{{< /step >}}
<!-- AIWROTE -->
{{< step title="Perron's method" >}}
Take the supremum of a well-chosen family of subharmonic functions. The result is either harmonic or identically \\(+\infty\\).
{{< /step >}}
<!-- AIWROTE -->
{{< step title="Green's functions" >}}
Apply Perron's method to functions with a logarithmic pole. If a Green's function exists, the surface maps conformally onto the disc, by way of the Riemann mapping theorem.
{{< /step >}}
<!-- AIWROTE -->
{{< step title="Bipolar Green's functions" >}}
These exist on every Riemann surface. When there is no Green's function, they give a conformal map onto the plane or the sphere instead.
{{< /step >}}
{{< /steps >}}
