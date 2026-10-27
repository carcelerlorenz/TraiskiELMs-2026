// General Biology 1 (GENBIO1): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "GENBIO1",
    modules: [
        {
            title: "Course Foundations",
            description: "Introduction to the cell",
            term: "1st Quarter",
            assignment: "Microscopy Activity",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Microscopy Activity\". Do it in the laboratory and submit your data sheet and answers in the Assignments tab."],
                ["h", "Task: Learn the microscope with the letter \"e\""],
                ["term", "Materials", "compound microscope, glass slide, cover slip, dropper, water, a small lowercase letter \"e\" cut from a newspaper, lens paper."],
                ["term", "Step 1", "Draw the microscope and label its parts: eyepiece, arm, nosepiece, objectives, stage, stage clips, diaphragm, light source, coarse adjustment knob, fine adjustment knob, and base. Write one function for each."],
                ["term", "Step 2", "Make a wet mount: place the letter \"e\" right side up on the slide, add a drop of water, and lower the cover slip at an angle."],
                ["term", "Step 3", "Focus with the lowest objective using the coarse adjustment knob. Draw what you see and how the letter is oriented."],
                ["term", "Step 4", "Switch to the 10x and then the 40x objective. Use only the fine adjustment knob at high power. Draw what you see at each power."],
                ["term", "Step 5", "While looking through the eyepiece, move the slide slightly to the right, then away from you. Record which way the image moves."],
                ["table", {
                    widths: [0.22, 0.22, 0.26, 0.3],
                    labels: true,
                    rows: [
                        ["Objective", "Eyepiece", "Total magnification", "Observation"],
                        ["4x", "10x", "", ""],
                        ["10x", "10x", "", ""],
                        ["40x", "10x", "", ""]
                    ]
                }],
                ["h", "Answer these questions"],
                ["bullet", "How does the image of the \"e\" compare with the letter on the slide?"],
                ["bullet", "What happens to the size of the field of view and to the brightness as magnification increases?"],
                ["bullet", "Why would you need high magnification to see bacteria, but not to see many plant cells?"],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Correctly labeled parts and functions", "6"],
                        ["Correct total magnifications (40x, 100x, 400x)", "3"],
                        ["Drawings with magnification written", "5"],
                        ["Answers to the questions", "6"]
                    ]
                }],
                ["note", "Carry the microscope with two hands, clean the lenses only with lens paper, and return it to the lowest objective before putting it away."]
            ],
            quiz: [
                {
                    question: "Which statement is NOT part of the cell theory?",
                    choices: [
                        "All living things are made of one or more cells.",
                        "The cell is the basic unit of structure and function.",
                        "All cells come from pre-existing cells.",
                        "Cells can arise from nonliving matter."
                    ],
                    answer: 3,
                    explanation: "The cell theory states that cells come only from pre-existing cells. The idea that life arises from nonliving matter (spontaneous generation) was rejected."
                },
                {
                    question: "What is the total magnification when using a 10x eyepiece and a 40x objective?",
                    choices: ["50x", "400x", "40x", "4,000x"],
                    answer: 1,
                    explanation: "Total magnification = eyepiece x objective = 10 x 40 = 400x. The magnifications are multiplied, not added."
                },
                {
                    question: "Which scientist stated that all cells come from pre-existing cells?",
                    choices: ["Robert Hooke", "Matthias Schleiden", "Rudolf Virchow", "Theodor Schwann"],
                    answer: 2,
                    explanation: "Rudolf Virchow stated this in 1855. Hooke named cells, Schleiden studied plants, and Schwann studied animals."
                },
                {
                    question: "A cell has its DNA in a nucleoid region, has ribosomes, and has no membrane-bound organelles. It is most likely:",
                    choices: ["a bacterium", "a plant cell", "an animal cell", "a fungal cell"],
                    answer: 0,
                    explanation: "A cell without a nucleus or membrane-bound organelles is prokaryotic, like bacteria. Plant, animal, and fungal cells are eukaryotic."
                },
                {
                    question: "You are viewing a specimen with the 40x objective and the image is slightly blurry. What should you do?",
                    choices: [
                        "Turn the coarse adjustment knob quickly.",
                        "Switch to the 100x objective.",
                        "Lower the stage all the way down.",
                        "Turn only the fine adjustment knob."
                    ],
                    answer: 3,
                    explanation: "At high power the objective is very close to the slide. The coarse knob can crack the slide or damage the lens, so only the fine knob is used."
                }
            ]
        },
        {
            title: "Cell Structure and Function",
            description: "Organelles and their roles",
            term: "1st Quarter",
            assignment: "Cell Structure Lab Report",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Cell Structure Lab Report\". Do the observations in the laboratory and submit your lab report in the Assignments tab."],
                ["h", "Task: Compare a plant cell and an animal cell"],
                ["term", "Materials", "microscope, two slides, cover slips, dropper, onion, iodine solution (or methylene blue), a clean cotton swab, water."],
                ["term", "Part A: Plant cells", "Prepare a wet mount of onion epidermis with a drop of iodine. Observe under low power, then high power."],
                ["term", "Part B: Animal cells", "Gently rub the inside of your cheek with a clean cotton swab. Smear it on a slide, add a drop of stain, and cover it. Observe under low power, then high power."],
                ["term", "Part C: Drawings", "Draw two or three cells of each type at high power. Label the cell wall or cell membrane, nucleus, cytoplasm, and vacuole if visible, and write the magnification."],
                ["h", "Lab report format"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Section", "What to include"],
                        ["Title and objectives", "What you wanted to find out."],
                        ["Materials and procedure", "Brief, in your own words."],
                        ["Results", "Labeled drawings with magnification; a table of structures seen in each cell."],
                        ["Discussion", "Compare the two cells and connect each structure to its function."],
                        ["Conclusion", "Answer your objectives in 2 to 4 sentences."]
                    ]
                }],
                ["h", "Guide questions for the discussion"],
                ["bullet", "Which structures did you see in the onion cells but not in the cheek cells? What is their function?"],
                ["bullet", "Why are the onion cells regular and box-shaped while the cheek cells are irregular?"],
                ["bullet", "Onion is a plant, so why did you see no chloroplasts?"],
                ["bullet", "Which organelles from the handout could you NOT see, and why?"],
                ["h", "How your report is checked (25 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Accurate, labeled drawings with magnification", "8"],
                        ["Complete results table", "4"],
                        ["Discussion answers the guide questions correctly", "9"],
                        ["Conclusion and report organization", "4"]
                    ]
                }],
                ["note", "Use only your own swab and throw it in the container your teacher provides. Draw what you actually see, not what a textbook picture shows."]
            ],
            quiz: [
                {
                    question: "Which organelle modifies, sorts, and packages proteins for delivery?",
                    choices: ["Lysosome", "Golgi apparatus", "Smooth ER", "Nucleus"],
                    answer: 1,
                    explanation: "The Golgi apparatus works like a mail room: it receives proteins from the rough ER, modifies them, and ships them in vesicles."
                },
                {
                    question: "Which structures are found in plant cells but NOT in animal cells?",
                    choices: [
                        "Nucleus, mitochondria, and ribosomes",
                        "Centrioles, lysosomes, and cell membrane",
                        "Cell wall, chloroplasts, and a large central vacuole",
                        "Cell membrane, cytoplasm, and Golgi apparatus"
                    ],
                    answer: 2,
                    explanation: "Only plant cells have a cellulose cell wall, chloroplasts, and a large central vacuole. Most of the other structures listed are found in both."
                },
                {
                    question: "Liver cells break down drugs and harmful substances. Which organelle would you expect to be especially abundant in them?",
                    choices: ["Smooth ER", "Chloroplast", "Cell wall", "Central vacuole"],
                    answer: 0,
                    explanation: "Smooth ER makes lipids and detoxifies harmful substances. Animal liver cells have no chloroplasts, cell wall, or large central vacuole."
                },
                {
                    question: "Heart muscle cells work nonstop. Which organelle do they have in large numbers?",
                    choices: ["Lysosomes", "Ribosomes", "Vacuoles", "Mitochondria"],
                    answer: 3,
                    explanation: "Mitochondria produce ATP through cellular respiration, and cells that use a lot of energy, like muscle cells, contain many of them."
                },
                {
                    question: "Which path does a protein for export follow after it is made?",
                    choices: [
                        "Golgi apparatus -> ribosome -> nucleus -> cell membrane",
                        "Ribosome on rough ER -> vesicle -> Golgi apparatus -> vesicle -> cell membrane",
                        "Nucleus -> lysosome -> mitochondrion -> cell membrane",
                        "Smooth ER -> nucleus -> Golgi apparatus -> ribosome"
                    ],
                    answer: 1,
                    explanation: "Ribosomes on the rough ER build the protein, vesicles carry it to the Golgi for packaging, and other vesicles bring it to the cell membrane for release."
                }
            ]
        },
        {
            title: "Application and Review",
            description: "Laboratory tasks and assessment preparation",
            term: "2nd Quarter",
            assignment: "Application and Review Activity",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Application and Review Activity\". It helps you prepare for the quarterly assessment. You can do it at home or in class with only paper, a pen, and a calculator. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Safe or unsafe?"],
                ["p", "For each situation, write SAFE or UNSAFE and give the reason."],
                ["bullet", "1. A student carries the microscope by the arm with one hand."],
                ["bullet", "2. A student eats a snack while waiting for the slide to dry."],
                ["bullet", "3. A student tells the teacher right away about a broken slide."],
                ["bullet", "4. A student uses the coarse adjustment knob at 40x."],
                ["h", "Part B: Actual size problems"],
                ["p", "Use: actual size = drawing size / magnification, and 1 mm = 1,000 micrometers."],
                ["bullet", "5. A cell drawn 50 mm long at 400x."],
                ["bullet", "6. A cell drawn 36 mm long at 100x."],
                ["bullet", "7. A cell drawn 20 mm long at 1000x."],
                ["h", "Part C: Concept map"],
                ["p", "Make a one-page concept map linking: cell theory, microscope, prokaryotic cell, eukaryotic cell, plant cell, animal cell, and at least six organelles with their functions."],
                ["note", "Always divide the drawing size by the magnification. If your answer is larger than the drawing, you multiplied by mistake."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done and recorded", "6"],
                        ["Accurate observations, answers, or examples", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["table", {
                    widths: [0.12, 0.88],
                    labels: true,
                    rows: [
                        ["No.", "Answer"],
                        ["1", "UNSAFE: use two hands, one on the arm and one under the base."],
                        ["2", "UNSAFE: never eat or drink in the laboratory."],
                        ["3", "SAFE: report broken glass right away so it can be cleaned up properly."],
                        ["4", "UNSAFE: at high power use only the fine knob to avoid breaking the slide."],
                        ["5", "50 / 400 = 0.125 mm = 125 micrometers"],
                        ["6", "36 / 100 = 0.36 mm = 360 micrometers"],
                        ["7", "20 / 1000 = 0.02 mm = 20 micrometers"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Why should the cover slip be lowered onto a wet mount at an angle?",
                    choices: [
                        "To spread the stain evenly",
                        "To make the specimen thinner",
                        "To keep air bubbles from being trapped under it",
                        "To help the specimen dry faster"
                    ],
                    answer: 2,
                    explanation: "Lowering the cover slip from one edge pushes air out ahead of the water. Air bubbles look like dark-edged circles and can hide the cells."
                },
                {
                    question: "Why is iodine added to an onion epidermis wet mount?",
                    choices: [
                        "It stains the cells so the nucleus and cell wall are easier to see.",
                        "It kills bacteria on the slide.",
                        "It makes the cells grow larger.",
                        "It keeps the specimen from drying out."
                    ],
                    answer: 0,
                    explanation: "Onion epidermis cells are nearly transparent. The stain adds contrast so structures such as the nucleus become visible."
                },
                {
                    question: "A cell drawn 48 mm long was observed at 400x. What is its actual size?",
                    choices: ["12 micrometers", "120 micrometers", "1,200 micrometers", "19,200 micrometers"],
                    answer: 1,
                    explanation: "Actual size = 48 mm / 400 = 0.12 mm, and 0.12 mm x 1,000 = 120 micrometers. Multiplying instead of dividing gives the wrong answer of 19,200."
                },
                {
                    question: "What is the correct way to carry a microscope?",
                    choices: [
                        "By the stage, with one hand",
                        "By the eyepiece, so the lenses stay clean",
                        "By the nosepiece, with the objectives facing up",
                        "With one hand on the arm and the other hand under the base"
                    ],
                    answer: 3,
                    explanation: "Holding the arm and supporting the base keeps the microscope steady and prevents parts such as the eyepiece from falling out."
                },
                {
                    question: "A student sees onion bulb cells with cell walls but no chloroplasts and concludes they are not plant cells. What is the best response?",
                    choices: [
                        "Correct: every plant cell must have chloroplasts.",
                        "Correct: cells without chloroplasts are animal cells.",
                        "Incorrect: onion bulb cells are plant cells that grow underground, where there is no light for photosynthesis.",
                        "Incorrect: the chloroplasts were removed by the iodine stain."
                    ],
                    answer: 2,
                    explanation: "The cell wall shows these are plant cells. Not every plant cell has chloroplasts; cells in roots and bulbs that get no light usually lack them."
                }
            ]
        },
        {
            title: "Cell Transport",
            description: "Diffusion, osmosis, and active transport",
            term: "2nd Quarter",
            assignment: "Cell Transport Investigation",
            handout: {
                objectives: [
                    "describe the structure of the cell membrane using the fluid mosaic model;",
                    "distinguish passive transport from active transport;",
                    "predict the effects of hypotonic, isotonic, and hypertonic solutions on animal and plant cells;",
                    "explain how cells move large materials by endocytosis and exocytosis."
                ],
                content: [
                    ["h", "1. The cell membrane"],
                    ["p", "The cell membrane is described by the fluid mosaic model (Singer and Nicolson, 1972). It is a phospholipid bilayer: the water-loving (hydrophilic) heads face the watery outside and inside of the cell, and the water-fearing (hydrophobic) tails face each other in the middle. Proteins, cholesterol (in animal cells), and carbohydrate chains are scattered in it, and its parts can move sideways like a fluid."],
                    ["p", "The membrane is selectively permeable: small nonpolar molecules such as O2 and CO2 pass through easily, while ions and larger polar molecules such as glucose need the help of membrane proteins."],
                    ["h", "2. Passive transport (no energy needed)"],
                    ["p", "In passive transport, substances move from an area of higher concentration to an area of lower concentration, down their concentration gradient. The cell spends no ATP."],
                    ["term", "Simple diffusion", "molecules pass directly through the bilayer. Example: O2 moves from the air sacs of the lungs into the blood, and CO2 moves out."],
                    ["term", "Facilitated diffusion", "molecules pass through channel proteins or carrier proteins. Example: glucose entering red blood cells; ions moving through channels."],
                    ["term", "Osmosis", "the diffusion of water across a selectively permeable membrane, from the side with lower solute concentration (more water) to the side with higher solute concentration. Much of this water passes through channel proteins called aquaporins."],
                    ["h", "3. Tonicity: how solutions affect cells"],
                    ["table", {
                        widths: [0.22, 0.2, 0.29, 0.29],
                        labels: true,
                        rows: [
                            ["Outside solution", "Water moves", "Animal cell", "Plant cell"],
                            ["Hypotonic (less solute)", "Into the cell", "Swells, may burst (lysis)", "Turgid (firm); the wall prevents bursting"],
                            ["Isotonic (equal solute)", "No net movement", "Normal shape", "Flaccid (limp)"],
                            ["Hypertonic (more solute)", "Out of the cell", "Shrinks (crenation)", "Plasmolysis: membrane pulls away from the wall"]
                        ]
                    }],
                    ["p", "Everyday examples: wilted kangkong becomes crisp again when soaked in water (hypotonic). Salting fish to make tuyo or daing draws water out of the fish and out of microorganisms (hypertonic), which helps preserve it."],
                    ["h", "4. Active transport (uses energy)"],
                    ["p", "In active transport, carrier proteins called pumps move substances against their concentration gradient, from low to high concentration, using energy from ATP. The sodium-potassium pump moves 3 sodium ions (Na+) out of the cell and 2 potassium ions (K+) in for each ATP used. It keeps nerve and muscle cells working."],
                    ["h", "5. Bulk transport"],
                    ["term", "Endocytosis", "the membrane folds inward and forms a vesicle to bring large materials in. Phagocytosis (\"cell eating\") takes in large particles, as when white blood cells engulf bacteria; pinocytosis (\"cell drinking\") takes in droplets of fluid; receptor-mediated endocytosis takes in specific molecules that bind to receptors."],
                    ["term", "Exocytosis", "vesicles fuse with the cell membrane and release their contents outside, as when cells release hormones such as insulin or nerve cells release neurotransmitters."],
                    ["note", "Water moves toward the side with more dissolved solute. Passive transport goes down the gradient without ATP; active transport goes against it and needs ATP."]
                ],
                questions: [
                    "Why can oxygen cross the cell membrane by simple diffusion, but glucose cannot?",
                    "What happens to a red blood cell placed in distilled water? Why?",
                    "Why does wilted kangkong become crisp after being soaked in tap water?",
                    "How is active transport different from facilitated diffusion?"
                ],
                answers: [
                    "Oxygen is small and nonpolar, so it passes through the lipid bilayer; glucose is larger and polar, so it needs a carrier protein.",
                    "It swells and may burst, because distilled water is hypotonic: water moves into the cell by osmosis.",
                    "Tap water is hypotonic to the plant cells, so water enters them by osmosis and they become turgid again.",
                    "Both use membrane proteins, but facilitated diffusion moves substances down the concentration gradient without ATP, while active transport moves them against the gradient using ATP."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Cell Transport Investigation\". Do the experiment with the safe household materials below and submit your report in the Assignments tab."],
                ["h", "Research question: How does salt concentration affect the mass of potato strips?"],
                ["term", "Materials", "1 large raw potato, kitchen knife (with adult help), ruler, kitchen scale (or ruler only, see Step 3), table salt, water, measuring cup and spoons, 4 cups or glasses, paper towels, labels."],
                ["term", "Step 1", "Label cups A to D. Put 1 cup (250 mL) of tap water in each. Dissolve 0 salt in A, 1/2 teaspoon in B, 1 teaspoon in C, and 1 tablespoon in D."],
                ["term", "Step 2", "Cut 4 strips of peeled potato of the same size, about 1 cm x 1 cm x 5 cm."],
                ["term", "Step 3", "Blot each strip dry and record its starting mass. If you have no scale, record its length to the nearest millimeter instead."],
                ["term", "Step 4", "Place one strip in each cup for 1 hour. Write your hypothesis before you start."],
                ["term", "Step 5", "Remove the strips, blot them dry, and record their final mass (or length) and whether each strip is firm or bendy."],
                ["term", "Step 6", "Calculate the percent change for each strip: (final - initial) / initial x 100. Example: 5.0 g -> 5.4 g gives (5.4 - 5.0) / 5.0 x 100 = +8%."],
                ["table", {
                    widths: [0.16, 0.2, 0.18, 0.18, 0.28],
                    labels: true,
                    rows: [
                        ["Cup", "Salt added", "Initial", "Final", "% change / firmness"],
                        ["A", "None", "", "", ""],
                        ["B", "1/2 tsp", "", "", ""],
                        ["C", "1 tsp", "", "", ""],
                        ["D", "1 tbsp", "", "", ""]
                    ]
                }],
                ["p", "Your report must include your hypothesis, the completed data table, a bar graph of percent change for each cup, and a conclusion that uses the terms osmosis, hypotonic, and hypertonic. State which cup was closest to isotonic, describe one possible source of error, and give one real-life application."],
                ["h", "How your report is checked (25 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Hypothesis and complete data table", "6"],
                        ["Correct percent change calculations and graph", "6"],
                        ["Conclusion correctly explains results using osmosis and tonicity", "9"],
                        ["Source of error and real-life application", "4"]
                    ]
                }],
                ["note", "Ask an adult to cut the potato. Do not eat the potato strips after the experiment. Expect the strip in plain water to gain mass and become firm, and the strip in the strongest salt solution to lose mass and become bendy."]
            ],
            quiz: [
                {
                    question: "A red blood cell is placed in distilled water. What happens?",
                    choices: [
                        "It shrinks because water leaves the cell.",
                        "Nothing, because the solution is isotonic.",
                        "It swells and may burst because water enters the cell.",
                        "It forms a cell wall to protect itself."
                    ],
                    answer: 2,
                    explanation: "Distilled water is hypotonic to the cell, so water moves in by osmosis. Animal cells have no cell wall, so the cell can burst (lysis)."
                },
                {
                    question: "The sodium-potassium pump is an example of active transport because it:",
                    choices: [
                        "moves ions against their concentration gradient using ATP",
                        "moves water through aquaporins",
                        "lets ions move freely down their concentration gradient",
                        "engulfs large particles in vesicles"
                    ],
                    answer: 0,
                    explanation: "The pump moves 3 Na+ out and 2 K+ in against their gradients, which requires energy from ATP."
                },
                {
                    question: "Which statement correctly describes osmosis?",
                    choices: [
                        "Solute moves from low to high concentration using ATP.",
                        "Water moves from the side with more solute to the side with less solute.",
                        "Large particles enter the cell in vesicles.",
                        "Water moves across a selectively permeable membrane toward the side with higher solute concentration."
                    ],
                    answer: 3,
                    explanation: "In osmosis, water moves from where there is less solute (more free water) to where there is more solute."
                },
                {
                    question: "Why does salting fish (as in making tuyo or daing) help preserve it?",
                    choices: [
                        "Salt adds water to the fish so microorganisms cannot grow.",
                        "The salt creates a hypertonic environment that draws water out of microorganisms.",
                        "Salt is a hypotonic solution that makes microorganisms burst.",
                        "Salt enters microorganisms by active transport and gives them energy."
                    ],
                    answer: 1,
                    explanation: "Salt makes the surroundings hypertonic, so water leaves the cells of microorganisms by osmosis and they cannot grow well."
                },
                {
                    question: "A white blood cell surrounds and engulfs a bacterium. Which process is this?",
                    choices: ["Exocytosis", "Pinocytosis", "Phagocytosis", "Facilitated diffusion"],
                    answer: 2,
                    explanation: "Phagocytosis (\"cell eating\") is a type of endocytosis in which the cell engulfs a large particle. Pinocytosis takes in fluid; exocytosis releases materials."
                }
            ]
        },
        {
            title: "The Cell Cycle",
            description: "Mitosis, meiosis, and their importance",
            term: "3rd Quarter",
            assignment: "The Cell Cycle Activity",
            handout: {
                objectives: [
                    "describe the stages of the cell cycle;",
                    "describe the events in each phase of mitosis;",
                    "compare mitosis and meiosis in terms of process and products;",
                    "explain the importance of cell division and the effects of errors in it."
                ],
                content: [
                    ["h", "1. The cell cycle"],
                    ["p", "The cell cycle is the life of a cell from its formation to its own division. It has two main parts: interphase, where the cell spends most of its time, and the mitotic (M) phase."],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Stage", "What happens"],
                            ["G1 phase", "The cell grows, makes proteins and organelles, and does its normal work."],
                            ["S phase", "DNA is replicated; each chromosome becomes two sister chromatids joined at the centromere."],
                            ["G2 phase", "The cell keeps growing and prepares for division."],
                            ["M phase", "Mitosis (the nucleus divides) followed by cytokinesis (the cytoplasm divides)."]
                        ]
                    }],
                    ["p", "Checkpoints in G1, G2, and M check that the cell is ready and its DNA is undamaged before it continues. Some cells, such as most nerve cells, leave the cycle and stop dividing (G0). When checkpoint control fails, cells can divide uncontrollably and form tumors, which is how cancer develops."],
                    ["h", "2. Mitosis"],
                    ["term", "Prophase", "chromatin condenses into visible chromosomes, the nuclear envelope breaks down, and spindle fibers form."],
                    ["term", "Metaphase", "chromosomes line up in the middle of the cell (the metaphase plate)."],
                    ["term", "Anaphase", "sister chromatids separate and are pulled to opposite poles."],
                    ["term", "Telophase", "a nuclear envelope forms around each set of chromosomes, and the chromosomes uncoil."],
                    ["term", "Cytokinesis", "in animal cells a cleavage furrow pinches the cell in two; in plant cells a cell plate forms and becomes the new cell wall."],
                    ["p", "Result: two daughter cells with the same number of chromosomes as the parent, genetically identical to it. Mitosis is used for growth, repair of tissues, and asexual reproduction."],
                    ["h", "3. Meiosis"],
                    ["p", "Meiosis has two divisions and produces four haploid (n) cells from one diploid (2n) cell. In humans it makes sperm and egg cells with 23 chromosomes each from cells with 46."],
                    ["bullet", "Meiosis I: homologous chromosomes pair up and exchange segments (crossing over) in prophase I, then the homologous pairs separate. Two haploid cells result."],
                    ["bullet", "Meiosis II: sister chromatids separate, as in mitosis. Four haploid cells result."],
                    ["p", "Meiosis creates variation through crossing over, independent assortment of chromosomes in metaphase I, and random fertilization."],
                    ["table", {
                        widths: [0.3, 0.35, 0.35],
                        labels: true,
                        rows: [
                            ["Feature", "Mitosis", "Meiosis"],
                            ["Number of divisions", "One", "Two"],
                            ["Daughter cells", "Two", "Four"],
                            ["Chromosome number", "Same as parent (2n)", "Half of parent (n)"],
                            ["Genetic makeup", "Identical to parent", "Different from parent and each other"],
                            ["Crossing over", "No", "Yes, in prophase I"],
                            ["Purpose", "Growth and repair", "Making gametes"]
                        ]
                    }],
                    ["h", "4. When division goes wrong"],
                    ["p", "In nondisjunction, chromosomes fail to separate properly during meiosis, producing gametes with an extra or missing chromosome. If such a gamete is fertilized, the child may have a condition such as Down syndrome (trisomy 21), with three copies of chromosome 21 and 47 chromosomes in total."],
                    ["note", "Mitosis makes copies; meiosis makes variety. Both happen only after the DNA has been copied in the S phase."]
                ],
                questions: [
                    "In which stage of interphase is DNA copied?",
                    "A cell with 2n = 8 divides. How many chromosomes will each daughter cell have after mitosis? After meiosis?",
                    "How does cytokinesis differ in plant and animal cells?",
                    "Give two ways that meiosis produces genetic variation."
                ],
                answers: [
                    "The S (synthesis) phase.",
                    "Mitosis: 8 chromosomes in each of the two cells. Meiosis: 4 chromosomes in each of the four cells.",
                    "Animal cells pinch in two with a cleavage furrow; plant cells build a cell plate that becomes a new cell wall.",
                    "Any two: crossing over in prophase I, independent assortment of chromosomes in metaphase I, random fertilization."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"The Cell Cycle Activity\". You can do it at home or in class. You need yarn, pipe cleaners, or paper strips in two colors, tape or paper clips, a large sheet of paper, and a pen. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: Model mitosis and meiosis"],
                ["term", "Step 1", "Draw a large circle on the paper (the cell). Make a cell with 2n = 4: one long and one short chromosome in color 1 (from the mother), and one long and one short in color 2 (from the father)."],
                ["term", "Step 2", "S phase: make a copy of each chromosome and join each pair of copies with a clip or tape. These are sister chromatids."],
                ["term", "Step 3", "Mitosis: move the chromosomes through prophase, metaphase, anaphase, and telophase. Draw or photograph each stage, then draw the two daughter cells."],
                ["term", "Step 4", "Reset to the end of Step 2. Meiosis I: pair each long chromosome with the other long one and each short with the other short. Swap a small piece of one chromatid between the paired chromosomes (crossing over). Line the pairs up in the middle and separate them into two cells."],
                ["term", "Step 5", "Meiosis II: in each of the two cells, line up the chromosomes and separate the sister chromatids. Draw the four final cells."],
                ["table", {
                    widths: [0.4, 0.3, 0.3],
                    labels: true,
                    rows: [
                        ["After...", "Number of cells", "Chromosomes per cell"],
                        ["Mitosis", "", ""],
                        ["Meiosis I", "", ""],
                        ["Meiosis II", "", ""]
                    ]
                }],
                ["note", "Keep track of the colors. If a cell after meiosis has two long chromosomes and no short one, the homologous pairs were not separated correctly."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done and recorded", "6"],
                        ["Accurate observations, answers, or examples", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["bullet", "After mitosis: 2 cells with 4 chromosomes each, identical to the parent."],
                ["bullet", "After meiosis I: 2 cells with 2 chromosomes each (one long, one short), each still made of two chromatids."],
                ["bullet", "After meiosis II: 4 cells with 2 chromosomes each. Because of crossing over, the cells are not identical; some chromosomes have pieces of both colors."]
            ],
            quiz: [
                {
                    question: "In which stage of the cell cycle is DNA replicated?",
                    choices: ["G1 phase", "S phase", "G2 phase", "M phase"],
                    answer: 1,
                    explanation: "DNA is copied in the S (synthesis) phase of interphase, so each chromosome has two sister chromatids before mitosis begins."
                },
                {
                    question: "During which phase of mitosis do the chromosomes line up in the middle of the cell?",
                    choices: ["Prophase", "Anaphase", "Telophase", "Metaphase"],
                    answer: 3,
                    explanation: "In metaphase the chromosomes line up at the metaphase plate. In anaphase the sister chromatids separate and move apart."
                },
                {
                    question: "A human skin cell with 46 chromosomes divides by mitosis. How many chromosomes does each daughter cell have?",
                    choices: ["23", "92", "46", "12"],
                    answer: 2,
                    explanation: "Mitosis produces daughter cells with the same chromosome number as the parent. Only meiosis halves the number, to 23 in human gametes."
                },
                {
                    question: "When does crossing over take place?",
                    choices: ["Prophase I of meiosis", "Anaphase of mitosis", "S phase of interphase", "Telophase II of meiosis"],
                    answer: 0,
                    explanation: "Crossing over happens in prophase I, when homologous chromosomes pair up and exchange segments. It does not occur in mitosis."
                },
                {
                    question: "How is cancer related to the cell cycle?",
                    choices: [
                        "Cancer cells stop dividing and stay in G0.",
                        "Cancer develops when cell cycle controls fail and cells divide uncontrollably.",
                        "Cancer is caused by cells undergoing meiosis instead of mitosis.",
                        "Cancer cells cannot copy their DNA."
                    ],
                    answer: 1,
                    explanation: "Checkpoints normally stop damaged cells from dividing. When these controls fail, cells keep dividing and can form tumors."
                }
            ]
        },
        {
            title: "Biomolecules",
            description: "Carbohydrates, lipids, proteins, and nucleic acids",
            term: "3rd Quarter",
            assignment: "Biomolecules Activity",
            handout: {
                objectives: [
                    "describe the building blocks, examples, and functions of carbohydrates, lipids, proteins, and nucleic acids;",
                    "explain how polymers are built and broken down by dehydration synthesis and hydrolysis;",
                    "identify the biomolecules in food using simple food tests."
                ],
                content: [
                    ["h", "1. Biomolecules and polymers"],
                    ["p", "Biomolecules are carbon-based (organic) molecules made by living things. They are made mostly of carbon, hydrogen, and oxygen, with nitrogen, phosphorus, and sulfur in some. Many are polymers: long chains of smaller units called monomers."],
                    ["term", "Dehydration synthesis", "joins monomers by removing a molecule of water for each bond formed."],
                    ["term", "Hydrolysis", "breaks a polymer into monomers by adding water, as in digestion."],
                    ["h", "2. Carbohydrates"],
                    ["p", "Carbohydrates contain C, H, and O. They are the main source of quick energy and also give structure to cells."],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Type", "Examples"],
                            ["Monosaccharides", "Glucose, fructose, galactose"],
                            ["Disaccharides", "Sucrose (glucose + fructose), lactose (glucose + galactose), maltose (glucose + glucose)"],
                            ["Polysaccharides", "Starch (energy storage in plants), glycogen (storage in animal liver and muscle), cellulose (plant cell walls), chitin (insect exoskeletons, fungal cell walls)"]
                        ]
                    }],
                    ["h", "3. Lipids"],
                    ["p", "Lipids are mostly C and H, are nonpolar, and do not dissolve in water. They store energy (about 9 Calories per gram, more than twice the 4 Calories per gram of carbohydrates), insulate the body, form membranes, and act as hormones."],
                    ["term", "Fats and oils (triglycerides)", "one glycerol joined to three fatty acids. Saturated fatty acids have no carbon-carbon double bonds; unsaturated ones have one or more. Most animal fats are saturated and solid at room temperature; most plant oils are unsaturated and liquid (coconut oil is an exception and is mostly saturated)."],
                    ["term", "Phospholipids", "the main molecules of cell membranes."],
                    ["term", "Steroids", "lipids with four fused carbon rings, such as cholesterol, testosterone, and estrogen."],
                    ["term", "Waxes", "waterproof coatings, as on leaves and in earwax."],
                    ["h", "4. Proteins"],
                    ["p", "Proteins are polymers of amino acids (20 kinds) joined by peptide bonds. They contain C, H, O, and N, and often S. The sequence of amino acids determines how the chain folds, and the shape determines the function. Heat, strong acids or bases, and some chemicals can denature a protein (change its shape), as when egg white turns solid and white when cooked."],
                    ["bullet", "Functions: enzymes (amylase), structure (keratin, collagen), transport (hemoglobin), defense (antibodies), movement (actin and myosin), and signaling (the hormone insulin)."],
                    ["h", "5. Nucleic acids"],
                    ["p", "Nucleic acids are polymers of nucleotides. Each nucleotide has a five-carbon sugar, a phosphate group, and a nitrogen base. DNA (sugar: deoxyribose; bases A, T, G, C; usually double-stranded) stores genetic information. RNA (sugar: ribose; bases A, U, G, C; usually single-stranded) helps make proteins. ATP, the energy carrier of cells, is also a nucleotide."],
                    ["h", "6. Food tests"],
                    ["table", {
                        widths: [0.3, 0.3, 0.4],
                        labels: true,
                        rows: [
                            ["Test", "Detects", "Positive result"],
                            ["Iodine solution", "Starch", "Blue-black color"],
                            ["Benedict's solution (heated)", "Reducing sugars such as glucose", "Green, yellow, orange, or brick-red"],
                            ["Biuret reagent", "Protein", "Violet (purple) color"],
                            ["Brown paper", "Lipid", "Translucent spot that does not dry away"]
                        ]
                    }],
                    ["note", "Monomer -> polymer: monosaccharide -> polysaccharide, amino acid -> protein, nucleotide -> nucleic acid. Fats are built from glycerol and fatty acids but are not long chains of repeating monomers."]
                ],
                questions: [
                    "What reaction joins two glucose molecules into maltose, and what is released?",
                    "Why are most plant oils liquid at room temperature while most animal fats are solid?",
                    "Why does cooking an egg change the egg white permanently?",
                    "Give two differences between DNA and RNA."
                ],
                answers: [
                    "Dehydration synthesis; one molecule of water is released.",
                    "Plant oils are mostly unsaturated: the double bonds put kinks in their fatty acids, so the molecules cannot pack tightly. Saturated fats pack tightly and are solid.",
                    "Heat denatures the egg white proteins: their shape changes and they clump together, and they do not return to their original shape.",
                    "Any two: DNA has deoxyribose, RNA has ribose; DNA has thymine, RNA has uracil; DNA is usually double-stranded, RNA is usually single-stranded."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Biomolecules Activity\". You can do it at home with adult help. It uses common, safe materials to test foods for starch and lipids. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["term", "Materials", "povidone-iodine antiseptic (diluted with an equal amount of water), dropper or cotton swab, brown paper bag, small saucers, and small samples of: cooked rice, bread, raw potato, ripe banana, cooking oil, peanuts, cooked egg white, and sugar dissolved in water."],
                ["h", "Part A: Starch test"],
                ["p", "Place each sample on a saucer and add 2 drops of the diluted iodine. A blue-black color means starch is present; if it stays yellow-brown, there is little or no starch."],
                ["h", "Part B: Lipid test"],
                ["p", "Rub a small amount of each sample on a separate spot on the brown paper. Make one extra spot with a drop of water as a control. Let the paper dry for 15 minutes, then hold it up to the light. A translucent (see-through) spot that remains means lipid is present."],
                ["table", {
                    widths: [0.3, 0.2, 0.2, 0.3],
                    labels: true,
                    rows: [
                        ["Food", "Starch?", "Lipid?", "Main biomolecule"],
                        ["Cooked rice", "", "", ""],
                        ["Cooking oil", "", "", ""],
                        ["Cooked egg white", "", "", ""],
                        ["Sugar solution", "", "", ""]
                    ]
                }],
                ["note", "Do not eat any tested food. Iodine stains skin, clothes, and surfaces, so work on old newspaper and wash your hands afterward."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done and recorded", "6"],
                        ["Accurate observations, answers, or examples", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["bullet", "Rice, bread, and potato turn blue-black: they are rich in starch. Ripe banana gives a weaker result because much of its starch has turned into sugar."],
                ["bullet", "Cooking oil and peanuts leave a translucent spot: they contain lipids. The water spot dries and disappears."],
                ["bullet", "Egg white tests negative for starch; it is mostly protein, which needs the Biuret test."],
                ["bullet", "Sugar solution tests negative for starch: sucrose is a carbohydrate, but not a polysaccharide."]
            ],
            quiz: [
                {
                    question: "What are the monomers (building blocks) of proteins?",
                    choices: ["Monosaccharides", "Nucleotides", "Amino acids", "Fatty acids"],
                    answer: 2,
                    explanation: "Proteins are chains of amino acids joined by peptide bonds. Monosaccharides build carbohydrates, and nucleotides build nucleic acids."
                },
                {
                    question: "Which polysaccharide makes up plant cell walls?",
                    choices: ["Glycogen", "Cellulose", "Starch", "Sucrose"],
                    answer: 1,
                    explanation: "Cellulose gives plant cell walls their strength. Starch stores energy in plants, glycogen stores it in animals, and sucrose is a disaccharide."
                },
                {
                    question: "During digestion, starch is broken down into glucose by adding water. What is this reaction called?",
                    choices: ["Dehydration synthesis", "Denaturation", "Photosynthesis", "Hydrolysis"],
                    answer: 3,
                    explanation: "Hydrolysis uses water to break the bonds between monomers. Dehydration synthesis is the opposite: it joins monomers and releases water."
                },
                {
                    question: "When an egg is fried, the clear egg white becomes solid and white. What happened?",
                    choices: [
                        "The proteins in the egg white were denatured by heat.",
                        "The starch in the egg white turned into sugar.",
                        "The lipids in the egg white became unsaturated.",
                        "The DNA in the egg white was copied."
                    ],
                    answer: 0,
                    explanation: "Egg white is mostly protein. Heat changes the shape of the proteins (denaturation), so they clump together and turn solid."
                },
                {
                    question: "Which statement correctly compares DNA and RNA?",
                    choices: [
                        "DNA contains uracil, while RNA contains thymine.",
                        "DNA is usually single-stranded, while RNA is usually double-stranded.",
                        "RNA contains ribose and uracil, while DNA contains deoxyribose and thymine.",
                        "DNA and RNA are made of amino acids."
                    ],
                    answer: 2,
                    explanation: "RNA has the sugar ribose and the base uracil; DNA has deoxyribose and thymine. Both are made of nucleotides."
                }
            ]
        },
        {
            title: "Enzymes",
            description: "How enzymes work and what affects them",
            term: "3rd Quarter",
            assignment: "Enzymes Activity",
            handout: {
                objectives: [
                    "explain how enzymes speed up chemical reactions by lowering activation energy;",
                    "describe the lock-and-key and induced-fit models of enzyme action;",
                    "explain how temperature, pH, substrate concentration, and inhibitors affect enzyme activity."
                ],
                content: [
                    ["h", "1. What are enzymes?"],
                    ["p", "Enzymes are biological catalysts: they speed up chemical reactions in cells without being used up, so each enzyme molecule can be used again and again. Almost all enzymes are proteins, and their names often end in -ase (amylase, lipase, catalase)."],
                    ["term", "Substrate", "the molecule an enzyme acts on."],
                    ["term", "Active site", "the region of the enzyme where the substrate binds. Its shape makes each enzyme specific to one substrate or a few similar ones."],
                    ["term", "Activation energy", "the energy needed to start a reaction. Enzymes lower the activation energy, so reactions happen quickly at body temperature."],
                    ["h", "2. How enzymes work"],
                    ["p", "Enzyme + substrate -> enzyme-substrate complex -> enzyme + products."],
                    ["term", "Lock-and-key model", "proposed by Emil Fischer (1894): the substrate fits the active site exactly, like a key in a lock."],
                    ["term", "Induced-fit model", "proposed by Daniel Koshland (1958): the active site changes shape slightly when the substrate binds, fitting it more snugly. This model is the one more widely accepted today."],
                    ["table", {
                        widths: [0.24, 0.48, 0.28],
                        labels: true,
                        rows: [
                            ["Enzyme", "Substrate -> products", "Where it works"],
                            ["Salivary amylase", "Starch -> maltose", "Mouth"],
                            ["Pepsin", "Proteins -> shorter peptides", "Stomach"],
                            ["Lipase", "Fats -> fatty acids + glycerol", "Small intestine"],
                            ["Lactase", "Lactose -> glucose + galactose", "Small intestine"],
                            ["Catalase", "Hydrogen peroxide -> water + oxygen", "Most cells, e.g., liver"]
                        ]
                    }],
                    ["h", "3. Factors that affect enzyme activity"],
                    ["term", "Temperature", "activity rises with temperature up to an optimum (about 37 degrees C for most human enzymes). Above it, the enzyme denatures: its active site loses its shape and activity drops sharply. Low temperatures slow enzymes down without denaturing them."],
                    ["term", "pH", "each enzyme has an optimum pH: pepsin works best at about pH 2 in the stomach, salivary amylase at about pH 7, and trypsin at about pH 8 in the small intestine."],
                    ["term", "Substrate concentration", "the rate increases as more substrate is added, until all active sites are occupied (saturation); then the rate levels off."],
                    ["term", "Enzyme concentration", "more enzyme gives a faster rate, as long as there is plenty of substrate."],
                    ["term", "Inhibitors", "a competitive inhibitor resembles the substrate and blocks the active site; a noncompetitive inhibitor binds elsewhere on the enzyme and changes the shape of the active site."],
                    ["term", "Cofactors and coenzymes", "non-protein helpers some enzymes need. Cofactors include mineral ions such as zinc and magnesium; coenzymes are organic molecules, many made from vitamins."],
                    ["note", "Denaturation changes the shape of the active site so the substrate no longer fits. This is why a very high fever, or a strong change in pH, can stop important enzymes from working."]
                ],
                questions: [
                    "Why are enzymes called catalysts?",
                    "Why does pepsin stop working when it passes into the small intestine?",
                    "Why can a very high fever be dangerous, in terms of enzymes?",
                    "Why does the reaction rate level off when the substrate concentration is very high?"
                ],
                answers: [
                    "They speed up chemical reactions by lowering the activation energy, and they are not used up in the reaction.",
                    "The small intestine has a pH of about 8, far from pepsin's optimum of about 2, so the enzyme's shape changes and it no longer works well.",
                    "Temperatures well above about 37 degrees C can begin to denature enzymes, changing their active sites so they cannot catalyze reactions the body needs.",
                    "All the active sites are occupied (the enzymes are saturated), so adding more substrate cannot make the reaction faster."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Enzymes Activity\". You can do it at home or in class with adult supervision. It uses the enzyme catalase, found in potatoes, to break down hydrogen peroxide into water and oxygen. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["term", "Materials", "1 raw potato, a small piece of boiled potato (cooled), 3% hydrogen peroxide (agua oxigenada from a drugstore), vinegar, a grater, 4 clear glasses of the same size, measuring spoons, a ruler."],
                ["term", "Setup", "Glass A: 1 tablespoon grated raw potato. Glass B: 1 tablespoon grated boiled potato. Glass C: 1 tablespoon grated raw potato soaked in 2 tablespoons of vinegar for 5 minutes. Glass D: no potato (control)."],
                ["term", "Procedure", "Add 2 tablespoons of hydrogen peroxide to each glass at the same time. After 1 minute, measure the height of the foam in each glass with the ruler."],
                ["table", {
                    widths: [0.15, 0.35, 0.2, 0.3],
                    labels: true,
                    rows: [
                        ["Glass", "Condition", "Foam height", "Observation"],
                        ["A", "Raw potato", "", ""],
                        ["B", "Boiled potato", "", ""],
                        ["C", "Raw potato + vinegar", "", ""],
                        ["D", "No potato", "", ""]
                    ]
                }],
                ["h", "Think about it"],
                ["bullet", "What gas forms the bubbles in the foam?"],
                ["bullet", "Why is glass D needed?"],
                ["bullet", "Explain the results of glasses B and C using the words \"active site\" and \"denature\"."],
                ["note", "Hydrogen peroxide can irritate the eyes and skin. Do not drink it or eat the potatoes, wash your hands afterward, and pour the mixtures down the sink with plenty of water."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done and recorded", "6"],
                        ["Accurate observations, answers, or examples", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["bullet", "Glass A should foam the most: catalase breaks down hydrogen peroxide and releases oxygen gas."],
                ["bullet", "Glass B should foam very little: boiling denatured the catalase, so its active site lost its shape."],
                ["bullet", "Glass C should foam less than A: the acidic vinegar is far from catalase's optimum pH and reduces its activity."],
                ["bullet", "Glass D shows that hydrogen peroxide alone breaks down only very slowly; it is the control."]
            ],
            quiz: [
                {
                    question: "How do enzymes speed up chemical reactions?",
                    choices: [
                        "By raising the temperature of the cell",
                        "By being used up as a reactant",
                        "By adding energy to the substrate",
                        "By lowering the activation energy of the reaction"
                    ],
                    answer: 3,
                    explanation: "Enzymes lower the energy needed to start a reaction. They are not consumed and do not heat the cell."
                },
                {
                    question: "Grated raw potato makes hydrogen peroxide foam strongly, but boiled potato barely foams. Why?",
                    choices: [
                        "Boiling denatured the catalase, so its active site lost its shape.",
                        "Boiling added more substrate to the potato.",
                        "Boiled potato contains more catalase than raw potato.",
                        "Hydrogen peroxide does not react at room temperature."
                    ],
                    answer: 0,
                    explanation: "High temperatures denature enzymes. Once the active site's shape is lost, the substrate can no longer bind and the reaction slows greatly."
                },
                {
                    question: "Pepsin works well in the stomach but stops working in the small intestine. What is the best explanation?",
                    choices: [
                        "The small intestine is too cold for pepsin.",
                        "Pepsin is used up completely in the stomach.",
                        "The pH of the small intestine (about 8) is far from pepsin's optimum pH (about 2).",
                        "There are no proteins in the small intestine."
                    ],
                    answer: 2,
                    explanation: "Each enzyme has an optimum pH. Pepsin is adapted to the very acidic stomach and loses activity in the more basic small intestine."
                },
                {
                    question: "A molecule that resembles the substrate binds to the active site and blocks the substrate. What is it?",
                    choices: ["A coenzyme", "A competitive inhibitor", "A noncompetitive inhibitor", "A product"],
                    answer: 1,
                    explanation: "A competitive inhibitor competes with the substrate for the active site. A noncompetitive inhibitor binds elsewhere and changes the active site's shape."
                },
                {
                    question: "In an experiment, the reaction rate rises as more substrate is added, then levels off. Why does it level off?",
                    choices: [
                        "The enzyme has been used up.",
                        "The substrate has become denatured.",
                        "The products have turned back into substrate.",
                        "All the active sites are occupied, so the enzymes are working at their maximum rate."
                    ],
                    answer: 3,
                    explanation: "At high substrate concentration the enzymes are saturated. Only adding more enzyme can increase the rate further."
                }
            ]
        },
        {
            title: "Energy in Cells",
            description: "ATP, photosynthesis, and cellular respiration",
            term: "3rd Quarter",
            assignment: "Energy in Cells Activity",
            handout: {
                objectives: [
                    "describe the structure of ATP and how the ATP-ADP cycle supplies energy to cells;",
                    "explain the light-dependent reactions and the Calvin cycle of photosynthesis;",
                    "describe the stages of aerobic cellular respiration and where they occur;",
                    "compare aerobic respiration with fermentation."
                ],
                content: [
                    ["h", "1. ATP: the energy currency of the cell"],
                    ["p", "ATP (adenosine triphosphate) is made of the base adenine, the sugar ribose, and three phosphate groups. When the bond to the last phosphate is broken by hydrolysis, ATP becomes ADP (adenosine diphosphate) and a phosphate, and energy is released for work such as muscle contraction, active transport, and building molecules. Cells then rebuild ATP from ADP and phosphate using energy from food. This is the ATP-ADP cycle."],
                    ["h", "2. Photosynthesis"],
                    ["p", "6CO2 + 6H2O + light energy -> C6H12O6 + 6O2. Photosynthesis takes place in chloroplasts. The pigment chlorophyll absorbs mainly red and blue light and reflects green light."],
                    ["table", {
                        widths: [0.24, 0.2, 0.28, 0.28],
                        labels: true,
                        rows: [
                            ["Stage", "Location", "Inputs", "Outputs"],
                            ["Light-dependent reactions", "Thylakoid membranes", "Light, H2O, ADP, NADP+", "O2, ATP, NADPH"],
                            ["Calvin cycle (light-independent)", "Stroma", "CO2, ATP, NADPH", "Sugar (G3P, used to make glucose), ADP, NADP+"]
                        ]
                    }],
                    ["p", "The oxygen released comes from splitting water molecules. In the Calvin cycle, the enzyme RuBisCO fixes CO2 from the air into organic molecules, using the ATP and NADPH from the light-dependent reactions. Light intensity, CO2 concentration, and temperature all affect the rate of photosynthesis."],
                    ["h", "3. Aerobic cellular respiration"],
                    ["p", "C6H12O6 + 6O2 -> 6CO2 + 6H2O + energy (ATP)."],
                    ["table", {
                        widths: [0.3, 0.28, 0.42],
                        labels: true,
                        rows: [
                            ["Stage", "Location", "Main products (per glucose)"],
                            ["Glycolysis", "Cytoplasm", "2 pyruvate, net 2 ATP, 2 NADH"],
                            ["Pyruvate oxidation and Krebs cycle", "Mitochondrial matrix", "CO2, 2 ATP, NADH and FADH2"],
                            ["Electron transport chain", "Inner mitochondrial membrane", "Most of the ATP; water (O2 is the final electron acceptor)"]
                        ]
                    }],
                    ["p", "In total, one glucose molecule yields about 30 to 32 ATP (older textbooks give 36 to 38). Without oxygen to accept electrons at the end of the chain, the electron transport chain stops."],
                    ["h", "4. Fermentation"],
                    ["p", "When oxygen is lacking, many cells use fermentation to keep glycolysis running. Fermentation makes only the 2 ATP from glycolysis per glucose."],
                    ["term", "Lactic acid fermentation", "pyruvate -> lactic acid. It happens in muscle cells during intense exercise and in bacteria used to make yogurt."],
                    ["term", "Alcoholic fermentation", "pyruvate -> ethanol + CO2. Yeast uses it; the CO2 makes bread dough rise, and the ethanol is produced in drinks such as tuba (coconut wine)."],
                    ["h", "5. Comparing the two processes"],
                    ["table", {
                        widths: [0.22, 0.39, 0.39],
                        labels: true,
                        rows: [
                            ["Feature", "Photosynthesis", "Cellular respiration"],
                            ["Organelle", "Chloroplast", "Mitochondrion (glycolysis in the cytoplasm)"],
                            ["Energy", "Stores light energy in glucose", "Releases energy from glucose as ATP"],
                            ["Reactants", "CO2, H2O, light", "Glucose, O2"],
                            ["Products", "Glucose, O2", "CO2, H2O, ATP"],
                            ["Who does it", "Plants, algae, some bacteria", "Nearly all living things, including plants"]
                        ]
                    }],
                    ["note", "Plants carry out both processes: their chloroplasts make sugar by photosynthesis, and their mitochondria break that sugar down by cellular respiration, day and night."]
                ],
                questions: [
                    "What happens to ATP when it releases energy for the cell?",
                    "Where does the oxygen released by photosynthesis come from?",
                    "Which stage of cellular respiration produces the most ATP, and where does it occur?",
                    "Why does fermentation produce much less ATP than aerobic respiration?"
                ],
                answers: [
                    "The bond to its last phosphate group is broken, turning ATP into ADP and a phosphate and releasing energy.",
                    "From water molecules split during the light-dependent reactions.",
                    "The electron transport chain, in the inner mitochondrial membrane.",
                    "Fermentation only uses glycolysis (2 ATP per glucose); without oxygen, the Krebs cycle and electron transport chain, which make most of the ATP, do not run."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Energy in Cells Activity\". You can do it at home or in class. It uses yeast, sugar, and balloons to show fermentation, a process that releases energy from sugar. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["term", "Materials", "3 small plastic bottles of the same size, 3 balloons, instant dry yeast, sugar, warm tap water (comfortably warm to the touch, not hot), cold water, measuring spoons, a measuring cup, string, and a ruler."],
                ["term", "Setup", "Bottle A: 1 teaspoon yeast + 1 tablespoon sugar + 1/2 cup warm water. Bottle B: 1 teaspoon yeast + 1/2 cup warm water (no sugar). Bottle C: 1 teaspoon yeast + 1 tablespoon sugar + 1/2 cup cold water."],
                ["term", "Procedure", "Swirl each bottle gently and stretch a balloon over its mouth. Every 10 minutes for 40 minutes, wrap the string around the widest part of each balloon and measure its circumference with the ruler."],
                ["table", {
                    widths: [0.2, 0.2, 0.2, 0.2, 0.2],
                    labels: true,
                    rows: [
                        ["Bottle", "10 min", "20 min", "30 min", "40 min"],
                        ["A", "", "", "", ""],
                        ["B", "", "", "", ""],
                        ["C", "", "", "", ""]
                    ]
                }],
                ["h", "Think about it"],
                ["bullet", "What gas filled the balloons, and what process produced it?"],
                ["bullet", "Why did bottle B produce little or no gas?"],
                ["bullet", "Why did bottle C inflate more slowly than bottle A?"],
                ["bullet", "Smell bottle A carefully by wafting. What other product of fermentation can you detect?"],
                ["note", "Do not drink the mixtures. Pour them down the sink and rinse the bottles when you are done."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done and recorded", "6"],
                        ["Accurate observations, answers, or examples", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["bullet", "The gas is carbon dioxide from alcoholic fermentation by the yeast (yeast respires aerobically at first, but oxygen in the closed bottle soon runs low)."],
                ["bullet", "Bottle B had no sugar, so the yeast had little food to break down for energy."],
                ["bullet", "Cold slows the yeast's enzymes, so fermentation in bottle C is slower."],
                ["bullet", "The faint smell of alcohol comes from ethanol, the other product of alcoholic fermentation."]
            ],
            quiz: [
                {
                    question: "How does ATP release energy for cell work?",
                    choices: [
                        "It gains a fourth phosphate group.",
                        "The bond to its last phosphate group is broken, forming ADP and a phosphate.",
                        "It splits into adenine and glucose.",
                        "It combines with oxygen to form CO2."
                    ],
                    answer: 1,
                    explanation: "Hydrolysis of the last phosphate bond turns ATP into ADP and phosphate and releases usable energy. The cell rebuilds ATP from ADP using energy from food."
                },
                {
                    question: "Where does the oxygen released during photosynthesis come from?",
                    choices: [
                        "Water molecules split in the light-dependent reactions",
                        "Carbon dioxide used in the Calvin cycle",
                        "Glucose made in the stroma",
                        "Chlorophyll molecules that break down in light"
                    ],
                    answer: 0,
                    explanation: "Water is split in the thylakoid membranes during the light-dependent reactions, releasing O2. The carbon from CO2 ends up in sugar."
                },
                {
                    question: "Which stage of cellular respiration produces most of the ATP?",
                    choices: [
                        "Glycolysis in the cytoplasm",
                        "Fermentation in the cytoplasm",
                        "The Krebs cycle in the stroma",
                        "The electron transport chain in the inner mitochondrial membrane"
                    ],
                    answer: 3,
                    explanation: "Glycolysis and the Krebs cycle each make only about 2 ATP per glucose. The electron transport chain, which needs oxygen, makes most of the ATP."
                },
                {
                    question: "During a 100-meter sprint, a runner's leg muscles do not get enough oxygen. How do the muscle cells keep making ATP?",
                    choices: [
                        "By photosynthesis",
                        "By alcoholic fermentation, producing ethanol",
                        "By lactic acid fermentation after glycolysis",
                        "By running the electron transport chain without oxygen"
                    ],
                    answer: 2,
                    explanation: "Human muscle cells use lactic acid fermentation to regenerate NAD+ so glycolysis can continue making 2 ATP per glucose. Alcoholic fermentation happens in yeast, not in humans."
                },
                {
                    question: "A classmate says, \"Plants do photosynthesis instead of cellular respiration.\" Which is the best correction?",
                    choices: [
                        "Correct: plants get all their ATP directly from sunlight.",
                        "Plants carry out both: they make glucose by photosynthesis and break it down by cellular respiration in their mitochondria.",
                        "Plants carry out respiration only at night and photosynthesis only during the day.",
                        "Plants do neither; they get energy from the soil."
                    ],
                    answer: 1,
                    explanation: "Plant cells have both chloroplasts and mitochondria. Respiration goes on day and night; photosynthesis happens only when there is light."
                }
            ]
        }
    ]
};
