// Earth and Life Science (ELS): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "ELS",
    modules: [
        {
            title: "Earth Systems",
            description: "Interactions among the geosphere, atmosphere, and hydrosphere",
            term: "1st Quarter",
            assignment: "Earth Systems Activity",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Earth Systems Activity\". Complete the task below and submit your work in the Assignments tab."],
                ["h", "Task: Map the interactions of one local event"],
                ["p", "Choose one event that has happened in your province or region, such as a typhoon, a flood, a volcanic eruption, a drought, a forest fire, or a mangrove-planting project. Show how the event involves the four subsystems: geosphere, hydrosphere, atmosphere, and biosphere."],
                ["term", "Step 1", "Describe the event in 3 to 5 sentences: what happened, where, and when."],
                ["term", "Step 2", "Draw a systems diagram with four labeled boxes, one for each subsystem. Draw arrows between the boxes and write on each arrow what moves or changes (for example, \"rain\", \"ash\", \"oxygen\", \"eroded soil\")."],
                ["term", "Step 3", "Complete an interaction table with at least five interactions. Write each one as \"cause in one subsystem -> effect in another subsystem\"."],
                ["term", "Step 4", "Name the layer of the atmosphere involved in your event (for example, weather happens in the troposphere) and explain why."],
                ["term", "Step 5", "Write a paragraph of 5 to 8 sentences explaining how a change in one subsystem affected the others, and suggest one action people can take to reduce the harmful effects."],
                ["table", {
                    widths: [0.22, 0.39, 0.39],
                    labels: true,
                    rows: [
                        ["Sample", "Cause (subsystem)", "Effect (subsystem)"],
                        ["1", "Warm ocean water evaporates (hydrosphere)", "Storm clouds and heavy rain form (atmosphere)"],
                        ["2", "Heavy rain soaks steep slopes (atmosphere)", "Landslides move soil and rock (geosphere)"]
                    ]
                }],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Systems diagram: all four subsystems, clearly labeled arrows", "5"],
                        ["Interaction table: at least five correct cause-and-effect pairs", "6"],
                        ["Correct atmospheric layer with explanation", "3"],
                        ["Paragraph: clear explanation and a realistic action", "6"]
                    ]
                }],
                ["note", "Use real, verifiable information about your chosen event. If you use a news report or a government advisory, write its source at the end of your work."]
            ],
            quiz: [
                {
                    question: "Glaciers and groundwater belong to which Earth subsystem?",
                    choices: ["Geosphere", "Hydrosphere", "Atmosphere", "Biosphere"],
                    answer: 1,
                    explanation: "The hydrosphere includes all water on Earth in any form, including frozen water in glaciers and water stored underground."
                },
                {
                    question: "Which layer of the atmosphere contains the ozone layer that absorbs much of the Sun's ultraviolet radiation?",
                    choices: ["Troposphere", "Mesosphere", "Stratosphere", "Thermosphere"],
                    answer: 2,
                    explanation: "The ozone layer is in the stratosphere, above the troposphere where weather happens."
                },
                {
                    question: "Which gas makes up the largest share of the air we breathe?",
                    choices: ["Oxygen", "Carbon dioxide", "Argon", "Nitrogen"],
                    answer: 3,
                    explanation: "Air is about 78% nitrogen and 21% oxygen; carbon dioxide is only about 0.04%."
                },
                {
                    question: "The 1991 Mount Pinatubo eruption lowered global temperatures slightly for a year or two. Which explanation is best?",
                    choices: [
                        "Ash and sulfur gases reached the stratosphere and reflected some sunlight back to space.",
                        "The lava flowed into the ocean and cooled the world's seawater.",
                        "The eruption completely destroyed the ozone layer.",
                        "The volcano absorbed heat from the atmosphere as it erupted."
                    ],
                    answer: 0,
                    explanation: "The eruption (geosphere) put particles and sulfur gases high in the atmosphere, where they blocked part of the incoming sunlight. This is an example of one subsystem affecting another."
                },
                {
                    question: "Which is an example of the biosphere affecting the atmosphere?",
                    choices: [
                        "Rain filling a river after a storm",
                        "Trees releasing oxygen through photosynthesis",
                        "Waves wearing away a rocky cliff",
                        "Lava cooling to form new land"
                    ],
                    answer: 1,
                    explanation: "Trees are living things (biosphere) that take in carbon dioxide and release oxygen into the air (atmosphere). The other choices involve only water, rock, and air."
                }
            ]
        },
        {
            title: "Earth Materials",
            description: "Minerals, rocks, and internal processes",
            term: "1st Quarter",
            assignment: "Mineral Identification Report",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Mineral Identification Report\". Do the tests in class with the samples your teacher provides, then submit your report in the Assignments tab."],
                ["h", "Task: Identify unknown minerals by their physical properties"],
                ["p", "You will test four unknown mineral samples (labeled A to D), record their properties, and identify each one using the reference table below."],
                ["term", "Materials", "mineral samples A to D, unglazed white tile (streak plate), copper coin, steel nail or glass plate, hand lens (optional)."],
                ["term", "Step 1", "Observe and record the color and luster of each sample (metallic or non-metallic: glassy, pearly, dull)."],
                ["term", "Step 2", "Rub each sample firmly across the streak plate and record the color of the powder."],
                ["term", "Step 3", "Test hardness: try to scratch the sample with your fingernail (about 2.5), then the copper coin (about 3.5), then the steel nail or glass (about 5.5). Record the softest tool that scratches it."],
                ["term", "Step 4", "Examine how the sample breaks: flat, shiny surfaces mean cleavage; curved or rough surfaces mean fracture."],
                ["term", "Step 5", "Compare your data with the reference table and identify each sample. Give the property that convinced you."],
                ["table", {
                    widths: [0.18, 0.22, 0.22, 0.14, 0.24],
                    labels: true,
                    rows: [
                        ["Mineral", "Luster", "Streak", "Hardness", "Breakage"],
                        ["Talc", "Pearly", "White", "1", "Cleavage"],
                        ["Gypsum", "Glassy to pearly", "White", "2", "Cleavage"],
                        ["Halite", "Glassy", "White", "2.5", "Cubic cleavage"],
                        ["Calcite", "Glassy", "White", "3", "Cleavage"],
                        ["Hematite", "Metallic to dull", "Reddish brown", "5.5 to 6.5", "Uneven fracture"],
                        ["Pyrite", "Metallic (brassy)", "Greenish black", "6 to 6.5", "Uneven fracture"],
                        ["Quartz", "Glassy", "White", "7", "Curved fracture"]
                    ]
                }],
                ["p", "Your report must include: (1) your data table for samples A to D, (2) the name of each mineral with your reasons, and (3) short answers to two questions: Which property was most useful, and why is color the least reliable property?"],
                ["h", "How your report is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Complete and accurate data table", "6"],
                        ["Correct identifications supported by test results", "8"],
                        ["Answers to the two questions", "4"],
                        ["Neatness and proper use of terms", "2"]
                    ]
                }],
                ["note", "Safety: keep the glass plate flat on the table when scratching it; never hold it in your hand. Do not taste any sample, and wash your hands after the activity."]
            ],
            quiz: [
                {
                    question: "Which of the following is NOT a mineral?",
                    choices: ["Quartz", "Halite", "Coal", "Calcite"],
                    answer: 2,
                    explanation: "Coal is organic: it forms from the remains of ancient plants. Minerals must be inorganic, with a definite composition and crystal structure."
                },
                {
                    question: "A mineral is scratched by a copper coin but not by your fingernail. Which mineral could it be?",
                    choices: ["Talc (hardness 1)", "Calcite (hardness 3)", "Quartz (hardness 7)", "Topaz (hardness 8)"],
                    answer: 1,
                    explanation: "Its hardness is between about 2.5 (fingernail) and 3.5 (copper coin), which fits calcite. Talc would be scratched by a fingernail; quartz and topaz are too hard for a coin."
                },
                {
                    question: "Why is streak a more reliable property than color for identifying a mineral?",
                    choices: [
                        "Streak can be seen from far away.",
                        "Streak tells us how hard the mineral is.",
                        "Every mineral has a different streak color.",
                        "The color of the powder stays the same even when impurities change the color of the sample."
                    ],
                    answer: 3,
                    explanation: "Small amounts of impurities can change a mineral's surface color, but the powder color is much more consistent. Many minerals share a white streak, so streak is used together with other properties."
                },
                {
                    question: "Limestone buried deep underground is changed by heat and pressure, without melting, into marble. What type of rock is marble?",
                    choices: ["Igneous", "Sedimentary", "Metamorphic", "Volcanic"],
                    answer: 2,
                    explanation: "Metamorphic rocks form when existing rocks are changed by heat and pressure without melting. If the rock melted and cooled, it would become igneous."
                },
                {
                    question: "What drives the movement of tectonic plates and the formation of magma?",
                    choices: [
                        "Mantle convection powered by Earth's internal heat",
                        "Heating of the surface by the Sun",
                        "Ocean tides caused by the Moon",
                        "Weathering and erosion of the crust"
                    ],
                    answer: 0,
                    explanation: "Earth's internal heat, from its formation and from radioactive decay, drives slow convection in the mantle, which moves plates and helps produce magma."
                }
            ]
        },
        {
            title: "Exogenic Processes",
            description: "Weathering, erosion, and mass wasting",
            term: "2nd Quarter",
            assignment: "Exogenic Processes Activity",
            handout: {
                objectives: [
                    "distinguish exogenic processes from endogenic processes;",
                    "describe the types of weathering and the factors that affect it;",
                    "explain how erosion and deposition reshape the land;",
                    "identify the types of mass wasting, their triggers, and their warning signs."
                ],
                content: [
                    ["h", "1. What are exogenic processes?"],
                    ["p", "Exogenic processes happen on or near Earth's surface. They are driven mainly by energy from the Sun (through weather and the water cycle) and by gravity. They wear down the land, while endogenic processes, driven by Earth's internal heat, build it up."],
                    ["h", "2. Weathering"],
                    ["p", "Weathering is the breaking down of rocks in place, without moving them away."],
                    ["term", "Mechanical (physical) weathering", "rock breaks into smaller pieces without changing its chemical composition."],
                    ["bullet", "Frost wedging: water in cracks freezes, expands, and widens the crack (common on cold, high mountains)."],
                    ["bullet", "Exfoliation: outer layers of rock peel off in sheets as the rock above is removed and pressure is released."],
                    ["bullet", "Abrasion: rock surfaces are worn down by particles carried by water, wind, or ice."],
                    ["bullet", "Root wedging: growing plant roots split rocks apart (a kind of biological weathering)."],
                    ["term", "Chemical weathering", "minerals react with water, oxygen, or acids and change into new substances."],
                    ["bullet", "Oxidation: iron-bearing minerals react with oxygen and water to form rust-colored iron oxides."],
                    ["bullet", "Carbonation: rainwater absorbs carbon dioxide and forms weak carbonic acid, which dissolves limestone. Over long periods this forms caves and karst landscapes, such as the limestone cave of the Puerto Princesa Subterranean River in Palawan."],
                    ["bullet", "Hydrolysis: water reacts with minerals such as feldspar and changes them into clay."],
                    ["p", "Weathering is faster in warm, wet climates such as the Philippines, in rocks with many cracks, and when more surface area is exposed (small pieces weather faster than one big block)."],
                    ["h", "3. Erosion and deposition"],
                    ["p", "Erosion is the removal and transport of weathered material by moving water, wind, waves, ice, or gravity. Deposition happens when the agent slows down and drops the sediment it carries."],
                    ["table", {
                        widths: [0.2, 0.38, 0.42],
                        labels: true,
                        rows: [
                            ["Agent", "Erosion features", "Deposition features"],
                            ["Running water", "Valleys, gullies, canyons", "Deltas, alluvial fans, floodplains"],
                            ["Wind", "Sandblasted rocks", "Sand dunes (e.g., La Paz, Ilocos Norte)"],
                            ["Waves", "Sea cliffs, sea caves, sea arches", "Beaches, sandbars, spits"],
                            ["Glaciers", "U-shaped valleys", "Moraines (piles of rock debris)"]
                        ]
                    }],
                    ["h", "4. Mass wasting"],
                    ["p", "Mass wasting is the downslope movement of rock and soil due to gravity."],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Type", "Description"],
                            ["Rockfall", "Rocks fall freely from a steep cliff or road cut."],
                            ["Slide", "A mass of rock or soil moves quickly along a slope surface (landslide)."],
                            ["Slump", "A block of soil moves down and rotates along a curved surface."],
                            ["Flow", "Water-saturated soil and debris flow like a thick liquid (mudflow, debris flow)."],
                            ["Creep", "Very slow movement, seen in tilted posts, fences, and trees."]
                        ]
                    }],
                    ["p", "Common triggers are heavy or prolonged rain, earthquakes, volcanic activity, steep slopes, removal of vegetation, and cutting slopes for roads and houses. In 2006, after days of heavy rain, a massive landslide buried the village of Guinsaugon in Southern Leyte."],
                    ["p", "Warning signs include new cracks in the ground or in walls, tilting trees and posts, sudden muddy water in streams, and rumbling sounds from the slope."],
                    ["note", "Weathering breaks rock in place, erosion carries it away, and deposition drops it somewhere else. Gravity drives all mass wasting, but water is usually the trigger."]
                ],
                questions: [
                    "What is the difference between weathering and erosion?",
                    "Why is chemical weathering faster in the Philippines than in cold, dry places?",
                    "Give one example of mechanical weathering and one example of chemical weathering.",
                    "Why does cutting down trees on a slope increase the risk of landslides?"
                ],
                answers: [
                    "Weathering breaks rock down in place; erosion removes and carries the broken material to another place.",
                    "Chemical reactions are faster at higher temperatures and need water; the Philippines is warm and receives a lot of rain.",
                    "Mechanical: frost wedging, root wedging, abrasion, or exfoliation. Chemical: oxidation (rusting), carbonation of limestone, or hydrolysis of feldspar into clay.",
                    "Tree roots hold the soil together and plants slow down runoff; without them, soil becomes loose and is easily washed or slides down the slope."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Exogenic Processes Activity\". Do it at home or in class using the safe, common materials listed. It shows three exogenic processes on a small scale. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Mechanical weathering in a jar"],
                ["term", "Materials", "6 sugar cubes (or small pieces of chalk), a plastic jar with a lid, a timer."],
                ["term", "Procedure", "Set aside 1 cube as your control. Put the other cubes in the jar, close it, and shake hard for 1 minute. Compare them with the control. Shake for 2 more minutes and compare again."],
                ["h", "Part B: Chemical weathering"],
                ["term", "Materials", "crushed eggshell (calcium carbonate, the same compound as limestone), vinegar, water, two clear glasses."],
                ["term", "Procedure", "Put equal amounts of eggshell in each glass. Add vinegar to one and plain water to the other. Observe after 10 minutes and again the next day."],
                ["h", "Part C: Erosion and plant cover"],
                ["term", "Procedure", "Fill two trays or cut plastic bottles with soil and tilt them the same way. Cover one with grass, leaves, or a piece of sod; leave the other bare. Slowly pour the same amount of water over each from a cup with small holes. Collect and compare the runoff."],
                ["table", {
                    widths: [0.24, 0.42, 0.34],
                    labels: true,
                    rows: [
                        ["Setup", "What I observed", "Process shown"],
                        ["Part A: shaken cubes", "", ""],
                        ["Part B: vinegar vs. water", "", ""],
                        ["Part C: bare vs. covered soil", "", ""]
                    ]
                }],
                ["note", "Safety: do not eat the sugar cubes after the activity, keep vinegar away from your eyes, and clean up soil and water spills right away."],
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
                ["bullet", "Part A: the cubes become rounder and smaller and leave fine grains, like rocks tumbling in a river (abrasion). The longer the shaking, the more weathering."],
                ["bullet", "Part B: bubbles of carbon dioxide form in the vinegar, and the shell slowly dissolves; nothing much happens in water. This models acidic rainwater dissolving limestone (carbonation)."],
                ["bullet", "Part C: the bare soil loses more soil and gives muddier runoff. Plant cover protects slopes from erosion and landslides."]
            ],
            quiz: [
                {
                    question: "Water seeps into a crack in a rock on a cold mountain, freezes, and widens the crack. What process is this?",
                    choices: ["Oxidation", "Frost wedging", "Carbonation", "Deposition"],
                    answer: 1,
                    explanation: "Frost wedging is mechanical weathering: water expands when it freezes and pushes the crack apart without changing the rock's composition."
                },
                {
                    question: "Which of the following is an example of chemical weathering?",
                    choices: [
                        "Tree roots growing into a crack and splitting a boulder",
                        "Wind-blown sand wearing down a rock surface",
                        "Outer sheets of granite peeling off as pressure is released",
                        "Iron-rich rock turning reddish as it reacts with oxygen and water"
                    ],
                    answer: 3,
                    explanation: "Oxidation forms new substances (iron oxides), so it is chemical. The other choices only break rock into smaller pieces, which is mechanical weathering."
                },
                {
                    question: "Which statement correctly distinguishes weathering from erosion?",
                    choices: [
                        "Weathering breaks rock down in place; erosion carries the pieces away.",
                        "Weathering only happens in cold places; erosion only happens in warm places.",
                        "Weathering moves sediment downhill; erosion breaks rock apart.",
                        "Weathering is caused by gravity alone; erosion is caused by heat inside the Earth."
                    ],
                    answer: 0,
                    explanation: "Weathering happens without movement of the material; erosion is the removal and transport of weathered material by water, wind, waves, ice, or gravity."
                },
                {
                    question: "Fence posts and coconut trees on a hillside are slowly tilting downhill over many years. Which type of mass wasting is this?",
                    choices: ["Rockfall", "Slump", "Creep", "Debris flow"],
                    answer: 2,
                    explanation: "Creep is the very slow downslope movement of soil, usually seen only through tilted posts, trees, and walls. Rockfalls, slumps, and flows are much faster."
                },
                {
                    question: "Why does cutting down the trees on a steep slope increase the risk of landslides?",
                    choices: [
                        "Without trees, the soil becomes too dry to move.",
                        "Tree roots hold the soil together and plants slow down rainwater runoff.",
                        "Cutting trees causes earthquakes on the slope.",
                        "Trees make slopes heavier, so removing them always makes the slope safer."
                    ],
                    answer: 1,
                    explanation: "Roots bind soil and vegetation reduces the force of rain and runoff. Without them, heavy rain can saturate and loosen the soil until it slides."
                }
            ]
        },
        {
            title: "Endogenic Processes",
            description: "Magmatism, plate tectonics, and earthquakes",
            term: "2nd Quarter",
            assignment: "Endogenic Processes Activity",
            handout: {
                objectives: [
                    "describe the layers of the Earth's interior;",
                    "explain how magma forms and compare intrusive and extrusive igneous activity;",
                    "describe the three types of plate boundaries and the landforms they produce;",
                    "explain how earthquakes occur and distinguish magnitude from intensity."
                ],
                content: [
                    ["h", "1. What are endogenic processes?"],
                    ["p", "Endogenic processes start inside the Earth and are driven by its internal heat, which is left over from Earth's formation and produced by radioactive decay. They include magmatism, volcanism, plate movement, folding, faulting, earthquakes, and metamorphism. They build up the land, while exogenic processes wear it down."],
                    ["h", "2. Earth's interior"],
                    ["table", {
                        widths: [0.2, 0.5, 0.3],
                        labels: true,
                        rows: [
                            ["Layer", "Description", "Depth (about)"],
                            ["Crust", "Thin, rocky outer layer: oceanic crust about 5 to 10 km thick, continental crust about 30 to 70 km", "0 to 70 km"],
                            ["Mantle", "Hot solid rock that flows very slowly", "To 2,900 km"],
                            ["Outer core", "Liquid iron and nickel; its motion produces Earth's magnetic field", "2,900 to 5,150 km"],
                            ["Inner core", "Solid iron and nickel under enormous pressure", "5,150 to 6,371 km"]
                        ]
                    }],
                    ["p", "The lithosphere (the crust plus the rigid uppermost mantle) is broken into tectonic plates that move slowly over the softer, partly molten asthenosphere."],
                    ["h", "3. Magmatism"],
                    ["term", "Magma", "molten rock below the surface; it is called lava once it reaches the surface."],
                    ["p", "Magma forms in three main ways: decompression melting (hot mantle rock rises and melts as pressure drops, as at mid-ocean ridges), flux melting (water released from a sinking plate lowers the melting point of the mantle above it, as under Philippine volcanoes), and heat transfer (hot magma melts the surrounding crust)."],
                    ["term", "Intrusive (plutonic) activity", "magma cools slowly underground, forming rocks with large crystals, such as granite and diorite."],
                    ["term", "Extrusive (volcanic) activity", "lava cools quickly at the surface, forming rocks with small crystals or glass, such as basalt, andesite, obsidian, and pumice."],
                    ["h", "4. Plate tectonics"],
                    ["p", "Alfred Wegener proposed continental drift in 1912. In the early 1960s, Harry Hess proposed seafloor spreading. Together with other evidence, these ideas led to the theory of plate tectonics."],
                    ["table", {
                        widths: [0.18, 0.2, 0.32, 0.3],
                        labels: true,
                        rows: [
                            ["Boundary", "Plate motion", "Features", "Example"],
                            ["Divergent", "Moving apart", "Mid-ocean ridges, rift valleys", "Mid-Atlantic Ridge"],
                            ["Convergent", "Moving together", "Trenches, volcanic arcs, mountains", "Philippine Trench, Himalayas"],
                            ["Transform", "Sliding past", "Faults, frequent earthquakes", "San Andreas Fault"]
                        ]
                    }],
                    ["p", "The Philippines lies between the Philippine Sea Plate and the Eurasian Plate. The Philippine Sea Plate sinks (subducts) along the Philippine Trench in the east, and the Eurasian Plate subducts along the Manila Trench in the west. Subduction produces the volcanic arcs where volcanoes such as Pinatubo, Taal, and Mayon are found."],
                    ["h", "5. Faults and earthquakes"],
                    ["term", "Fault types", "normal fault (tension; the hanging wall moves down), reverse fault (compression; the hanging wall moves up), strike-slip fault (blocks slide horizontally past each other, like the Philippine Fault Zone)."],
                    ["term", "Focus and epicenter", "the focus (hypocenter) is the point underground where the rock first breaks; the epicenter is the point on the surface directly above it."],
                    ["term", "Seismic waves", "P-waves are the fastest and travel through solids and liquids; S-waves are slower and travel only through solids; surface waves are the slowest and usually cause the most damage."],
                    ["term", "Magnitude", "the energy released at the source; one value per earthquake. Each increase of 1 in magnitude means about 32 times more energy."],
                    ["term", "Intensity", "the strength of shaking and its effects at a particular place; it is usually highest near the epicenter. PHIVOLCS uses the PHIVOLCS Earthquake Intensity Scale (PEIS), from I to X."],
                    ["note", "Endogenic processes build up the surface with mountains, volcanoes, and new crust; exogenic processes wear it down. Together they shape every landscape."]
                ],
                questions: [
                    "S-waves cannot pass through the outer core. What does this tell us about the outer core?",
                    "Why does the Philippines have many active volcanoes?",
                    "How do intrusive and extrusive igneous rocks differ, and why?",
                    "Why does one earthquake have only one magnitude but many intensity values?"
                ],
                answers: [
                    "That the outer core is liquid, because S-waves travel only through solids.",
                    "It lies along convergent boundaries where oceanic plates subduct; water released from the sinking plates causes the mantle above to melt and form magma.",
                    "Intrusive rocks cool slowly underground and have large crystals; extrusive rocks cool quickly at the surface and have small crystals or are glassy.",
                    "Magnitude measures the energy released at the source, so there is one value; intensity measures shaking at each place, which changes with distance and ground conditions."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Endogenic Processes Activity\". Do it at home or in class using safe, common materials: modeling clay (or three folded towels of different colors), a plastic knife, paper, and colored pens. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Model stress, folds, and faults"],
                ["term", "Step 1", "Stack three flat layers of clay of different colors (or three folded towels) to represent rock layers."],
                ["term", "Step 2", "Compression: push both ends toward the center. Draw what happens to the layers."],
                ["term", "Step 3", "Tension: make a new stack, cut it at an angle, and pull the two blocks apart. Draw which block drops."],
                ["term", "Step 4", "Shear: cut a new stack straight down the middle and slide the two blocks past each other horizontally. Draw the result."],
                ["table", {
                    widths: [0.22, 0.26, 0.26, 0.26],
                    labels: true,
                    rows: [
                        ["Model", "Type of stress", "Structure formed", "Plate boundary"],
                        ["Step 2", "", "", ""],
                        ["Step 3", "", "", ""],
                        ["Step 4", "", "", ""]
                    ]
                }],
                ["h", "Part B: Map the Philippines' tectonic setting"],
                ["p", "On an outline map of the Philippines, mark and label the Philippine Trench, the Manila Trench, the Philippine Fault Zone, and three active volcanoes (for example, Mayon, Taal, and Kanlaon). Then write two sentences explaining why your province does or does not lie near one of these features."],
                ["h", "Part C: Magnitude practice"],
                ["p", "Earthquake A has magnitude 5 and earthquake B has magnitude 7. About how many times more energy did B release? (Hint: about 32 times per step.)"],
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
                ["bullet", "Step 2: compression -> folds (and reverse faults) -> convergent boundary. Step 3: tension -> normal fault -> divergent boundary. Step 4: shear -> strike-slip fault -> transform boundary."],
                ["bullet", "Part B: the trenches lie offshore east and west of the islands; the Philippine Fault Zone runs from northern Luzon through the Visayas to Mindanao."],
                ["bullet", "Part C: 32 x 32 = about 1,000 times more energy."]
            ],
            quiz: [
                {
                    question: "Which layer of the Earth is liquid?",
                    choices: ["Crust", "Mantle", "Outer core", "Inner core"],
                    answer: 2,
                    explanation: "The outer core is liquid iron and nickel. Evidence: S-waves, which travel only through solids, do not pass through it."
                },
                {
                    question: "Which best explains why the Philippines has many volcanoes?",
                    choices: [
                        "Oceanic plates subduct beneath it, and water from the sinking plates helps melt the mantle above them.",
                        "It sits on a divergent mid-ocean ridge where plates move apart.",
                        "Weathering heats rocks near the surface until they melt.",
                        "It lies on a transform boundary where no magma forms."
                    ],
                    answer: 0,
                    explanation: "The Philippines is bordered by subduction zones such as the Philippine Trench and the Manila Trench. Flux melting above the sinking plates produces magma for volcanic arcs."
                },
                {
                    question: "Two blocks of crust slide horizontally past each other along a fault. What type of fault is this?",
                    choices: ["Normal fault", "Reverse fault", "Fold", "Strike-slip fault"],
                    answer: 3,
                    explanation: "In a strike-slip fault the movement is mostly horizontal. The Philippine Fault Zone is a major strike-slip fault."
                },
                {
                    question: "Earthquake B has magnitude 7 and earthquake A has magnitude 5. About how much more energy did B release?",
                    choices: ["About 2 times", "About 1,000 times", "About 64 times", "About 20 times"],
                    answer: 1,
                    explanation: "Each step of 1 in magnitude means about 32 times more energy, so two steps means about 32 x 32, or roughly 1,000 times."
                },
                {
                    question: "During the same earthquake, a town near the epicenter reported Intensity VII while a distant town reported Intensity III. Why?",
                    choices: [
                        "The earthquake had two different magnitudes.",
                        "The distant town measured the earthquake incorrectly.",
                        "Intensity measures the energy released at the focus.",
                        "Intensity describes the shaking at each place, which usually weakens with distance from the epicenter."
                    ],
                    answer: 3,
                    explanation: "An earthquake has one magnitude, but intensity varies from place to place depending on distance, depth, and ground conditions."
                }
            ]
        },
        {
            title: "Natural Hazards and Disaster Preparedness",
            description: "Geologic and hydrometeorological hazards in the Philippines",
            term: "3rd Quarter",
            assignment: "Natural Hazards and Disaster Preparedness Activity",
            handout: {
                objectives: [
                    "distinguish a hazard, a disaster, and disaster risk;",
                    "describe the main geologic and hydrometeorological hazards in the Philippines and their effects;",
                    "interpret the warning systems of PHIVOLCS and PAGASA;",
                    "plan what to do before, during, and after a disaster."
                ],
                content: [
                    ["h", "1. Key terms"],
                    ["term", "Hazard", "a natural event or condition that can cause loss of life, injury, or damage (for example, an earthquake or a typhoon)."],
                    ["term", "Disaster", "a serious disruption of a community that happens when a hazard affects exposed and vulnerable people and is more than they can cope with on their own."],
                    ["term", "Disaster risk", "the chance of loss. It increases with the hazard, the exposure of people and property, and their vulnerability, and decreases with their capacity to prepare and respond."],
                    ["p", "The Philippines is highly exposed: it lies on the Pacific Ring of Fire and in the path of Pacific tropical cyclones, with about 20 entering the Philippine Area of Responsibility (PAR) each year. Republic Act 10121, the Philippine Disaster Risk Reduction and Management Act of 2010, created the NDRRMC and local DRRM offices to lead preparedness."],
                    ["h", "2. Geologic hazards (monitored by PHIVOLCS)"],
                    ["table", {
                        widths: [0.24, 0.76],
                        labels: true,
                        rows: [
                            ["Hazard", "Description and effects"],
                            ["Ground shaking", "Damages buildings; usually strongest near the epicenter and on soft ground."],
                            ["Ground rupture", "The ground breaks and shifts along a fault line."],
                            ["Liquefaction", "Shaken, water-saturated sandy soil acts like a liquid; buildings sink or tilt."],
                            ["Tsunami", "A series of large sea waves, usually caused by an undersea earthquake."],
                            ["Lava flow", "Molten rock that moves slowly but destroys everything in its path."],
                            ["Pyroclastic flow", "A fast, extremely hot avalanche of gas, ash, and rock; the deadliest volcanic hazard."],
                            ["Ashfall", "Falling volcanic ash; harms lungs, crops, roofs, and engines."],
                            ["Lahar", "Volcanic mudflow of ash and water, often triggered by heavy rain, as around Pinatubo for years after 1991."]
                        ]
                    }],
                    ["h", "3. Hydrometeorological hazards (monitored by PAGASA)"],
                    ["term", "Tropical cyclone", "a low-pressure system with strong winds and heavy rain. PAGASA classifies them by wind speed as tropical depression, tropical storm, severe tropical storm, typhoon, or super typhoon."],
                    ["term", "Storm surge", "an abnormal rise of sea level pushed onto the coast by a cyclone's winds, as in Tacloban during Typhoon Yolanda (Haiyan) in 2013."],
                    ["term", "Flood and flash flood", "overflow of water onto normally dry land; flash floods rise within minutes to hours after intense rain."],
                    ["term", "Rain-induced landslide", "slope failure when heavy or prolonged rain saturates the soil."],
                    ["h", "4. Warning systems"],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["PAGASA signal", "Wind threat", "Wind speed (about)"],
                            ["No. 1", "Strong winds", "39 to 61 km/h"],
                            ["No. 2", "Gale-force winds", "62 to 88 km/h"],
                            ["No. 3", "Storm-force winds", "89 to 117 km/h"],
                            ["No. 4", "Typhoon-force winds", "118 to 184 km/h"],
                            ["No. 5", "Typhoon-force winds", "185 km/h or higher"]
                        ]
                    }],
                    ["p", "PAGASA also issues color-coded rainfall warnings: yellow (heavy rain; flooding possible in low-lying areas), orange (intense rain; flooding threatening), and red (torrential rain; serious flooding expected, evacuation may be needed). PHIVOLCS uses volcano alert levels from 0 (normal) to 5 (hazardous eruption in progress) and reports earthquake intensity on the PEIS from I to X."],
                    ["h", "5. Before, during, and after"],
                    ["bullet", "Before: check hazard maps (for example, HazardHunterPH or the geohazard maps of the Mines and Geosciences Bureau), prepare a go bag, agree on a family meeting place, and know your evacuation route."],
                    ["bullet", "During an earthquake: Duck, Cover, and Hold; stay away from glass and heavy objects. If you are near the coast and the shaking is strong or long, move to high ground at once."],
                    ["bullet", "During a typhoon: stay indoors, monitor PAGASA advisories, and evacuate when local officials say so."],
                    ["bullet", "After: check for injuries, expect aftershocks, avoid floodwater (it can carry leptospirosis), and rely only on official information."],
                    ["note", "Natural hazards cannot be prevented, but disasters can be reduced. Preparedness, early warnings, and following official advisories save lives."]
                ],
                questions: [
                    "A strong earthquake strikes an uninhabited island and causes no damage. Is it a disaster? Explain.",
                    "What is the difference between a lava flow and a lahar?",
                    "What does PAGASA Tropical Cyclone Wind Signal No. 2 tell residents?",
                    "List four items that should be in a family go bag."
                ],
                answers: [
                    "No. It is a hazard event, but no exposed people or property were seriously affected, so it did not become a disaster.",
                    "A lava flow is molten rock from a volcano; a lahar is a mudflow of volcanic ash and debris mixed with water, often from heavy rain.",
                    "That gale-force winds of about 62 to 88 km/h are expected, so residents should secure their homes and prepare to evacuate if advised.",
                    "Any four: drinking water, ready-to-eat food, flashlight with batteries, first aid kit, medicines, whistle, battery radio, power bank, clothes, and copies of important documents in a waterproof bag."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Natural Hazards and Disaster Preparedness Activity\". Do it at home with your family. You only need paper, a pen, and items already found in your home. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: Make a family disaster preparedness plan"],
                ["term", "Step 1", "Hazard check: list the hazards that can affect your barangay (earthquake, flood, landslide, storm surge, volcanic eruption, and so on). Use a hazard map such as HazardHunterPH or ask your barangay DRRM office."],
                ["term", "Step 2", "Fill in the hazard table below for at least three hazards."],
                ["term", "Step 3", "Family plan: write down a meeting place near home, a second meeting place outside your area, emergency hotlines, and the route to the nearest evacuation center."],
                ["term", "Step 4", "Go bag: check which items you already have and list what is missing (water, ready-to-eat food, flashlight, first aid kit, medicines, whistle, radio, power bank, clothes, copies of documents in a plastic bag)."],
                ["term", "Step 5", "Practice a Duck, Cover, and Hold drill with your family, then walk your evacuation route together."],
                ["table", {
                    widths: [0.24, 0.38, 0.38],
                    labels: true,
                    rows: [
                        ["Hazard", "Possible effect on our home", "What we will do"],
                        ["Example: flood", "Water enters the ground floor", "Move valuables up; evacuate early"],
                        ["", "", ""],
                        ["", "", ""]
                    ]
                }],
                ["h", "Before you submit, check that"],
                ["bullet", "Each hazard in your table is matched with a realistic effect and a specific action."],
                ["bullet", "Your plan names who to contact and where to meet if family members are separated."],
                ["bullet", "Your go bag covers water, food, light, first aid, communication, and documents."],
                ["note", "Keep your plan where everyone can see it, and update it every year or when your family situation changes."],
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
            quiz: [
                {
                    question: "PAGASA raises Tropical Cyclone Wind Signal No. 3 over your province. What does this mean?",
                    choices: [
                        "Strong winds of about 39 to 61 km/h are expected.",
                        "The cyclone has passed and it is safe to go outside.",
                        "Storm-force winds of about 89 to 117 km/h are expected.",
                        "A tsunami is expected to reach the coast."
                    ],
                    answer: 2,
                    explanation: "Signal No. 3 warns of storm-force winds of about 89 to 117 km/h. Signal No. 1 is for strong winds of about 39 to 61 km/h."
                },
                {
                    question: "After the 1991 Pinatubo eruption, heavy rains turned loose ash deposits into mudflows that buried towns for years afterward. What are these mudflows called?",
                    choices: ["Pyroclastic flows", "Lahars", "Lava flows", "Storm surges"],
                    answer: 1,
                    explanation: "Lahars are mudflows of volcanic ash and debris mixed with water. They can occur long after an eruption whenever heavy rain falls on loose deposits."
                },
                {
                    question: "A strong earthquake strikes a remote, uninhabited island and damages nothing. Which statement is correct?",
                    choices: [
                        "It is a disaster because every earthquake is a disaster.",
                        "It is not a hazard because no one felt it.",
                        "It is a disaster because the magnitude was high.",
                        "It is a hazard event but not a disaster, because no exposed people or property were seriously affected."
                    ],
                    answer: 3,
                    explanation: "A hazard becomes a disaster only when it seriously disrupts an exposed, vulnerable community. Risk depends on hazard, exposure, and vulnerability."
                },
                {
                    question: "You are at the beach, feel strong shaking, and see the sea suddenly pull back from the shore. What should you do?",
                    choices: [
                        "Move to high ground or inland immediately, without waiting for an official warning.",
                        "Walk out onto the exposed seabed to collect fish and shells.",
                        "Stay on the beach until the water returns, then decide.",
                        "Go into the water and swim away from the shore."
                    ],
                    answer: 0,
                    explanation: "Strong shaking near the coast and a sudden retreat of the sea are natural warning signs of a tsunami. The first wave can arrive within minutes."
                },
                {
                    question: "You are inside a classroom when strong shaking starts. What is the safest immediate action?",
                    choices: [
                        "Run down the stairs and out of the building while it is shaking.",
                        "Stand next to the windows to see what is happening.",
                        "Duck, Cover, and Hold under a sturdy table until the shaking stops.",
                        "Take the elevator to the ground floor."
                    ],
                    answer: 2,
                    explanation: "Most injuries come from falling objects and people moving during shaking. Take cover under a sturdy table, then evacuate calmly after the shaking stops."
                }
            ]
        },
        {
            title: "Life Processes",
            description: "Cells, organisms, ecosystems, and biodiversity",
            term: "3rd Quarter",
            assignment: "Ecosystem Investigation",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your graded class assignment, \"Ecosystem Investigation\". Complete the fieldwork and submit your report in the Assignments tab."],
                ["h", "Task: Investigate a small ecosystem"],
                ["p", "Study a small area of your schoolyard, backyard, garden, or a vacant lot (ask permission first) for 20 to 30 minutes."],
                ["term", "Step 1", "Mark a 1 m x 1 m square (quadrat) with string and four sticks. Record the date, time, weather, and location."],
                ["term", "Step 2", "List every living thing you find in or visiting the quadrat (plants, insects, worms, snails, fungi, birds) and count each kind. Record non-living factors too: sunlight or shade, soil moisture, and air temperature if you have a thermometer."],
                ["term", "Step 3", "Classify each organism as a producer, consumer (herbivore, carnivore, or omnivore), or decomposer."],
                ["term", "Step 4", "Draw a food web with at least two food chains. Arrows must point from the organism eaten to the organism that eats it (the direction of energy flow)."],
                ["term", "Step 5", "Draw an energy pyramid for one food chain using the 10% rule, starting with 10,000 kJ at the producer level."],
                ["term", "Step 6", "Identify one threat to biodiversity in or near your area and propose one realistic action to reduce it."],
                ["table", {
                    widths: [0.4, 0.2, 0.4],
                    labels: true,
                    rows: [
                        ["Organism", "Number", "Role"],
                        ["Example: grass", "about 200 blades", "Producer"],
                        ["Example: ant", "15", "Consumer (omnivore)"],
                        ["Example: mushroom", "2", "Decomposer"]
                    ]
                }],
                ["h", "How your report is checked (25 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["Complete field data (organisms, counts, non-living factors)", "6"],
                        ["Correct classification of roles", "5"],
                        ["Food web with correct arrows", "5"],
                        ["Energy pyramid with correct values", "4"],
                        ["Threat and proposed action", "5"]
                    ]
                }],
                ["note", "Observe without harming or removing organisms; use photos or drawings instead. Wear gloves, do not touch unknown plants or insects, and wash your hands afterward."]
            ],
            quiz: [
                {
                    question: "Which list shows the levels of organization from smallest to largest?",
                    choices: [
                        "Tissue, cell, organ, organism, organ system",
                        "Organ, tissue, cell, organ system, organism",
                        "Cell, organ, tissue, organism, organ system",
                        "Cell, tissue, organ, organ system, organism"
                    ],
                    answer: 3,
                    explanation: "Cells form tissues, tissues form organs, organs work together in organ systems, and organ systems make up an organism."
                },
                {
                    question: "Producers in a grassland capture 20,000 kJ of energy. Using the 10% rule, about how much energy reaches the secondary consumers?",
                    choices: ["2,000 kJ", "200 kJ", "10,000 kJ", "20 kJ"],
                    answer: 1,
                    explanation: "About 10% passes to each level: 20,000 kJ -> 2,000 kJ (primary consumers) -> 200 kJ (secondary consumers)."
                },
                {
                    question: "What is the main role of decomposers such as bacteria and fungi?",
                    choices: [
                        "They break down dead organisms and wastes and return nutrients to the soil.",
                        "They make food from sunlight for the whole ecosystem.",
                        "They hunt and control the number of herbivores.",
                        "They add energy to the ecosystem that the Sun cannot supply."
                    ],
                    answer: 0,
                    explanation: "Decomposers recycle nutrients so producers can use them again. Energy comes from the Sun through producers, not from decomposers."
                },
                {
                    question: "How are photosynthesis and cellular respiration related?",
                    choices: [
                        "Both happen only in animal cells.",
                        "Both produce carbon dioxide and use oxygen.",
                        "The products of photosynthesis (glucose and oxygen) are the reactants of cellular respiration.",
                        "Cellular respiration stores energy, while photosynthesis releases it."
                    ],
                    answer: 2,
                    explanation: "Photosynthesis uses CO2 and H2O to make glucose and O2; respiration uses glucose and O2 and releases CO2, H2O, and energy. They are opposite processes."
                },
                {
                    question: "All the frogs, snakes, grasses, insects, and other organisms living and interacting in a rice field make up a:",
                    choices: ["Population", "Community", "Species", "Biosphere"],
                    answer: 1,
                    explanation: "A community is all the populations of different species in one area. An ecosystem would also include non-living factors such as water and soil."
                }
            ]
        },
        {
            title: "Heredity and Genetics",
            description: "Genes, Mendelian inheritance, and DNA",
            term: "3rd Quarter",
            assignment: "Heredity and Genetics Activity",
            handout: {
                objectives: [
                    "define gene, allele, genotype, and phenotype;",
                    "use Punnett squares to predict the results of genetic crosses;",
                    "describe non-Mendelian patterns of inheritance such as incomplete dominance, codominance, and sex-linked traits;",
                    "describe the structure of DNA and how it carries genetic information."
                ],
                content: [
                    ["h", "1. Basic terms"],
                    ["term", "Gene", "a segment of DNA on a chromosome that carries the instructions for a trait, usually by coding for a protein."],
                    ["term", "Allele", "one of the different forms of a gene. For pea plant height, T (tall) and t (short) are alleles."],
                    ["term", "Dominant and recessive", "a dominant allele (capital letter) shows its trait even when only one copy is present; a recessive allele (small letter) shows only when two copies are present."],
                    ["term", "Genotype and phenotype", "the genotype is the pair of alleles (TT, Tt, tt); the phenotype is the observable trait (tall or short)."],
                    ["term", "Homozygous and heterozygous", "homozygous means two identical alleles (TT or tt); heterozygous means two different alleles (Tt)."],
                    ["h", "2. Mendel's laws"],
                    ["p", "Gregor Mendel, an Augustinian monk, studied inheritance in pea plants and published his results in 1866. His work is the basis of modern genetics."],
                    ["bullet", "Law of Dominance: in a heterozygote, the dominant allele hides the recessive one."],
                    ["bullet", "Law of Segregation: the two alleles of a gene separate when gametes form, so each gamete carries only one allele."],
                    ["bullet", "Law of Independent Assortment: genes for different traits (on different chromosomes) are inherited independently of each other."],
                    ["h", "3. Using a Punnett square"],
                    ["p", "Cross of two heterozygous tall plants (Tt x Tt). Each parent's alleles go along one side; each box is a possible offspring."],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["", "T", "t"],
                            ["T", "TT (tall)", "Tt (tall)"],
                            ["t", "Tt (tall)", "tt (short)"]
                        ]
                    }],
                    ["p", "Genotype ratio: 1 TT : 2 Tt : 1 tt. Phenotype ratio: 3 tall : 1 short. A cross of Tt x tt gives 1 Tt : 1 tt (half tall, half short). A dihybrid cross of two plants heterozygous for two traits (RrYy x RrYy) gives a 9 : 3 : 3 : 1 phenotype ratio."],
                    ["h", "4. Beyond Mendel"],
                    ["term", "Incomplete dominance", "the heterozygote shows a blend. Red four o'clock flowers x white -> all pink; pink x pink -> 1 red : 2 pink : 1 white."],
                    ["term", "Codominance", "both alleles are fully expressed, as in type AB blood or roan cattle (red and white hairs)."],
                    ["term", "Multiple alleles", "a gene with more than two alleles in the population, such as the ABO blood group (IA, IB, and i)."],
                    ["term", "Sex-linked traits", "traits from genes on the X chromosome, such as red-green color blindness and hemophilia. They are more common in males, who have only one X chromosome."],
                    ["p", "Humans have 46 chromosomes (23 pairs): 22 pairs of autosomes and one pair of sex chromosomes (XX in females, XY in males). Each child has about a 50% chance of being male or female."],
                    ["h", "5. DNA, the genetic material"],
                    ["p", "DNA is a double helix, described by James Watson and Francis Crick in 1953 using X-ray images made by Rosalind Franklin. Each strand is a chain of nucleotides (a deoxyribose sugar, a phosphate, and a nitrogen base). The bases pair A with T and G with C. The order of bases is the genetic code: DNA -> RNA -> protein. A change in the base sequence is a mutation."],
                    ["note", "A dominant allele is not necessarily better or more common; it is simply the allele that is expressed in a heterozygote."]
                ],
                questions: [
                    "In pea plants, purple flowers (P) are dominant over white (p). What offspring are expected from Pp x pp?",
                    "Two pink four o'clock flowers are crossed. What fraction of the offspring will be white?",
                    "A mother with type A blood (IAi) and a father with type B blood (IBi) have a child with type O blood. How is this possible?",
                    "One DNA strand reads ATGCCA. What is the sequence of the complementary strand?"
                ],
                answers: [
                    "1 Pp : 1 pp, so about half purple and half white.",
                    "One fourth (1 red : 2 pink : 1 white).",
                    "Each parent carries a recessive i allele. If both pass on i, the child is ii, which is type O (a 1 in 4 chance).",
                    "TACGGT."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Heredity and Genetics Activity\". You can do it at home. You need two coins, masking tape, and a pen. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Coin-toss genetics"],
                ["term", "Step 1", "Put tape on both sides of each coin. On each coin, write T (tall) on one side and t (short) on the other. Each coin is a heterozygous (Tt) parent."],
                ["term", "Step 2", "Toss both coins together 40 times. Each toss is one offspring: record the pair of letters that land face up."],
                ["term", "Step 3", "Count your TT, Tt, and tt results, then count how many offspring are tall (TT or Tt) and short (tt)."],
                ["term", "Step 4", "Compare your results with the expected numbers from the Punnett square for Tt x Tt."],
                ["table", {
                    widths: [0.25, 0.25, 0.25, 0.25],
                    labels: true,
                    rows: [
                        ["Genotype", "Tally", "Your count", "Expected (40)"],
                        ["TT", "", "", "10"],
                        ["Tt", "", "", "20"],
                        ["tt", "", "", "10"]
                    ]
                }],
                ["p", "Expected phenotypes: 30 tall and 10 short (3 : 1). Your counts will probably be close but not exact. Combine your data with classmates' data: the larger the total, the closer it usually gets to 1 : 2 : 1, because each toss is a matter of chance."],
                ["h", "Part B: Punnett square practice"],
                ["bullet", "(a) Tt x tt pea plants."],
                ["bullet", "(b) Red (RR) x white (WW) four o'clock flowers (incomplete dominance)."],
                ["bullet", "(c) A carrier mother (XBXb) and a father with normal color vision (XBY)."],
                ["bullet", "(d) A parent with type AB blood (IAIB) and a parent with type O blood (ii)."],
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
                ["bullet", "(a) 1 Tt : 1 tt -> half tall, half short. (b) All RW -> all pink."],
                ["bullet", "(c) Daughters: all have normal vision (half are carriers). Sons: half have normal vision, half are color-blind."],
                ["bullet", "(d) Half IAi (type A) and half IBi (type B); no type AB or type O children."]
            ],
            quiz: [
                {
                    question: "Two heterozygous tall pea plants (Tt) are crossed. What is the expected phenotype ratio of the offspring?",
                    choices: ["1 TT : 2 Tt : 1 tt", "3 tall : 1 short", "All tall", "1 tall : 1 short"],
                    answer: 1,
                    explanation: "The Punnett square gives TT, Tt, Tt, and tt. Three of the four have at least one T, so 3 tall : 1 short. 1 : 2 : 1 is the genotype ratio, not the phenotype ratio."
                },
                {
                    question: "A pea plant shows the recessive phenotype (short). What can you conclude about its genotype?",
                    choices: [
                        "It could be TT or Tt.",
                        "It must be heterozygous (Tt).",
                        "It must be homozygous dominant (TT).",
                        "It must be homozygous recessive (tt)."
                    ],
                    answer: 3,
                    explanation: "A recessive trait appears only when no dominant allele is present, so the plant must be tt."
                },
                {
                    question: "Red four o'clock flowers crossed with white ones produce only pink offspring. Which best explains this?",
                    choices: [
                        "Incomplete dominance: the heterozygote shows a blend of the two traits.",
                        "Codominance: both colors appear as separate patches.",
                        "Red is completely dominant over white.",
                        "The pink color is a sex-linked trait."
                    ],
                    answer: 0,
                    explanation: "In incomplete dominance neither allele fully masks the other, so RW plants are pink. In codominance, both colors would show separately, like red and white spots."
                },
                {
                    question: "Why is red-green color blindness more common in males than in females?",
                    choices: [
                        "The gene is on the Y chromosome, which only males have.",
                        "Males inherit all their genes from their mothers.",
                        "Males have only one X chromosome, so a single recessive allele on it is expressed.",
                        "The allele is dominant in males and recessive in females."
                    ],
                    answer: 2,
                    explanation: "The gene is on the X chromosome. Females (XX) need two copies of the recessive allele to be affected, but males (XY) need only one."
                },
                {
                    question: "One strand of a DNA molecule has the base sequence AGTC. What is the sequence of the complementary strand?",
                    choices: ["TCAG", "AGTC", "UCAG", "GACT"],
                    answer: 0,
                    explanation: "In DNA, A pairs with T and G pairs with C, so AGTC pairs with TCAG. Uracil (U) is found in RNA, not DNA."
                }
            ]
        },
        {
            title: "Evolution and Natural Selection",
            description: "Evidence of evolution and how species change",
            term: "3rd Quarter",
            assignment: "Evolution and Natural Selection Activity",
            handout: {
                objectives: [
                    "describe the evidence that supports the theory of evolution;",
                    "explain how natural selection leads to adaptation;",
                    "compare the ideas of Lamarck and Darwin;",
                    "explain how new species can form."
                ],
                content: [
                    ["h", "1. What is evolution?"],
                    ["p", "Evolution is the change in the inherited characteristics of populations over many generations. Individuals do not evolve during their lifetime; populations change as the frequency of their genes changes."],
                    ["h", "2. Evidence of evolution"],
                    ["term", "Fossil record", "fossils in rock layers show that living things have changed over time. Deeper layers are generally older. Transitional fossils such as Archaeopteryx (with both reptile and bird features) and Tiktaalik (between fish and four-legged animals) link major groups."],
                    ["term", "Comparative anatomy", "homologous structures, such as the human arm, bat wing, whale flipper, and cat leg, have the same basic bones but different functions, showing common ancestry. Analogous structures, such as bird wings and insect wings, have similar functions but different origins. Vestigial structures, such as the human tailbone, are reduced remnants of structures that were useful in ancestors."],
                    ["term", "Embryology", "early embryos of fish, birds, and mammals look very similar; all have a tail and pharyngeal pouches at some stage."],
                    ["term", "Molecular biology", "closely related species have more similar DNA and protein sequences. Humans and chimpanzees share about 98 to 99 percent of their DNA sequence."],
                    ["term", "Biogeography", "islands often have unique (endemic) species, like the finches of the Galapagos Islands. The Philippines has many endemic species, such as the Philippine eagle and the Philippine tarsier."],
                    ["h", "3. Lamarck vs. Darwin"],
                    ["table", {
                        widths: [0.2, 0.4, 0.4],
                        labels: true,
                        rows: [
                            ["", "Lamarck (1809)", "Darwin (1859)"],
                            ["Main idea", "Inheritance of acquired characteristics; use and disuse", "Natural selection acting on inherited variation"],
                            ["Giraffe neck", "Giraffes stretched their necks, and the longer necks were passed on.", "Giraffes born with longer necks reached more food, survived, and left more offspring."],
                            ["Status today", "Not supported: traits acquired during life are not inherited.", "Supported by evidence; the basis of modern evolutionary theory."]
                        ]
                    }],
                    ["p", "Charles Darwin published On the Origin of Species in 1859. Alfred Russel Wallace reached the idea of natural selection independently."],
                    ["h", "4. How natural selection works"],
                    ["bullet", "Overproduction: organisms produce more offspring than can survive."],
                    ["bullet", "Variation: individuals differ, mainly because of mutations and sexual reproduction."],
                    ["bullet", "Inheritance: many of these differences are passed from parents to offspring."],
                    ["bullet", "Selection: individuals with helpful traits survive and reproduce more, so those traits become more common over generations. The result is adaptation."],
                    ["p", "Examples: in industrial England, dark peppered moths became more common when soot darkened tree trunks, and less common after air pollution was reduced. Bacteria that happen to carry resistance genes survive antibiotics and multiply, which is why misusing antibiotics produces resistant bacteria."],
                    ["h", "5. How new species form"],
                    ["p", "A species is a group of organisms that can interbreed and produce fertile offspring. Speciation often begins when populations are isolated, for example on separate islands. Each population adapts to its own environment and gathers different mutations until the two can no longer interbreed. The many islands of the Philippines are one reason it has so many endemic species. Artificial selection, such as breeding dogs or crops, shows how selection can change traits over generations."],
                    ["note", "Natural selection does not create traits because an organism needs them. It acts only on variation that already exists in a population."]
                ],
                questions: [
                    "Why are the forelimbs of humans, bats, and whales considered evidence of common ancestry?",
                    "Explain how a population of insects becomes resistant to an insecticide.",
                    "Why is Lamarck's explanation of the giraffe's long neck not accepted today?",
                    "Why does the Philippines have many endemic species?"
                ],
                answers: [
                    "They are homologous: they have the same basic bone pattern despite different functions, which is best explained by inheritance from a common ancestor.",
                    "A few insects already carry genes for resistance. They survive the spraying and reproduce, so resistant insects become more common in each generation.",
                    "Traits acquired during an organism's life, such as a stretched neck, are not passed on in the genes to offspring.",
                    "Its many islands isolated populations for long periods, so they evolved separately into species found nowhere else."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Evolution and Natural Selection Activity\", for a small group in class or at home. It uses safe, common materials to simulate natural selection. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: The beak game"],
                ["term", "Materials", "\"beaks\": a spoon, a clothespin, a pair of chopsticks, and a fork; \"seeds\": a mix of monggo beans, corn kernels, and peanuts in their shells; one cup per player (the \"stomach\"); a tray or mat; a timer."],
                ["term", "Step 1", "Each player chooses a different beak. Scatter the mixed seeds on the tray."],
                ["term", "Step 2", "In 30 seconds, each \"bird\" picks up as many seeds as possible using only its beak and drops them into its cup. Count the seeds."],
                ["term", "Step 3", "The bird with the fewest seeds \"does not survive\": that player switches to the beak of the bird with the most seeds (its \"offspring\"). Return the seeds and repeat for three rounds."],
                ["term", "Step 4", "Change the environment: use only large seeds (peanuts) and play two more rounds. Record which beak types increase or disappear."],
                ["table", {
                    widths: [0.28, 0.18, 0.18, 0.18, 0.18],
                    labels: true,
                    rows: [
                        ["Beak type", "Round 1", "Round 2", "Round 3", "Round 4"],
                        ["Spoon", "", "", "", ""],
                        ["Clothespin", "", "", "", ""],
                        ["Chopsticks", "", "", "", ""],
                        ["Fork", "", "", "", ""]
                    ]
                }],
                ["h", "Reflect"],
                ["bullet", "Which part of the game represents variation?"],
                ["bullet", "Which part represents selection?"],
                ["bullet", "Why did the best beak change when the seeds changed?"],
                ["bullet", "How does this game resemble the Galapagos finches?"],
                ["note", "This is a simplified model: real changes take many generations, and no bird chooses its beak. Do not eat the seeds, and wash your hands after the game."],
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
                ["h", "Reflect: expected answers"],
                ["bullet", "Which part of the game represents variation? (The different beak types in the population.)"],
                ["bullet", "Which part represents selection? (Birds that collect less food do not survive to reproduce.)"],
                ["bullet", "Why did the best beak change when the seeds changed? (A trait is only an advantage in a particular environment.)"],
                ["bullet", "How does this game resemble the Galapagos finches? (Beak shapes in the population shifted toward the shapes best suited to the available seeds.)"]
            ],
            quiz: [
                {
                    question: "Which pair of structures are homologous?",
                    choices: [
                        "A bird's wing and a butterfly's wing",
                        "A human arm and a bat's wing",
                        "A bat's wing and a dragonfly's wing",
                        "The body shape of a shark and of a dolphin"
                    ],
                    answer: 1,
                    explanation: "The human arm and bat wing share the same basic bones inherited from a common ancestor. The other pairs look or work alike but developed independently (analogous)."
                },
                {
                    question: "Farmers spray the same insecticide for years, and it kills fewer insects each year. Which is the best explanation?",
                    choices: [
                        "The insects learned to avoid the insecticide and taught their offspring.",
                        "The insecticide changed each insect's body so that it became resistant during its life.",
                        "A few insects already had resistance genes, survived, and passed them on, so resistant insects became common.",
                        "The insects needed resistance, so they produced new mutations on purpose."
                    ],
                    answer: 2,
                    explanation: "Natural selection acts on variation that already exists. Resistant individuals survive and reproduce more, so the resistance genes increase in the population."
                },
                {
                    question: "\"A bodybuilder's children will be born with big muscles because the father exercised.\" Whose idea does this reflect, and is it supported?",
                    choices: [
                        "Lamarck's inheritance of acquired characteristics; it is not supported.",
                        "Darwin's natural selection; it is supported.",
                        "Mendel's law of dominance; it is supported.",
                        "Wallace's natural selection; it is not supported."
                    ],
                    answer: 0,
                    explanation: "Lamarck proposed that traits gained during life are passed on. We now know that muscles built by exercise do not change the genes passed to children."
                },
                {
                    question: "A population of birds is split between two distant islands for a very long time. What is the most likely result?",
                    choices: [
                        "The two groups will stay exactly the same.",
                        "The birds on both islands will become extinct.",
                        "The birds will change only if they want to adapt.",
                        "The two groups may become different species that can no longer interbreed."
                    ],
                    answer: 3,
                    explanation: "Isolated populations face different environments and gather different mutations. Over many generations they can become separate species."
                },
                {
                    question: "In natural selection, the \"fittest\" individual is the one that:",
                    choices: [
                        "is the strongest in a fight",
                        "survives and leaves the most offspring",
                        "is the largest in its population",
                        "lives the longest"
                    ],
                    answer: 1,
                    explanation: "Fitness means reproductive success: passing on more genes to the next generation. Strength, size, or a long life matter only if they lead to more offspring."
                }
            ]
        }
    ]
};
