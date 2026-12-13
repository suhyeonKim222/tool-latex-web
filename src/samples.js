/**
 * Built-in examples shared by the browser interface and regression tests.
 * Keep these strings aligned with their corresponding fixture files.
 */
export const mlBenchmarkCsv = `Model,Dataset,Accuracy (↑),F1 (↑),Error (↓),Notes
Proposed,ImageNet-1K,94.23 ± 0.41,92.8 ± 0.6,0.057 ± 0.004,"ViT-L, fine-tuned with augmentation"
Baseline A,ImageNet-1K,91.70 ± 0.52,90.1 ± 0.7,0.083 ± 0.006,"ResNet-50, standard recipe"
Baseline B,ImageNet-1K,91.70 ± 0.52,90.1 ± 0.7,0.083 ± 0.006,"Tie on all reported metrics"
Robust model,ImageNet-C,-1.25 ± 0.08,78.4 ± 1.1,-0.42 ± 0.03,"Negative change vs. clean set"
`;

export const edgeCasesTsv = `Method\tQuoted label\tScore (↑)\tLatency (↓)\tComment
Alpha\t"Smith, Jones, and Lee"\t0.95\t-1.20\t"Best score, tied"
Beta\t"Quoted\tlabel with tab"\t0.95\t-1.20\t"Tie for best; includes an embedded tab"
Gamma\tPlain\t-0.25\t3.50\tNegative score
Delta\t"Contains ""quoted"" text"\tN/A\t\tMissing score and latency
Short row\tOnly two fields
`;

export const messyRefsBib = `@article{smith2021nested,
  author = {Smith, Jane and Doe, John},
  title = {Nested {Transformer} Results for {DNA} Sequences},
  journal = {Journal of Tests},
  year = {2021},
  volume = {12},
  doi = {https://doi.org/10.5555/example.2021.01}
}

@article{smith_duplicate_doi,
  author = {Smith, Jane and Doe, John},
  title = {A Short Duplicate Record},
  journal = {Journal of Tests},
  year = {2021},
  doi = {doi:10.5555/example.2021.01}
}

@inproceedings{garcia2022accent,
  author = {Garc{\\'i}a, Elena and O{\\"{n}}eil, Pat},
  title = {Learning with {\\textbf{Nested Groups}} and & markers},
  booktitle = {Proceedings of the Example Conference},
  year = {2022},
  pages = {10--18},
  note = {Repeated title record}
}

@inproceedings{garcia_title_duplicate,
  author = {García, Elena and O'Neil, Pat},
  title = {Learning with Nested Groups and & markers},
  booktitle = {Proceedings of the Example Conference},
  year = {2022}
}

@misc{missing_fields,
  author = {Research Group},
  title = {An Incomplete Reference with {Nested {Braces}}},
  year = {2020}
}
`;

export const samples = Object.freeze({
  mlBenchmarkCsv,
  edgeCasesTsv,
  messyRefsBib,
});
