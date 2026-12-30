---
title: "Lattice knots"
# AIWROTE
summary: "We built a collaborative repository for our Lean 4 proof that the knot 5₂ needs 36 steps on the cubic lattice, and I added a distributed runner repository to split the search across GitHub Actions."
weight: 20
showDate: false
---
{{< tagreel tags="knot theory, lean 4, exhaustive search" >}}

<!-- AIWROTE -->
We created these repositories to hold the code, formal proofs, and ongoing computational experiments behind our [lattice knots research](/research/) and our preprint [arXiv:2612.27837](https://arxiv.org/abs/2612.27837), though both repositories also contain work that goes beyond the preprint itself. In the main collaborative repository that I maintain with Srinjoy Som (`srinjoysom11/-K-NOT_THEORY`), we put together the [interactive web edition](https://srinjoysom11.github.io/-K-NOT_THEORY/site/) of the paper with full proofs and interactive 3D figures, the arXiv-format LaTeX source and PDF (`research/exact/paper/len52.pdf`), the Lean 4 formalisation (`research/exact/lean/Len52/`, whose main theorem is `no_short` in `Main.lean`), and the verified computation record (`research/exact/out/lean/COMPCERT.txt`). We released the code in that repository under the MIT licence and released the papers, figures, documentation, and data under CC BY 4.0.

<!-- AIWROTE -->
Because checking all of the split search jobs up to length 34 takes a large amount of compute, I also put together a separate repository under my own account (`chai314/-K-NOT_THEORY`) so that friends and contributors can fork it, enable GitHub Actions, and install the PanDMONium Runner GitHub App to run parts of the exhaustive search on their own free runners. I connected that repository to a small [live compute dashboard](https://chai314.github.io/-K-NOT_THEORY/compute/) so that we can watch progress across the contributed jobs as we keep working on larger lengths and tighter bounds.

## Repos

{{< github repo="srinjoysom11/-K-NOT_THEORY" showThumbnail=false >}}

{{< github repo="chai314/-K-NOT_THEORY" showThumbnail=false >}}
