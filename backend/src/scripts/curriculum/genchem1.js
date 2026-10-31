// General Chemistry 1 (GENCHEM1): matter, measurement, atoms and compounds,
// stoichiometry, gases, and electronic structure. Format: see index.js.

export default {
    code: "GENCHEM1",
    modules: [
        {
            title: "Matter and Its Properties",
            description: "Classifying matter, physical and chemical properties and changes, separating mixtures",
            term: "1st Term",
            handout: {
                objectives: [
                    "classify matter as elements, compounds, homogeneous mixtures, or heterogeneous mixtures;",
                    "distinguish physical and chemical properties, and physical and chemical changes;",
                    "choose a suitable method to separate the parts of a mixture."
                ],
                content: [
                    ["h", "1. Classifying matter"],
                    ["p", "Matter is anything that has mass and takes up space. A pure substance has a fixed composition; a mixture has two or more substances physically combined in any proportion."],
                    ["table", {
                        widths: [0.3, 0.4, 0.3],
                        labels: true,
                        rows: [
                            ["Kind", "Description", "Examples"],
                            ["Element", "One kind of atom; cannot be broken down chemically", "Oxygen (O2), iron (Fe)"],
                            ["Compound", "Two or more elements chemically combined in a fixed ratio", "Water (H2O), table salt (NaCl)"],
                            ["Homogeneous mixture", "Uniform throughout (a solution)", "Salt water, air, vinegar"],
                            ["Heterogeneous mixture", "Parts can be seen or are not uniform", "Halo-halo, sand and water"]
                        ]
                    }],
                    ["h", "2. Properties"],
                    ["term", "Physical property", "Observed without changing the substance: color, density, melting point, boiling point, solubility."],
                    ["term", "Chemical property", "Shown only when the substance changes into another: flammability, reactivity with acid, tendency to rust."],
                    ["term", "Intensive vs extensive", "Intensive properties do not depend on the amount (density, boiling point); extensive properties do (mass, volume)."],
                    ["h", "3. Changes"],
                    ["p", "A physical change alters form but not identity: melting ice, dissolving sugar, cutting paper. A chemical change makes new substances: burning wood, rusting iron, cooking an egg. Signs of a chemical change include gas bubbles, a color change, a new smell, light or heat given off, and a precipitate (solid) forming."],
                    ["h", "4. Separating mixtures"],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Method", "Separates"],
                            ["Filtration", "An insoluble solid from a liquid (sand from water)."],
                            ["Evaporation", "A dissolved solid from its solvent (salt from sea water)."],
                            ["Distillation", "Liquids with different boiling points, or pure water from salt water."],
                            ["Decantation", "A liquid poured off a settled solid."],
                            ["Chromatography", "Dissolved substances that travel at different speeds (ink pigments)."]
                        ]
                    }],
                    ["note", "A compound can only be broken down by a chemical change; a mixture can be separated by physical means."]
                ],
                questions: [
                    "Classify each: (a) sugar, (b) air, (c) mercury, (d) halo-halo.",
                    "Is boiling point an intensive or extensive property?",
                    "Give two signs that a chemical change has happened.",
                    "Which separation method would you use to get pure water from sea water?",
                    "Is the rusting of iron a physical or chemical change? Why?"
                ],
                answers: [
                    "(a) compound, (b) homogeneous mixture, (c) element, (d) heterogeneous mixture.",
                    "Intensive: it does not depend on the amount of substance.",
                    "Any two: gas bubbles, color change, new smell, light or heat given off, a precipitate forming.",
                    "Distillation.",
                    "Chemical: iron combines with oxygen and water to form a new substance, iron oxide."
                ]
            },
            assignments: [
                { title: "Household Matter Classification", rubric: [["Fifteen items correctly classified", 15], ["Reason given for each", 6], ["Photos and neat table", 4]], instructions: "Find fifteen materials at home (for example tap water, soy sauce, aluminum foil, sugar, soft drink, baking soda). Classify each as an element, compound, homogeneous mixture, or heterogeneous mixture, with a one-line reason. Present them in a table with a photo of each." },
                { title: "Physical and Chemical Changes Lab Report", rubric: [["Four changes observed and recorded safely", 8], ["Correct classification with evidence", 8], ["Complete lab report format", 4]], instructions: "Under adult supervision, observe four changes at home: melting ice, dissolving sugar in water, vinegar poured on baking soda, and a cut apple left in air for 30 minutes. For each, record what you saw, classify it as physical or chemical, and give your evidence. Write it as a lab report: title, objective, materials, procedure, observations, conclusion." }
            ]
        },
        {
            title: "Measurement and Significant Figures",
            description: "SI units, accuracy and precision, significant figures, and density",
            term: "1st Term",
            handout: {
                objectives: [
                    "use SI units and convert between metric units;",
                    "count significant figures and round calculated answers correctly;",
                    "distinguish accuracy from precision and solve density problems."
                ],
                content: [
                    ["h", "1. SI units"],
                    ["p", "Science uses the International System of Units (SI). Base units used in chemistry include the meter (m), kilogram (kg), second (s), kelvin (K), and mole (mol). Prefixes change the size: kilo- (k) = 1000, centi- (c) = 1/100, milli- (m) = 1/1000. So 1 L = 1000 mL and 1 mL = 1 cm^3."],
                    ["h", "2. Accuracy and precision"],
                    ["p", "Accuracy is how close a measurement is to the true value. Precision is how close repeated measurements are to each other. Measurements can be precise but not accurate, for example a balance that always reads 0.5 g too high."],
                    ["h", "3. Counting significant figures"],
                    ["table", {
                        widths: [0.55, 0.25, 0.2],
                        labels: false,
                        rows: [
                            ["Rule", "Example", "Sig. figs"],
                            ["All nonzero digits count", "4.56", "3"],
                            ["Zeros between nonzero digits count", "1005", "4"],
                            ["Leading zeros never count", "0.00450", "3"],
                            ["Trailing zeros count if there is a decimal point", "25.0", "3"],
                            ["Trailing zeros with no decimal point are unclear", "1200", "2 (unless stated)"]
                        ]
                    }],
                    ["h", "4. Rounding answers"],
                    ["term", "Multiplying and dividing", "Keep the fewest significant figures of the data: 4.56 x 1.4 = 6.384, rounded to 6.4 (two significant figures)."],
                    ["term", "Adding and subtracting", "Keep the fewest decimal places: 12.11 + 18.0 + 1.013 = 31.123, rounded to 31.1 (one decimal place)."],
                    ["h", "5. Density"],
                    ["p", "Density = mass / volume. A 25.0 g metal sample that displaces 10.0 mL of water has a density of 25.0 g / 10.0 mL = 2.50 g/mL. Water's density is about 1.00 g/mL, so objects denser than this sink."],
                    ["note", "Round only the final answer. Rounding at every step adds error."]
                ],
                questions: [
                    "How many significant figures are in 0.04060?",
                    "Calculate 3.20 x 2.5 to the correct number of significant figures.",
                    "Calculate 7.425 + 2.1 to the correct number of decimal places.",
                    "Convert 2.5 L to mL.",
                    "A block has a mass of 54.0 g and a volume of 20.0 cm^3. Find its density."
                ],
                answers: [
                    "4 (the 4, the 0 between 4 and 6, the 6, and the trailing 0 after the decimal point).",
                    "8.0 (8.00 rounded to two significant figures).",
                    "9.5 (9.525 rounded to one decimal place).",
                    "2500 mL.",
                    "2.70 g/cm^3."
                ]
            },
            assignments: [
                { title: "Significant Figures Problem Set", rubric: [["Correct counts for ten numbers", 10], ["Correctly rounded answers to ten calculations", 10], ["Rule used is named for each answer", 5]], instructions: "Part A: give the number of significant figures in ten measurements of your own choosing that include leading zeros, trailing zeros, and zeros between digits. Part B: do ten calculations (five multiplication or division, five addition or subtraction) and round each answer correctly. Name the rule you used for each." },
                { title: "Density Investigation", rubric: [["Mass and volume measured for three objects", 8], ["Correct density calculations with units and significant figures", 8], ["Comparison with reference values and sources of error", 4]], instructions: "Find the density of three small solid objects (for example a stone, a coin, and an eraser). Measure mass with a kitchen or school balance and volume by water displacement in a measuring cup or graduated cylinder. Record your data, calculate each density, compare with a reference value where possible, and name two sources of error." },
                { title: "Accuracy and Precision Activity", rubric: [["Five trials recorded for each measurer", 6], ["Average and spread calculated correctly", 8], ["Correct judgment of accuracy and precision", 6]], instructions: "Ask two people to measure the length of the same table or book five times each with the same ruler. Record all ten measurements, calculate each person's average and range (highest minus lowest), and compare them with a careful measurement you make as the accepted value. Explain which set is more accurate and which is more precise." }
            ]
        },
        {
            title: "Atoms, Molecules, and Ions",
            description: "Subatomic particles, isotopes, ions, and naming compounds",
            term: "2nd Term",
            handout: {
                objectives: [
                    "find the numbers of protons, neutrons, and electrons from an element's symbol, atomic number, and mass number;",
                    "describe isotopes and ions;",
                    "name and write formulas for simple ionic and molecular compounds."
                ],
                content: [
                    ["h", "1. Inside the atom"],
                    ["table", {
                        widths: [0.25, 0.25, 0.25, 0.25],
                        labels: true,
                        rows: [
                            ["Particle", "Charge", "Relative mass", "Location"],
                            ["Proton", "+1", "1", "Nucleus"],
                            ["Neutron", "0", "1", "Nucleus"],
                            ["Electron", "-1", "about 1/1836", "Around the nucleus"]
                        ]
                    }],
                    ["p", "The atomic number (Z) is the number of protons and identifies the element. The mass number (A) is protons + neutrons, so neutrons = A - Z. In a neutral atom, electrons = protons."],
                    ["h", "2. Isotopes"],
                    ["p", "Isotopes are atoms of the same element with different numbers of neutrons. Carbon-12 has 6 protons and 6 neutrons; carbon-14 has 6 protons and 8 neutrons. Carbon-14 is radioactive and is used to date old remains."],
                    ["h", "3. Ions"],
                    ["p", "An ion has gained or lost electrons. Metals tend to lose electrons and form cations (positive ions); nonmetals tend to gain electrons and form anions (negative ions). Na+ has 11 protons and 10 electrons; Cl- has 17 protons and 18 electrons."],
                    ["h", "4. Naming compounds"],
                    ["term", "Ionic compounds", "Name the metal cation, then the anion with -ide: NaCl is sodium chloride, CaCl2 is calcium chloride. Charges must add up to zero: Ca2+ needs two Cl-."],
                    ["term", "Polyatomic ions", "Common ones: OH- hydroxide, NO3- nitrate, SO4 2- sulfate, CO3 2- carbonate, PO4 3- phosphate, NH4+ ammonium. Example: NaOH is sodium hydroxide."],
                    ["term", "Molecular compounds", "Two nonmetals, named with prefixes (mono-, di-, tri-, tetra-, penta-): CO2 is carbon dioxide, N2O4 is dinitrogen tetroxide, CO is carbon monoxide."],
                    ["note", "Do not use prefixes for ionic compounds: CaCl2 is calcium chloride, not calcium dichloride."]
                ],
                questions: [
                    "How many protons, neutrons, and electrons are in a neutral atom of oxygen-18 (Z = 8)?",
                    "What makes carbon-12 and carbon-14 isotopes of each other?",
                    "How many electrons does Mg2+ have (Z = 12)?",
                    "Name MgO and K2SO4.",
                    "Write the formula of dinitrogen pentoxide."
                ],
                answers: [
                    "8 protons, 10 neutrons, 8 electrons.",
                    "They have the same number of protons (6) but different numbers of neutrons (6 and 8).",
                    "10 electrons.",
                    "Magnesium oxide; potassium sulfate.",
                    "N2O5."
                ]
            },
            assignments: [
                { title: "Subatomic Particles Table", rubric: [["Correct particle counts for all twelve entries", 12], ["Correct symbols and charges", 5], ["Neat and complete table", 3]], instructions: "Make a table for twelve atoms and ions of your choice (include at least two isotopes, three cations, and three anions). For each give the symbol with mass number and charge, the atomic number, mass number, and numbers of protons, neutrons, and electrons." },
                { title: "Naming Compounds Worksheet", rubric: [["Correct names for ten formulas", 10], ["Correct formulas for ten names", 10], ["Ionic and molecular compounds correctly identified", 5]], instructions: "Part A: name ten compounds given as formulas, including ionic compounds, polyatomic ions, and molecular compounds. Part B: write formulas for ten compounds given by name. Use your own selection from labels of household products (for example sodium bicarbonate, calcium carbonate) where you can, and mark each compound as ionic or molecular." }
            ]
        },
        {
            title: "The Mole and Stoichiometry",
            description: "Molar mass, mole conversions, balanced equations, limiting reactant, and percent yield",
            term: "2nd Term",
            handout: {
                objectives: [
                    "compute molar masses and convert between mass, moles, and number of particles;",
                    "balance chemical equations;",
                    "solve mass-to-mass, limiting reactant, and percent yield problems."
                ],
                content: [
                    ["h", "1. The mole"],
                    ["p", "A mole is 6.022 x 10^23 particles (Avogadro's number). The molar mass is the mass of one mole in grams, found by adding atomic masses: H2O = 2(1.008) + 16.00 = 18.02 g/mol; CO2 = 12.01 + 2(16.00) = 44.01 g/mol; NaCl = 22.99 + 35.45 = 58.44 g/mol."],
                    ["term", "Mass to moles", "moles = mass / molar mass. 36.04 g of water is 36.04 / 18.02 = 2.000 mol."],
                    ["term", "Moles to particles", "particles = moles x 6.022 x 10^23. 2.000 mol of water is 1.204 x 10^24 molecules."],
                    ["h", "2. Balancing equations"],
                    ["p", "Atoms are neither created nor destroyed, so each element must have the same number of atoms on both sides. Change only the coefficients, never the subscripts. Example: CH4 + 2O2 -> CO2 + 2H2O has 1 C, 4 H, and 4 O on each side."],
                    ["h", "3. Mass-to-mass problems"],
                    ["p", "Example: what mass of CO2 forms when 16.04 g of CH4 burns completely? Step 1: 16.04 g / 16.04 g/mol = 1.000 mol CH4. Step 2: mole ratio 1 CH4 : 1 CO2 gives 1.000 mol CO2. Step 3: 1.000 mol x 44.01 g/mol = 44.01 g CO2."],
                    ["h", "4. Limiting reactant and percent yield"],
                    ["p", "The limiting reactant runs out first and decides how much product forms. In 2H2 + O2 -> 2H2O, mixing 4.0 mol H2 with 1.0 mol O2: 1.0 mol O2 needs only 2.0 mol H2, so O2 is limiting, 2.0 mol H2 is left over, and 2.0 mol H2O forms."],
                    ["p", "Percent yield = (actual yield / theoretical yield) x 100%. If 30.0 g of product is expected and 27.0 g is collected, the percent yield is 90.0%."],
                    ["note", "Always go through moles: grams of A -> moles of A -> moles of B (by the mole ratio) -> grams of B."]
                ],
                questions: [
                    "Find the molar mass of CaCO3 (Ca = 40.08, C = 12.01, O = 16.00).",
                    "How many moles are in 11.69 g of NaCl?",
                    "Balance: Al + O2 -> Al2O3.",
                    "In 2H2 + O2 -> 2H2O, how many moles of H2O form from 3.0 mol O2 with excess H2?",
                    "A reaction should give 50.0 g of product but gives 42.5 g. What is the percent yield?"
                ],
                answers: [
                    "100.09 g/mol.",
                    "0.2000 mol (11.69 / 58.44).",
                    "4Al + 3O2 -> 2Al2O3.",
                    "6.0 mol.",
                    "85.0%."
                ]
            },
            assignments: [
                { title: "Mole Conversion Problem Set", rubric: [["Correct molar masses", 6], ["Correct conversions with units for ten problems", 14], ["Correct significant figures", 5]], instructions: "Solve ten problems: four mass-to-moles, three moles-to-particles, and three particles-to-mass, using compounds such as water, carbon dioxide, table salt, glucose (C6H12O6), and baking soda (NaHCO3). Show the molar mass and every conversion step with units." },
                { title: "Balancing Equations Worksheet", rubric: [["Ten equations correctly balanced", 15], ["Atom count check shown for each", 5]], instructions: "Balance ten chemical equations, including combustion reactions (for example C3H8 + O2 -> CO2 + H2O), synthesis, decomposition, and single and double replacement. Under each, show a count of every element's atoms on both sides to prove it is balanced." },
                { title: "Stoichiometry in the Kitchen", rubric: [["Balanced equation and correct mole ratios", 8], ["Correct theoretical yield calculation", 8], ["Experiment done safely with percent yield and discussion", 9]], instructions: "Baking soda reacts with vinegar: NaHCO3 + CH3COOH -> CH3COONa + H2O + CO2. Under adult supervision, react a measured mass of baking soda (for example 5.00 g) with excess vinegar and measure the mass lost as CO2 escapes (weigh before and after). Calculate the theoretical mass of CO2, then the percent yield, and explain why your result may differ." }
            ]
        },
        {
            title: "Gases and the Gas Laws",
            description: "Boyle's, Charles's, Gay-Lussac's, and the ideal gas law",
            term: "3rd Term",
            handout: {
                objectives: [
                    "describe gases using pressure, volume, temperature, and amount;",
                    "solve problems using Boyle's, Charles's, Gay-Lussac's, and the combined gas laws;",
                    "use the ideal gas law PV = nRT."
                ],
                content: [
                    ["h", "1. Describing a gas"],
                    ["p", "A gas has no fixed shape or volume; its particles move fast and far apart. Four quantities describe it: pressure (P, in atm or kPa; 1 atm = 101.325 kPa), volume (V, in L), temperature (T, always in kelvin: K = degrees Celsius + 273.15), and amount (n, in moles)."],
                    ["h", "2. The gas laws"],
                    ["table", {
                        widths: [0.26, 0.24, 0.5],
                        labels: true,
                        rows: [
                            ["Law", "Equation", "Held constant / example"],
                            ["Boyle's", "P1V1 = P2V2", "T and n. 2.0 L at 1.0 atm compressed to 4.0 atm becomes 0.50 L."],
                            ["Charles's", "V1/T1 = V2/T2", "P and n. 3.0 L at 300 K heated to 400 K becomes 4.0 L."],
                            ["Gay-Lussac's", "P1/T1 = P2/T2", "V and n. Why aerosol cans must not be heated."],
                            ["Combined", "P1V1/T1 = P2V2/T2", "n only."]
                        ]
                    }],
                    ["h", "3. The ideal gas law"],
                    ["p", "PV = nRT, with R = 0.08206 L atm / (mol K). Example: 1.00 mol of gas at 300 K in a 10.0 L container has P = (1.00)(0.08206)(300) / 10.0 = 2.46 atm."],
                    ["p", "At standard temperature and pressure (STP: 273.15 K and 1 atm), one mole of an ideal gas takes up about 22.4 L."],
                    ["h", "4. Dalton's law of partial pressures"],
                    ["p", "In a mixture of gases, the total pressure is the sum of the partial pressures: P total = P1 + P2 + P3 + ... ."],
                    ["note", "Always change Celsius to kelvin before using a gas law. Using Celsius gives wrong answers, and 0 degrees Celsius would make you divide by zero."]
                ],
                questions: [
                    "Convert 27 degrees Celsius to kelvin.",
                    "A gas occupies 6.0 L at 2.0 atm. What is its volume at 3.0 atm, temperature unchanged?",
                    "A balloon has 2.0 L at 250 K. What is its volume at 375 K, pressure unchanged?",
                    "How many moles of gas are in 44.8 L at STP?",
                    "Find the pressure of 2.00 mol of gas in 20.0 L at 300 K."
                ],
                answers: [
                    "300 K (27 + 273, rounded).",
                    "4.0 L.",
                    "3.0 L.",
                    "2.00 mol.",
                    "2.46 atm."
                ]
            },
            assignments: [
                { title: "Gas Laws Problem Set", rubric: [["Correct law chosen for each problem", 5], ["Correct answers with units for twelve problems", 15], ["Temperatures converted to kelvin", 5]], instructions: "Solve twelve problems: three each on Boyle's law, Charles's law, Gay-Lussac's law, and the ideal gas law. Write each problem as a real situation (for example a bicycle tire, a hot air balloon, a pressure cooker, an LPG tank). For each, name the law, list the given values, and show the solution with units." },
                { title: "Gas Laws in Daily Life Video Script", rubric: [["Three laws explained correctly", 9], ["One accurate everyday example per law", 6], ["Clear script with simple visuals described", 5]], instructions: "Write a script (and storyboard sketches) for a two-minute explainer video that explains Boyle's, Charles's, and Gay-Lussac's laws using one everyday example each. Submit the script and storyboard as a document or slides; you do not need to film it." },
                { title: "Charles's Law Balloon Experiment", rubric: [["Measurements at three temperatures recorded", 8], ["Graph of volume against temperature in kelvin", 6], ["Conclusion comparing the data with Charles's law", 6]], instructions: "Under adult supervision, measure the circumference of the same inflated balloon at three temperatures (for example in a refrigerator, at room temperature, and in a bowl of warm, not boiling, water). Estimate each volume using V = C^3 / (6 pi^2), convert each temperature to kelvin, graph V against T, and explain whether your results support Charles's law." }
            ]
        },
        {
            title: "Electronic Structure and the Periodic Table",
            description: "Quantum numbers, electron configurations, and periodic trends",
            term: "3rd Term",
            handout: {
                objectives: [
                    "write electron configurations using the Aufbau principle, Pauli exclusion principle, and Hund's rule;",
                    "relate electron configuration to an element's position in the periodic table;",
                    "explain trends in atomic radius, ionization energy, and electronegativity."
                ],
                content: [
                    ["h", "1. Quantum numbers"],
                    ["table", {
                        widths: [0.32, 0.68],
                        labels: true,
                        rows: [
                            ["Quantum number", "Describes"],
                            ["Principal (n)", "Energy level: 1, 2, 3, ..."],
                            ["Angular momentum (l)", "Sublevel shape: 0 = s, 1 = p, 2 = d, 3 = f"],
                            ["Magnetic (m_l)", "Orbital orientation: -l to +l"],
                            ["Spin (m_s)", "+1/2 or -1/2"]
                        ]
                    }],
                    ["h", "2. Filling orbitals"],
                    ["term", "Aufbau principle", "Electrons fill the lowest-energy orbitals first: 1s, 2s, 2p, 3s, 3p, 4s, 3d, 4p, 5s, ..."],
                    ["term", "Pauli exclusion principle", "An orbital holds at most two electrons, with opposite spins. So s holds 2, p holds 6, d holds 10, f holds 14."],
                    ["term", "Hund's rule", "In orbitals of equal energy, electrons go in singly before pairing."],
                    ["h", "3. Examples"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Element", "Electron configuration"],
                            ["Oxygen (8)", "1s^2 2s^2 2p^4"],
                            ["Sodium (11)", "1s^2 2s^2 2p^6 3s^1"],
                            ["Chlorine (17)", "1s^2 2s^2 2p^6 3s^2 3p^5"],
                            ["Iron (26)", "[Ar] 4s^2 3d^6"]
                        ]
                    }],
                    ["p", "The last sublevel filled shows the block (s, p, d, f) and the outer energy level shows the period. Elements in the same group have the same number of valence electrons and similar chemical behavior."],
                    ["h", "4. Periodic trends"],
                    ["term", "Atomic radius", "Decreases from left to right across a period (more protons pull electrons closer) and increases down a group (more energy levels)."],
                    ["term", "Ionization energy", "The energy to remove an electron. Increases across a period and decreases down a group."],
                    ["term", "Electronegativity", "An atom's pull on shared electrons. Increases across a period and decreases down a group; fluorine is the most electronegative element."],
                    ["note", "Check a configuration by adding the superscripts: they must equal the number of electrons."]
                ],
                questions: [
                    "Write the electron configuration of magnesium (Z = 12).",
                    "How many electrons can a 3d sublevel hold?",
                    "How many valence electrons does chlorine have?",
                    "Which has the larger atomic radius, Na or Cl? Why?",
                    "Which has the higher ionization energy, Li or Cs?"
                ],
                answers: [
                    "1s^2 2s^2 2p^6 3s^2.",
                    "10.",
                    "7 (3s^2 3p^5).",
                    "Na: both are in period 3, and Cl has more protons pulling its electrons closer.",
                    "Li: ionization energy decreases down a group."
                ]
            },
            assignments: [
                { title: "Electron Configuration Worksheet", rubric: [["Correct configurations for fifteen elements", 15], ["Correct orbital diagrams for five elements following Hund's rule", 5], ["Correct period, group, and block", 5]], instructions: "Write the full electron configuration of fifteen elements from Z = 1 to Z = 30, draw orbital (box) diagrams for five of them, and give each element's period, group, and block. Include at least two transition metals." },
                { title: "Periodic Trends Graph Analysis", rubric: [["Accurate data for the first 20 elements with source", 6], ["Correct graphs of atomic radius and ionization energy", 8], ["Explanation of the patterns", 6]], instructions: "Collect atomic radius and first ionization energy data for elements 1 to 20 from a reliable source. Make two line graphs against atomic number, mark where each period starts, and explain the patterns you see using the number of protons and energy levels." }
            ]
        }
    ]
};
