// Biology 2 (BIO2): heredity, the molecular basis of inheritance, evolution
// and classification, the second half of SHS biology (Biology 1 covers the
// cell, biomolecules and energy). Format: see index.js.

export default {
    code: "BIO2",
    modules: [
        {
            title: "Mendelian Genetics",
            description: "Mendel's laws, Punnett squares, and monohybrid and dihybrid crosses",
            term: "1st Term",
            handout: {
                objectives: [
                    "state Mendel's laws of dominance, segregation, and independent assortment;",
                    "use genotype, phenotype, homozygous, and heterozygous correctly;",
                    "solve monohybrid and dihybrid crosses with Punnett squares."
                ],
                content: [
                    ["h", "1. Gregor Mendel and his peas"],
                    ["p", "Gregor Mendel, an Austrian monk, bred garden pea plants in the 1850s and 1860s. Peas were a good choice: they grow fast, have clear either-or traits (tall or short, round or wrinkled seeds), and can be self-pollinated or cross-pollinated by hand. From thousands of crosses he found that traits are passed on as separate units, now called genes."],
                    ["h", "2. Key terms"],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Term", "Meaning"],
                            ["Allele", "A form of a gene, e.g. T (tall) or t (short)."],
                            ["Genotype", "The alleles an organism has: TT, Tt, or tt."],
                            ["Phenotype", "The trait that shows: tall or short."],
                            ["Homozygous", "Two identical alleles (TT or tt)."],
                            ["Heterozygous", "Two different alleles (Tt)."],
                            ["Dominant / recessive", "A dominant allele (T) shows whenever present; a recessive allele (t) shows only in tt."]
                        ]
                    }],
                    ["h", "3. Mendel's laws"],
                    ["term", "Law of Dominance", "In a heterozygote, the dominant allele hides the recessive one."],
                    ["term", "Law of Segregation", "The two alleles of a gene separate when gametes form, so each gamete carries only one."],
                    ["term", "Law of Independent Assortment", "Alleles of different genes (on different chromosomes) are sorted into gametes independently of each other."],
                    ["h", "4. A monohybrid cross: Tt x Tt"],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["", "T", "t"],
                            ["T", "TT", "Tt"],
                            ["t", "Tt", "tt"]
                        ]
                    }],
                    ["p", "Genotypic ratio 1 TT : 2 Tt : 1 tt. Phenotypic ratio 3 tall : 1 short. Each box is a 1/4 chance for every offspring, not a fixed count."],
                    ["h", "5. A dihybrid cross: RrYy x RrYy"],
                    ["p", "R = round seed, r = wrinkled; Y = yellow seed, y = green. Each parent makes four kinds of gametes (RY, Ry, rY, ry), giving a 4 x 4 Punnett square of 16 boxes. The phenotypic ratio is 9 round yellow : 3 round green : 3 wrinkled yellow : 1 wrinkled green."],
                    ["note", "A Punnett square gives probabilities. A couple with a 1/4 chance of a tt child can have four tt children, or none."]
                ],
                questions: [
                    "In pea plants, purple flowers (P) are dominant over white (p). What is the phenotype of a Pp plant?",
                    "Give the genotypic and phenotypic ratios of a Pp x pp cross.",
                    "Which of Mendel's laws explains why a gamete carries only one allele of each gene?",
                    "How many different gametes can an RrYy plant produce? List them.",
                    "In an RrYy x RrYy cross, what fraction of the offspring are wrinkled and green?"
                ],
                answers: [
                    "Purple, because the dominant P allele shows when present.",
                    "Genotypes 1 Pp : 1 pp; phenotypes 1 purple : 1 white.",
                    "The Law of Segregation.",
                    "Four: RY, Ry, rY, and ry.",
                    "1/16 (only rryy is wrinkled and green)."
                ]
            },
            assignments: [
                { title: "Monohybrid Cross Problem Set", rubric: [["Correct Punnett squares for all five problems", 10], ["Correct genotypic and phenotypic ratios", 6], ["Solutions shown clearly, with a key for the letters used", 4]], instructions: "Solve five monohybrid cross problems of your own design or from the handout, using a different trait for each (for example flower color, seed shape, pod color, plant height, and tongue rolling). For each, write the parents' genotypes, draw the Punnett square, and give the genotypic and phenotypic ratios." },
                { title: "Family Trait Survey", rubric: [["Survey of at least three family members on three traits", 8], ["Possible genotypes given for each person", 8], ["Explanation that uses dominant, recessive, and segregation", 4]], instructions: "Survey at least three members of your family on three easily seen traits often used in class (for example free or attached earlobes, tongue rolling, widow's peak). Present the results in a table, give the possible genotypes of each person, and explain how a trait can skip a generation. Note: real human traits are often more complex than one gene; treat these as classroom examples." }
            ]
        },
        {
            title: "Non-Mendelian Inheritance",
            description: "Incomplete dominance, codominance, multiple alleles, and sex-linked traits",
            term: "1st Term",
            handout: {
                objectives: [
                    "distinguish incomplete dominance, codominance, multiple alleles, and polygenic traits;",
                    "solve crosses involving the ABO blood groups;",
                    "solve crosses involving X-linked traits such as hemophilia and color blindness."
                ],
                content: [
                    ["h", "1. When Mendel's simple rules are not enough"],
                    ["p", "Many traits do not follow a simple dominant-recessive pattern. These patterns still obey segregation; only the way alleles show in the phenotype differs."],
                    ["term", "Incomplete dominance", "The heterozygote shows a blend. Red (RR) x white (WW) four o'clock flowers give pink (RW). Crossing two pink plants gives 1 red : 2 pink : 1 white."],
                    ["term", "Codominance", "Both alleles show fully. A roan cow has both red and white hairs; a person with type AB blood makes both A and B antigens."],
                    ["term", "Multiple alleles", "A gene has more than two alleles in the population. The ABO gene has three: I^A, I^B, and i."],
                    ["term", "Polygenic traits", "Several genes add up to one trait, giving a range of phenotypes: height and skin color."],
                    ["h", "2. ABO blood groups"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Blood type", "Possible genotypes"],
                            ["A", "I^A I^A or I^A i"],
                            ["B", "I^B I^B or I^B i"],
                            ["AB", "I^A I^B (codominant)"],
                            ["O", "i i"]
                        ]
                    }],
                    ["p", "Example: I^A i x I^B i can give all four types, each with a 1/4 chance: AB (I^A I^B), A (I^A i), B (I^B i), and O (ii)."],
                    ["h", "3. Sex-linked traits"],
                    ["p", "Genes on the X chromosome are X-linked. Females are XX and males are XY, so a male has only one copy of each X-linked gene and shows a recessive X-linked trait whenever he inherits it. This is why hemophilia and red-green color blindness are more common in males."],
                    ["p", "Example: a carrier mother (X^H X^h) and a father with normal clotting (X^H Y). Daughters: 1/2 X^H X^H, 1/2 X^H X^h (carriers), none affected. Sons: 1/2 X^H Y (normal), 1/2 X^h Y (hemophilia)."],
                    ["note", "Sons get their X chromosome from their mother, so an X-linked trait in a son comes from the mother's side."]
                ],
                questions: [
                    "Two pink four o'clock plants (RW) are crossed. Give the phenotypic ratio.",
                    "How is codominance different from incomplete dominance?",
                    "A type O mother and a type AB father: what blood types can their children have?",
                    "Why are X-linked recessive traits more common in males?",
                    "A color-blind man (X^c Y) and a homozygous normal woman (X^C X^C) have children. What fraction of their daughters are carriers?"
                ],
                answers: [
                    "1 red : 2 pink : 1 white.",
                    "In codominance both alleles show fully (red and white hairs); in incomplete dominance the heterozygote is a blend (pink).",
                    "A (I^A i) or B (I^B i), each with a 1/2 chance; never O or AB.",
                    "Males have only one X chromosome, so one recessive allele is enough to show the trait.",
                    "All of them (every daughter gets X^c from the father and X^C from the mother)."
                ]
            },
            assignments: [
                { title: "Blood Type and Codominance Worksheet", rubric: [["Correct genotypes and Punnett squares", 10], ["Correct probabilities for each blood type", 6], ["Clear labels and explanation", 4]], instructions: "Work out four crosses: I^A I^A x ii, I^A i x I^B i, I^A I^B x ii, and I^A I^B x I^A I^B. For each, draw the Punnett square and give the probability of each blood type among the children. End with two sentences explaining why ABO shows both codominance and multiple alleles." },
                { title: "Pedigree Analysis of an X-linked Trait", rubric: [["Correctly drawn pedigree with standard symbols", 8], ["Correct genotypes for every person", 10], ["Explanation of the inheritance pattern", 7]], instructions: "Draw a three-generation pedigree for a family with hemophilia (an invented family): a carrier grandmother, her children, and her grandchildren, with at least ten people in all. Use squares for males, circles for females, and shading for affected people. Write the genotype of every person and explain how you know the trait is X-linked recessive." },
                { title: "Inheritance Patterns Concept Map", rubric: [["All five patterns included with correct definitions", 10], ["One correct example for each", 5], ["Clear, organized layout", 5]], instructions: "Make a concept map comparing complete dominance, incomplete dominance, codominance, multiple alleles, and sex-linked inheritance. For each pattern give a definition, an example (plant, animal, or human), and the expected ratio of a typical cross. It may be hand-drawn and photographed, or made on a computer." }
            ]
        },
        {
            title: "DNA, RNA, and Protein Synthesis",
            description: "DNA structure, replication, transcription, and translation",
            term: "2nd Term",
            handout: {
                objectives: [
                    "describe the structure of DNA and the base-pairing rules;",
                    "explain semiconservative DNA replication;",
                    "transcribe a DNA template into mRNA and translate it into amino acids."
                ],
                content: [
                    ["h", "1. The structure of DNA"],
                    ["p", "DNA (deoxyribonucleic acid) is a double helix, described by James Watson and Francis Crick in 1953 using X-ray images made by Rosalind Franklin. Each strand is a chain of nucleotides; each nucleotide has a phosphate group, the sugar deoxyribose, and a nitrogen base."],
                    ["p", "The bases pair across the two strands: adenine with thymine (A-T, two hydrogen bonds) and guanine with cytosine (G-C, three hydrogen bonds). The two strands run in opposite directions (antiparallel)."],
                    ["h", "2. DNA replication"],
                    ["p", "Before a cell divides it copies its DNA. Helicase unzips the double helix; DNA polymerase adds matching nucleotides to each old strand; ligase joins the pieces. Each new DNA molecule keeps one old strand and one new strand, so replication is semiconservative."],
                    ["h", "3. From DNA to protein"],
                    ["table", {
                        widths: [0.22, 0.26, 0.52],
                        labels: true,
                        rows: [
                            ["Step", "Where", "What happens"],
                            ["Transcription", "Nucleus", "RNA polymerase reads the DNA template strand and builds mRNA. RNA has uracil (U) instead of thymine."],
                            ["Translation", "Ribosome (cytoplasm)", "The ribosome reads mRNA three bases at a time (a codon). Each tRNA carries an amino acid and has an anticodon that pairs with the codon."]
                        ]
                    }],
                    ["h", "4. Worked example"],
                    ["term", "DNA template", "3'-TAC CGA TTT ACT-5'"],
                    ["term", "mRNA", "5'-AUG GCU AAA UGA-3' (A pairs with U, T with A, C with G, G with C)"],
                    ["term", "Amino acids", "AUG = methionine (start), GCU = alanine, AAA = lysine, UGA = stop. The chain is Met-Ala-Lys."],
                    ["note", "AUG is the start codon. UAA, UAG, and UGA are stop codons: they code for no amino acid and end translation."]
                ],
                questions: [
                    "What are the three parts of a DNA nucleotide?",
                    "Write the complementary DNA strand of 5'-ATGCCA-3'.",
                    "Why is DNA replication called semiconservative?",
                    "Transcribe the DNA template 3'-TACGGC-5' into mRNA.",
                    "Name the start codon and the three stop codons."
                ],
                answers: [
                    "A phosphate group, the sugar deoxyribose, and a nitrogen base.",
                    "3'-TACGGT-5'.",
                    "Each new DNA molecule has one strand from the original molecule and one newly made strand.",
                    "5'-AUGCCG-3'.",
                    "Start: AUG. Stop: UAA, UAG, and UGA."
                ]
            },
            assignments: [
                { title: "DNA Model Project", rubric: [["At least ten correctly paired base pairs", 10], ["Sugar-phosphate backbone and bases clearly shown", 8], ["Labeled key and short explanation", 7]], instructions: "Build a model of a DNA double helix from recyclable or low-cost materials (paper, straws, beads, cardboard). It must show at least ten base pairs with correct pairing (A-T, G-C), the sugar-phosphate backbone, and a color key. Submit clear photos of the model from two angles and a short paragraph explaining what each part stands for." },
                { title: "Transcription and Translation Exercises", rubric: [["Correct mRNA for each template", 8], ["Correct amino acid chains using a codon table", 8], ["Work shown step by step", 4]], instructions: "For each of four DNA template strands given by your teacher (or the examples in the handout if none are given), write the mRNA, split it into codons, and use a standard codon table to write the amino acid chain. Mark the start and stop codons." }
            ]
        },
        {
            title: "Mutations and Genetic Engineering",
            description: "Gene and chromosome mutations, recombinant DNA, and GMOs",
            term: "2nd Term",
            handout: {
                objectives: [
                    "classify gene mutations and chromosomal mutations;",
                    "explain how a single base change causes sickle-cell anemia;",
                    "describe how recombinant DNA is made and weigh the benefits and risks of genetically modified organisms."
                ],
                content: [
                    ["h", "1. Gene (point) mutations"],
                    ["table", {
                        widths: [0.26, 0.74],
                        labels: true,
                        rows: [
                            ["Type", "Effect"],
                            ["Silent substitution", "One base changes but the codon still codes for the same amino acid."],
                            ["Missense substitution", "One base change gives a different amino acid."],
                            ["Nonsense substitution", "One base change turns a codon into a stop codon; the protein is cut short."],
                            ["Frameshift", "Inserting or deleting bases (not in threes) shifts every codon after it."]
                        ]
                    }],
                    ["p", "Sickle-cell anemia is caused by a missense mutation in the gene for beta-globin: one A is replaced by T, so the codon for glutamic acid becomes a codon for valine. The changed hemoglobin makes red blood cells bend into a sickle shape."],
                    ["h", "2. Chromosomal mutations"],
                    ["p", "Larger changes affect whole sections of chromosomes: deletion (a part is lost), duplication (a part is repeated), inversion (a part is reversed), and translocation (a part moves to another chromosome). Nondisjunction, when chromosomes fail to separate in meiosis, changes the chromosome number: Down syndrome is trisomy 21, three copies of chromosome 21."],
                    ["h", "3. Recombinant DNA"],
                    ["term", "Step 1", "A restriction enzyme cuts the wanted gene (for example the human insulin gene) out of DNA."],
                    ["term", "Step 2", "The same enzyme cuts open a plasmid, a small ring of bacterial DNA."],
                    ["term", "Step 3", "DNA ligase joins the gene into the plasmid, making recombinant DNA."],
                    ["term", "Step 4", "Bacteria take up the plasmid and, as they multiply, make the human protein. Most insulin for diabetes is now made this way."],
                    ["h", "4. GMOs: benefits and concerns"],
                    ["p", "Golden Rice is rice engineered to make beta-carotene, which the body turns into vitamin A; the Philippines approved it for planting in 2021, but in 2024 the Court of Appeals stopped its commercial planting, together with Bt eggplant, while questions about its safety are reviewed. Benefits of GMOs include better nutrition, pest resistance, and higher yields. Concerns include effects on biodiversity, cross-pollination with wild plants, and control of seeds by a few companies. Each GMO is assessed for safety before approval."]
                ],
                questions: [
                    "What kind of mutation changes a codon into a stop codon?",
                    "Why does a frameshift usually do more damage than a single substitution?",
                    "What change in the beta-globin protein causes sickle-cell anemia?",
                    "What is the job of a restriction enzyme in making recombinant DNA?",
                    "What nutrient does Golden Rice provide, and why is it important?"
                ],
                answers: [
                    "A nonsense mutation.",
                    "It changes every codon after the mutation, so many amino acids change, while a substitution changes at most one.",
                    "Glutamic acid is replaced by valine (a missense mutation).",
                    "It cuts DNA at a specific sequence, both to take out the gene and to open the plasmid.",
                    "Beta-carotene, which the body turns into vitamin A; vitamin A deficiency causes blindness and weakens immunity."
                ]
            },
            assignments: [
                { title: "Mutation Analysis Worksheet", rubric: [["Each mutation correctly classified", 10], ["Correct new mRNA and amino acid sequences", 10], ["Explanation of the effect on the protein", 5]], instructions: "Start with the mRNA 5'-AUG GCU AAA GGC UGG UAA-3'. Make five changed versions: a silent mutation, a missense mutation, a nonsense mutation, an insertion, and a deletion. For each, write the new mRNA, the new amino acid chain (use a codon table), and explain how the protein is affected." },
                { title: "Recombinant DNA Comic Strip", rubric: [["All four steps shown in the correct order", 10], ["Correct use of restriction enzyme, plasmid, ligase, and host cell", 6], ["Creativity and clarity", 4]], instructions: "Make a comic strip of at least six panels that tells how bacteria are made to produce human insulin. Show the restriction enzyme, the plasmid, DNA ligase, and the bacteria multiplying. Hand-drawn (photographed) or digital is fine." },
                { title: "GMO Position Paper", rubric: [["Clear position statement", 4], ["At least three accurate supporting points with sources", 12], ["Fair treatment of the opposing side", 5], ["Organization and grammar", 4]], instructions: "Write a one- to two-page position paper on the question: Should the Philippines expand the planting of genetically modified crops such as Golden Rice and Bt eggplant? State your position, support it with at least three facts from reliable sources (cite them), and answer at least one argument from the other side." }
            ]
        },
        {
            title: "Evidence and Mechanisms of Evolution",
            description: "Fossils, comparative anatomy, molecular evidence, and natural selection",
            term: "3rd Term",
            handout: {
                objectives: [
                    "describe the main lines of evidence for evolution;",
                    "distinguish homologous, analogous, and vestigial structures;",
                    "explain natural selection, genetic drift, gene flow, and mutation as causes of evolution."
                ],
                content: [
                    ["h", "1. What evolution means"],
                    ["p", "Biological evolution is the change in the inherited traits of a population over many generations. Individuals do not evolve; populations do. Charles Darwin explained how it happens in On the Origin of Species (1859)."],
                    ["h", "2. Evidence for evolution"],
                    ["table", {
                        widths: [0.26, 0.74],
                        labels: true,
                        rows: [
                            ["Evidence", "Example"],
                            ["Fossil record", "Rock layers show simpler life forms in older layers and transitional fossils such as Tiktaalik (fish with limb-like fins)."],
                            ["Homologous structures", "The human arm, whale flipper, and bat wing have the same bones, from a common ancestor, though they do different jobs."],
                            ["Analogous structures", "Bird and insect wings do the same job but are built differently; they show similar adaptations, not close ancestry."],
                            ["Vestigial structures", "Structures with little or no use now, such as the human tailbone (coccyx)."],
                            ["Embryology", "Early vertebrate embryos all have pharyngeal pouches and a tail."],
                            ["Molecular biology", "Closely related species have more similar DNA and proteins."]
                        ]
                    }],
                    ["h", "3. Natural selection"],
                    ["term", "Variation", "Individuals in a population differ, and many differences are inherited."],
                    ["term", "Overproduction", "More offspring are born than can survive."],
                    ["term", "Struggle for existence", "Individuals compete for food, space, and mates."],
                    ["term", "Differential survival and reproduction", "Individuals with helpful traits survive and reproduce more, so those traits become more common."],
                    ["p", "Example: when antibiotics are overused, the few bacteria with resistance survive and multiply, so the population becomes resistant. This is why the full course of antibiotics should be taken as prescribed."],
                    ["h", "4. Other causes of evolution"],
                    ["p", "Genetic drift is change by chance, strongest in small populations (bottleneck and founder effects). Gene flow is the movement of alleles between populations. Mutation is the source of new alleles."],
                    ["note", "Lamarck proposed that traits acquired during life (such as stronger muscles from exercise) are inherited. This was rejected: acquired traits do not change the DNA passed to offspring."]
                ],
                questions: [
                    "Why is it said that populations, not individuals, evolve?",
                    "Are a bat's wing and a butterfly's wing homologous or analogous? Explain.",
                    "List the four main points of natural selection.",
                    "How does overuse of antibiotics lead to resistant bacteria?",
                    "Why was Lamarck's idea of inheritance of acquired traits rejected?"
                ],
                answers: [
                    "An individual's genes do not change during its life; evolution is a change in how common alleles are in a population over generations.",
                    "Analogous: they do the same job but have different structures and origins.",
                    "Variation, overproduction, struggle for existence, and differential survival and reproduction.",
                    "The antibiotic kills the susceptible bacteria; the few resistant ones survive and multiply, so resistance becomes common.",
                    "Traits gained during life do not change the DNA in the egg or sperm, so they are not passed on."
                ]
            },
            assignments: [
                { title: "Evidence of Evolution Infographic", rubric: [["At least four kinds of evidence, each explained correctly", 12], ["An accurate example and picture for each", 8], ["Design, sources, and readability", 5]], instructions: "Make a one-page infographic on the evidence for evolution. Include at least four kinds (for example fossils, homologous structures, embryology, DNA comparisons), each with a short explanation and an example with a picture or drawing. List your sources at the bottom." },
                { title: "Natural Selection Simulation Report", rubric: [["Simulation done with recorded data for at least three generations", 8], ["Graph of the results", 6], ["Conclusion that explains natural selection using the data", 6]], instructions: "Do the bead or paper-dot simulation: scatter equal numbers of two colors of paper dots on a background that matches one color, pick up as many as you can in 15 seconds (you are the predator), then let the survivors 'reproduce' by doubling them. Repeat for at least three generations. Record the counts in a table, graph them, and explain the result in terms of natural selection." }
            ]
        },
        {
            title: "Systematics and Classification",
            description: "Taxonomy, binomial nomenclature, the three domains, and cladograms",
            term: "3rd Term",
            handout: {
                objectives: [
                    "write scientific names correctly using binomial nomenclature;",
                    "arrange the taxonomic ranks from domain to species;",
                    "read a cladogram and build a simple dichotomous key."
                ],
                content: [
                    ["h", "1. Why classify?"],
                    ["p", "Systematics is the study of the diversity of life and how organisms are related. Taxonomy is the part that names and groups organisms. Common names vary by place (the same fish may have several local names), so scientists use one scientific name worldwide."],
                    ["h", "2. Binomial nomenclature"],
                    ["p", "Carl Linnaeus introduced two-part scientific names. The first part is the genus (capitalized) and the second is the species epithet (lowercase); the whole name is italicized or underlined."],
                    ["table", {
                        widths: [0.4, 0.6],
                        labels: true,
                        rows: [
                            ["Common name", "Scientific name"],
                            ["Human", "Homo sapiens"],
                            ["Philippine eagle", "Pithecophaga jefferyi"],
                            ["Rice", "Oryza sativa"],
                            ["Mango", "Mangifera indica"]
                        ]
                    }],
                    ["h", "3. Taxonomic ranks"],
                    ["p", "From broadest to most specific: Domain, Kingdom, Phylum, Class, Order, Family, Genus, Species. A memory aid: Dear King Philip Came Over For Good Soup."],
                    ["h", "4. The three domains"],
                    ["term", "Bacteria", "Prokaryotes with cell walls containing peptidoglycan, e.g. E. coli."],
                    ["term", "Archaea", "Prokaryotes that differ chemically from bacteria; many live in extreme places such as hot springs."],
                    ["term", "Eukarya", "Organisms with a nucleus: protists, fungi, plants, and animals."],
                    ["h", "5. Cladograms and dichotomous keys"],
                    ["p", "A cladogram is a branching diagram that groups organisms by shared derived characters (new traits shared by a group and its ancestor). Each branch point stands for a common ancestor. A dichotomous key identifies an organism through a series of paired choices, for example: 1a. Has feathers - go to 2; 1b. No feathers - go to 3."],
                    ["note", "Write scientific names correctly: Homo sapiens, not homo Sapiens. In handwriting, underline the name instead of italicizing it."]
                ],
                questions: [
                    "Write the scientific name of the Philippine eagle correctly, and say which part is the genus.",
                    "List the eight taxonomic ranks from broadest to most specific.",
                    "Name the three domains of life.",
                    "What does each branch point on a cladogram stand for?",
                    "Why do scientists use scientific names instead of common names?"
                ],
                answers: [
                    "Pithecophaga jefferyi (italicized); Pithecophaga is the genus.",
                    "Domain, Kingdom, Phylum, Class, Order, Family, Genus, Species.",
                    "Bacteria, Archaea, and Eukarya.",
                    "A common ancestor shared by the organisms on the branches above it.",
                    "Common names differ from place to place; a scientific name is the same everywhere and shows the genus."
                ]
            },
            assignments: [
                { title: "Dichotomous Key of Local Organisms", rubric: [["Key works for all eight organisms", 12], ["Paired choices are clear and observable", 8], ["Photos or drawings with common and scientific names", 5]], instructions: "Choose eight plants or animals found around your home or school. Make a dichotomous key that identifies each one through paired choices based on traits you can see. Include a photo or drawing of each with its common and scientific name (written correctly)." },
                { title: "Cladogram Construction", rubric: [["Correct table of shared derived characters", 8], ["Cladogram consistent with the table", 8], ["Explanation of each branch point", 4]], instructions: "Using these organisms and characters, build a cladogram: lancelet (no backbone), tuna (backbone), frog (backbone, four limbs), lizard (backbone, four limbs, amniotic egg), and dog (backbone, four limbs, amniotic egg, hair). First make a table marking which organism has which character, then draw the cladogram and explain what each branch point means." },
                { title: "Philippine Endemic Species Profile", rubric: [["Correct classification from kingdom to species", 8], ["Accurate habitat, traits, and conservation status with sources", 8], ["Presentation and citations", 4]], instructions: "Make a one-page profile of a species found only in the Philippines (for example the Philippine eagle, tamaraw, or Philippine tarsier). Give its classification from kingdom to species, its habitat and key traits, its conservation status from a reliable source (such as the IUCN Red List), and two ways people can help protect it. Cite your sources." }
            ]
        }
    ]
};
