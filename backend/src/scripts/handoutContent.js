import { subjects } from "./content/index.js";

// Sample handout text for every module topic in the example data, keyed by
// "SUBJECT_CODE:Module title". Used by seedHandout.js. The first modules of
// each subject are written out below; the rest of the course outline keeps
// its handouts with its modules in content/*.js. Plain ASCII only (the
// PDF uses the built-in Helvetica fonts).
//
// Each handout: objectives, then content blocks, then a knowledge check with
// its answer key. Content blocks:
//   ["h", heading]                  ["p", paragraph]
//   ["bullet", text]                ["term", label, explanation]
//   ["note", "Remember" box text]   ["table", { widths, labels, rows }]
// Tables: the first row is the header; `widths` are fractions of the page
// width; `labels: true` makes the first column bold.

const firstModuleHandouts = {
    // ----- Oral Communication in Context -----------------------------------

    "ORALCOM:Communication Foundations": {
        objectives: [
            "define communication and explain its nature and elements;",
            "compare the linear, interactive, and transactional models of communication;",
            "identify the functions of communication in everyday situations."
        ],
        content: [
            ["h", "1. What is communication?"],
            ["p", "Communication is the process of sharing information, ideas, and feelings between people through verbal and nonverbal means. It is a process (it happens over time), it is dynamic (it keeps changing), and it is irreversible (once a message is sent, it cannot be taken back)."],
            ["h", "2. Elements of communication"],
            ["table", {
                widths: [0.24, 0.76],
                labels: true,
                rows: [
                    ["Element", "Meaning"],
                    ["Sender / speaker", "The source of the message, who forms the idea and encodes it."],
                    ["Message", "The information, idea, or feeling being shared."],
                    ["Channel", "The medium used: face-to-face talk, phone call, chat, video."],
                    ["Receiver", "The person who decodes and interprets the message."],
                    ["Feedback", "The receiver's response, which shows whether the message was understood."],
                    ["Context", "The setting and situation: time, place, relationship, and culture."],
                    ["Barrier (noise)", "Anything that distorts the message: physical noise, jargon, emotions, or bias."]
                ]
            }],
            ["h", "3. Models of communication"],
            ["table", {
                widths: [0.28, 0.2, 0.52],
                labels: true,
                rows: [
                    ["Model", "Type", "Key idea"],
                    ["Aristotle", "Linear", "Speaker, speech, occasion, audience, and effect. Focuses on persuading an audience."],
                    ["Shannon-Weaver (1949)", "Linear", "Sender, encoder, channel, decoder, receiver. Introduced the idea of noise."],
                    ["Schramm (1954)", "Interactive", "Sender and receiver take turns and interpret messages through their field of experience."],
                    ["Barnlund (1970)", "Transactional", "People send and receive messages at the same time, shaped by shared context."]
                ]
            }],
            ["h", "4. Functions of communication"],
            ["term", "Regulation / control", "guides behavior, e.g. a teacher giving lab instructions."],
            ["term", "Social interaction", "builds relationships, e.g. greeting a new classmate."],
            ["term", "Motivation", "encourages action, e.g. a coach's pep talk before a game."],
            ["term", "Information", "gives or gets facts, e.g. announcing a change in class schedule."],
            ["term", "Emotional expression", "shares feelings, e.g. thanking a friend for their help."],
            ["note", "Communication is successful when the receiver understands the message the way the sender intended. Feedback is how you check."]
        ],
        questions: [
            "In a video call, your teacher's voice keeps cutting out. Which element of communication is this?",
            "Which model of communication first introduced the concept of noise?",
            "You ask your classmate how they feel after a long exam. What function of communication is this?",
            "Why is the transactional model a better description of a face-to-face conversation than a linear model?"
        ],
        answers: [
            "A barrier (noise), specifically physical or technical noise in the channel.",
            "The Shannon-Weaver model (1949).",
            "Emotional expression (and social interaction).",
            "In a conversation both people send and receive messages at the same time (words, facial expressions, nods), which the transactional model shows and a one-way linear model does not."
        ]
    },

    "ORALCOM:Speech Context and Styles": {
        objectives: [
            "distinguish the types of speech context;",
            "identify the five speech styles and when each is appropriate;",
            "use language that fits the speaker, audience, and situation."
        ],
        content: [
            ["h", "1. Types of speech context"],
            ["term", "Intrapersonal", "communication with oneself, e.g. thinking through a decision before answering."],
            ["term", "Interpersonal (dyad)", "communication between two people, e.g. a conversation with a friend."],
            ["term", "Interpersonal (small group)", "three or more people working on a shared goal, e.g. a group project meeting."],
            ["term", "Public", "one person speaks to a large audience, e.g. a speech at the flag ceremony."],
            ["term", "Mass communication", "messages sent through media to a large audience, e.g. TV news or a viral video."],
            ["h", "2. The five speech styles (Martin Joos)"],
            ["table", {
                widths: [0.2, 0.44, 0.36],
                labels: true,
                rows: [
                    ["Style", "Description", "Example"],
                    ["Frozen", "Fixed wording that does not change; used in ceremonies.", "The national anthem, the Panatang Makabayan."],
                    ["Formal", "Careful, organized language for important or serious events.", "A graduation speech, a State of the Nation Address."],
                    ["Consultative", "Semi-formal; used for advice or professional talk.", "A student asking a teacher about a grade."],
                    ["Casual", "Relaxed language among friends and peers; slang is common.", "Chatting with classmates at lunch."],
                    ["Intimate", "Private language between very close people.", "A conversation with family or a best friend."]
                ]
            }],
            ["h", "3. Choosing the right style"],
            ["p", "Before you speak, ask three questions: Who is my audience? What is the occasion? What is my purpose? The same message can be said in different ways. For example, asking to borrow a book:"],
            ["bullet", "Consultative: \"Ma'am, may I borrow your reference book until Friday?\""],
            ["bullet", "Casual: \"Uy, pahiram naman ng libro mo, balik ko sa Friday.\""],
            ["note", "Using the wrong style can cause misunderstanding. Speaking casually during a formal defense may seem disrespectful; speaking too formally with friends may seem distant."]
        ],
        questions: [
            "A student recites the Lord's Prayer during a school mass. What speech style is used?",
            "Your group of five meets to divide tasks for a research paper. What speech context is this?",
            "Give one situation where the consultative style is appropriate.",
            "Why should a speaker adjust their speech style to their audience?"
        ],
        answers: [
            "Frozen style: the words are fixed and do not change.",
            "Interpersonal communication, small group.",
            "Any advice or professional exchange, e.g. a patient talking with a doctor or a student consulting a guidance counselor.",
            "So the message is understood and received respectfully; the right style builds rapport and avoids misunderstanding."
        ]
    },

    "ORALCOM:Effective Speech Delivery": {
        objectives: [
            "organize a speech with a clear introduction, body, and conclusion;",
            "compare the four types of speech delivery;",
            "apply principles of voice, body language, and audience awareness."
        ],
        content: [
            ["h", "1. Organizing your speech"],
            ["term", "Introduction", "get attention (a question, story, or striking fact), state your topic, preview your main points."],
            ["term", "Body", "two to four main points, each with examples or evidence, arranged in a logical order."],
            ["term", "Conclusion", "summarize the main points and end with a memorable closing line or call to action."],
            ["h", "2. Types of speech delivery"],
            ["table", {
                widths: [0.24, 0.42, 0.34],
                labels: true,
                rows: [
                    ["Type", "How it works", "Best for"],
                    ["Manuscript", "Read word for word from a written text.", "Official statements, news reading."],
                    ["Memorized", "Text is written and memorized, then delivered without notes.", "Short speeches, oratorical contests."],
                    ["Impromptu", "Delivered with little or no preparation.", "Answering a sudden question in class."],
                    ["Extemporaneous", "Prepared and practiced, delivered from brief notes or an outline.", "Reports, presentations, most school speeches."]
                ]
            }],
            ["h", "3. Principles of effective delivery"],
            ["term", "Articulation", "pronounce words clearly and correctly."],
            ["term", "Modulation", "vary your volume, pitch, and rate to keep listeners interested."],
            ["term", "Stage presence", "stand confidently, keep good posture, and move with purpose."],
            ["term", "Facial expressions and gestures", "match them to your message; avoid distracting habits."],
            ["term", "Audience rapport", "make eye contact and connect your topic to the listeners' experience."],
            ["h", "4. Managing speech anxiety"],
            ["bullet", "Prepare well and practice out loud, ideally in front of a friend."],
            ["bullet", "Breathe slowly before you begin; pause instead of using fillers like \"uhm\"."],
            ["bullet", "Focus on your message and your audience, not on yourself."],
            ["note", "Nervousness is normal. Even experienced speakers feel it. Preparation is the best way to turn nervous energy into confident delivery."]
        ],
        questions: [
            "Your teacher suddenly asks you to share your opinion about a news story. What type of delivery is this?",
            "Which type of delivery uses brief notes and lots of practice?",
            "What is modulation, and why does it matter?",
            "Give two ways to start a speech that grab the audience's attention."
        ],
        answers: [
            "Impromptu speech.",
            "Extemporaneous speech.",
            "Modulation is varying volume, pitch, and rate; it keeps the audience interested and stresses important points.",
            "Any two: a question, a short story, a surprising fact or statistic, a quotation."
        ]
    },

    // ----- General Mathematics ---------------------------------------------

    "GENMATH:Functions and Their Graphs": {
        objectives: [
            "tell whether a relation is a function;",
            "evaluate functions, including piecewise functions;",
            "perform operations on functions, including composition."
        ],
        content: [
            ["h", "1. Relations and functions"],
            ["p", "A relation is any set of ordered pairs. A function is a relation in which each input (x) has exactly one output (y). On a graph, use the vertical line test: if any vertical line crosses the graph more than once, it is not a function."],
            ["term", "Function", "{(1, 2), (2, 4), (3, 6)}: every x has one y."],
            ["term", "Not a function", "{(1, 2), (1, 5), (3, 6)}: x = 1 has two different outputs."],
            ["h", "2. Evaluating a function"],
            ["p", "To evaluate, replace x with the given value. For f(x) = 2x^2 - 3x + 1:"],
            ["table", {
                widths: [0.2, 0.5, 0.3],
                labels: true,
                rows: [
                    ["x", "Substitution", "f(x)"],
                    ["-1", "2(-1)^2 - 3(-1) + 1 = 2 + 3 + 1", "6"],
                    ["0", "2(0)^2 - 3(0) + 1", "1"],
                    ["2", "2(2)^2 - 3(2) + 1 = 8 - 6 + 1", "3"]
                ]
            }],
            ["h", "3. Piecewise functions (real-life example)"],
            ["p", "Suppose a ride costs PHP 15 for the first 4 km and PHP 2 for each additional whole kilometer. For a trip of d km:"],
            ["bullet", "f(d) = 15, if 0 < d <= 4"],
            ["bullet", "f(d) = 15 + 2(d - 4), if d > 4"],
            ["p", "A 7 km trip costs f(7) = 15 + 2(3) = PHP 21."],
            ["h", "4. Operations on functions"],
            ["p", "Let f(x) = x + 2 and g(x) = x^2 - 1."],
            ["term", "Sum", "(f + g)(x) = (x + 2) + (x^2 - 1) = x^2 + x + 1"],
            ["term", "Product", "(f g)(x) = (x + 2)(x^2 - 1) = x^3 + 2x^2 - x - 2"],
            ["term", "Composition", "(f o g)(x) = f(g(x)) = (x^2 - 1) + 2 = x^2 + 1"],
            ["note", "In a composition, work from the inside out: (f o g)(x) means apply g first, then f. In general, f(g(x)) and g(f(x)) are not equal."]
        ],
        questions: [
            "Is {(0, 1), (1, 1), (2, 1)} a function? Explain.",
            "Evaluate h(x) = 3x - 5 at x = 4.",
            "Using f(x) = x + 2 and g(x) = x^2 - 1, find (g o f)(x).",
            "Using the ride fare function above, how much does a 10 km trip cost?"
        ],
        answers: [
            "Yes. Each x has exactly one output; different inputs may share the same output.",
            "h(4) = 3(4) - 5 = 7.",
            "g(f(x)) = (x + 2)^2 - 1 = x^2 + 4x + 3.",
            "f(10) = 15 + 2(10 - 4) = PHP 27."
        ]
    },

    "GENMATH:Rational Functions": {
        objectives: [
            "represent real-life situations using rational functions;",
            "distinguish rational functions, rational equations, and rational inequalities;",
            "find the domain, intercepts, and asymptotes of a rational function;",
            "solve rational equations and reject extraneous solutions."
        ],
        content: [
            ["h", "1. Key definitions"],
            ["term", "Rational function", "f(x) = p(x) / q(x), where p(x) and q(x) are polynomials and q(x) is not the zero polynomial."],
            ["term", "Rational equation", "an equation involving rational expressions, e.g. 2/x - 3/(2x) = 1/5."],
            ["term", "Rational inequality", "an inequality involving rational expressions, e.g. 5/(x - 3) <= 2/x."],
            ["h", "2. Real-life example"],
            ["p", "A group of friends rents a van for PHP 3,000 and splits the cost equally. If x friends go, each pays C(x) = 3000 / x pesos. With 5 friends each pays PHP 600; with 10 friends, PHP 300. The more people share, the less each pays, but the cost per person never reaches zero."],
            ["h", "3. Worked example: f(x) = (x + 1) / (x - 2)"],
            ["term", "Domain", "x - 2 cannot be 0, so the domain is all real numbers except x = 2."],
            ["term", "x-intercept", "Set the numerator to 0: x + 1 = 0, so x = -1. The point is (-1, 0)."],
            ["term", "y-intercept", "f(0) = (0 + 1) / (0 - 2) = -1/2. The point is (0, -1/2)."],
            ["term", "Vertical asymptote", "x = 2, the zero of the denominator that is not a zero of the numerator."],
            ["term", "Horizontal asymptote", "The numerator and denominator have the same degree, so y = 1/1 = 1."],
            ["table", {
                labels: true,
                rows: [
                    ["x", "-3", "-1", "0", "1", "3", "4", "5"],
                    ["f(x)", "0.4", "0", "-0.5", "-2", "4", "2.5", "2"]
                ]
            }],
            ["h", "4. Solving a rational equation: 2/x - 3/(2x) = 1/5"],
            ["term", "Find the LCD", "The least common denominator is 10x."],
            ["term", "Multiply by 10x", "20 - 15 = 2x, so 5 = 2x and x = 5/2."],
            ["term", "Check", "x = 5/2 makes no denominator zero: 2/(5/2) - 3/5 = 0.8 - 0.6 = 0.2 = 1/5."],
            ["note", "Always check your answers. A value that makes any denominator zero is an extraneous solution and must be rejected."]
        ],
        questions: [
            "Find the domain of g(x) = (x - 4) / (x^2 - 9).",
            "Find the intercepts and asymptotes of h(x) = (2x - 6) / (x + 1).",
            "Solve x / (x - 2) = 2 / (x - 2) + 3.",
            "Friends share a PHP 3,000 van rental. How many must go so that each pays at most PHP 400?"
        ],
        answers: [
            "All real numbers except x = 3 and x = -3.",
            "x-intercept (3, 0); y-intercept (0, -6); vertical asymptote x = -1; horizontal asymptote y = 2.",
            "Clearing denominators gives x = 2, which makes a denominator zero. It is extraneous: no solution.",
            "3000 / x <= 400 gives x >= 7.5, so at least 8 friends must go."
        ]
    },

    "GENMATH:Financial Mathematics": {
        objectives: [
            "compute simple and compound interest;",
            "compare interest compounded at different frequencies;",
            "find the future value of a simple annuity."
        ],
        content: [
            ["h", "1. Simple interest"],
            ["p", "Simple interest is earned only on the principal. I = Prt and F = P + I, where P is the principal, r the annual rate, and t the time in years."],
            ["term", "Example", "P = PHP 10,000 at 5% simple interest for 3 years: I = 10,000(0.05)(3) = PHP 1,500, so F = PHP 11,500."],
            ["h", "2. Compound interest"],
            ["p", "Compound interest is earned on the principal and on interest already earned. F = P(1 + r/m)^(mt), where m is the number of compounding periods per year."],
            ["p", "PHP 10,000 invested at 5% for 3 years:"],
            ["table", {
                widths: [0.3, 0.42, 0.28],
                labels: true,
                rows: [
                    ["Compounded", "Computation", "Future value"],
                    ["Simple interest", "10,000(1 + 0.05 x 3)", "PHP 11,500.00"],
                    ["Annually (m = 1)", "10,000(1.05)^3", "PHP 11,576.25"],
                    ["Quarterly (m = 4)", "10,000(1.0125)^12", "PHP 11,607.55"],
                    ["Monthly (m = 12)", "10,000(1 + 0.05/12)^36", "PHP 11,614.72"]
                ]
            }],
            ["p", "The more often interest is compounded, the larger the future value."],
            ["h", "3. Simple annuities"],
            ["p", "An annuity is a series of equal payments made at equal intervals. For an ordinary annuity (payments at the end of each period), the future value is F = R[((1 + j)^n - 1) / j], where R is the regular payment, j the interest rate per period, and n the number of payments."],
            ["term", "Example", "Save PHP 1,000 at the end of every month for 12 months at 6% compounded monthly. j = 0.06/12 = 0.005, n = 12: F = 1,000[(1.005^12 - 1) / 0.005] = PHP 12,335.56. You deposited PHP 12,000 and earned PHP 335.56 in interest."],
            ["note", "Always match the rate to the period: a 6% annual rate compounded monthly means j = 0.06 / 12 = 0.005 per month, and n counts months, not years."]
        ],
        questions: [
            "Find the simple interest on PHP 25,000 at 4% per year for 2 years.",
            "Find the future value of PHP 20,000 at 6% compounded semi-annually for 2 years.",
            "Why does monthly compounding give more than annual compounding at the same rate?",
            "In the annuity formula, what are j and n for 3 years of quarterly payments at 8% compounded quarterly?"
        ],
        answers: [
            "I = 25,000(0.04)(2) = PHP 2,000.",
            "F = 20,000(1 + 0.06/2)^4 = 20,000(1.03)^4 = PHP 22,510.18.",
            "Interest is added more often, so each new period earns interest on a larger amount.",
            "j = 0.08 / 4 = 0.02 and n = 3 x 4 = 12."
        ]
    },

    // ----- Earth and Life Science ------------------------------------------

    "ELS:Earth Systems": {
        objectives: [
            "describe the four subsystems of the Earth;",
            "identify the layers of the atmosphere and their features;",
            "explain how the subsystems interact, using local examples."
        ],
        content: [
            ["h", "1. The four subsystems"],
            ["term", "Geosphere", "the solid Earth: rocks, minerals, soil, and the Earth's interior."],
            ["term", "Hydrosphere", "all water on Earth. About 97% is salt water in the oceans; the remaining fresh water is mostly locked in ice and groundwater."],
            ["term", "Atmosphere", "the layer of gases around the Earth: about 78% nitrogen, 21% oxygen, 0.9% argon, and 0.04% carbon dioxide."],
            ["term", "Biosphere", "all living things and the places where they live."],
            ["h", "2. Layers of the atmosphere"],
            ["table", {
                widths: [0.24, 0.76],
                labels: true,
                rows: [
                    ["Layer", "Key features"],
                    ["Troposphere", "Lowest layer (up to about 12 km). All weather happens here."],
                    ["Stratosphere", "Contains the ozone layer, which absorbs harmful ultraviolet radiation."],
                    ["Mesosphere", "Coldest layer; most meteors burn up here."],
                    ["Thermosphere", "Very high temperatures; auroras form here and the International Space Station orbits here."],
                    ["Exosphere", "Outermost layer that gradually fades into space."]
                ]
            }],
            ["h", "3. How the subsystems interact"],
            ["term", "Volcanic eruption", "The 1991 Mount Pinatubo eruption (geosphere) sent ash and sulfur gases into the stratosphere (atmosphere), lowering global temperatures by about 0.5 degrees C for the next year or two."],
            ["term", "Typhoon", "Warm ocean water (hydrosphere) fuels storms in the atmosphere; heavy rain causes landslides (geosphere) and affects crops, animals, and people (biosphere)."],
            ["term", "Photosynthesis", "Plants (biosphere) take carbon dioxide from the atmosphere and water from the soil and release oxygen."],
            ["note", "A change in one subsystem always affects the others. Think of Earth as one connected system, not four separate parts."]
        ],
        questions: [
            "To which subsystem do glaciers belong?",
            "In which layer of the atmosphere does weather occur?",
            "Give one way the biosphere affects the atmosphere.",
            "Describe how a typhoon involves at least three subsystems."
        ],
        answers: [
            "The hydrosphere (frozen water; sometimes called the cryosphere).",
            "The troposphere.",
            "Plants release oxygen and absorb carbon dioxide through photosynthesis (also: respiration releases carbon dioxide).",
            "Warm ocean water (hydrosphere) powers winds and rain (atmosphere), which cause floods and landslides (geosphere) and harm crops and people (biosphere)."
        ]
    },

    "ELS:Earth Materials": {
        objectives: [
            "identify the characteristics and physical properties of minerals;",
            "classify rocks as igneous, sedimentary, or metamorphic;",
            "explain the rock cycle and the role of Earth's internal heat."
        ],
        content: [
            ["h", "1. What is a mineral?"],
            ["p", "A mineral is naturally occurring, inorganic, solid, has a definite chemical composition, and has an orderly crystal structure. Quartz and halite (rock salt) are minerals; coal and glass are not."],
            ["h", "2. Physical properties of minerals"],
            ["term", "Luster", "how the surface reflects light: metallic or non-metallic (glassy, pearly, dull)."],
            ["term", "Streak", "the color of the mineral's powder on an unglazed tile. Hematite has a reddish-brown streak."],
            ["term", "Hardness", "resistance to scratching, measured on the Mohs scale (1 to 10)."],
            ["term", "Cleavage / fracture", "whether a mineral breaks along flat planes (cleavage) or irregularly (fracture)."],
            ["table", {
                widths: [0.16, 0.34, 0.16, 0.34],
                rows: [
                    ["Hardness", "Mineral", "Hardness", "Mineral"],
                    ["1", "Talc (softest)", "6", "Orthoclase feldspar"],
                    ["2", "Gypsum", "7", "Quartz"],
                    ["3", "Calcite", "8", "Topaz"],
                    ["4", "Fluorite", "9", "Corundum"],
                    ["5", "Apatite", "10", "Diamond (hardest)"]
                ]
            }],
            ["p", "Common testing tools: fingernail (about 2.5), copper coin (about 3.5), glass or steel knife (about 5.5)."],
            ["h", "3. Types of rocks"],
            ["table", {
                widths: [0.2, 0.46, 0.34],
                labels: true,
                rows: [
                    ["Type", "How it forms", "Examples"],
                    ["Igneous", "Cooling and hardening of magma or lava.", "Granite, basalt, pumice"],
                    ["Sedimentary", "Compaction and cementation of sediments.", "Sandstone, limestone, shale"],
                    ["Metamorphic", "Existing rock changed by heat and pressure.", "Marble, slate, quartzite"]
                ]
            }],
            ["h", "4. The rock cycle and Earth's internal heat"],
            ["p", "Rocks change from one type to another through melting, cooling, weathering, erosion, and metamorphism. Earth's internal heat, left over from its formation and produced by radioactive decay, drives mantle convection, which moves tectonic plates and produces magma. The Philippines lies on the Pacific Ring of Fire, which is why it has many volcanoes and earthquakes."],
            ["note", "Color is the least reliable way to identify a mineral, because impurities can change it. Streak and hardness are more dependable."]
        ],
        questions: [
            "A mineral scratches glass but is scratched by quartz. What is its approximate hardness?",
            "Why is coal not considered a mineral?",
            "Marble forms from which sedimentary rock?",
            "What drives the movement of tectonic plates?"
        ],
        answers: [
            "About 6 (harder than 5.5, softer than 7), like feldspar.",
            "It is organic: it comes from the remains of ancient plants.",
            "Limestone.",
            "Mantle convection, powered by Earth's internal heat."
        ]
    },

    "ELS:Life Processes": {
        objectives: [
            "describe the levels of biological organization;",
            "explain how energy flows through an ecosystem;",
            "explain the importance of biodiversity and the threats to it."
        ],
        content: [
            ["h", "1. Levels of organization"],
            ["p", "Cell -> tissue -> organ -> organ system -> organism -> population -> community -> ecosystem -> biosphere."],
            ["h", "2. Life processes"],
            ["p", "All living things carry out nutrition, respiration, growth, reproduction, excretion, response to stimuli, and movement. Two key energy processes:"],
            ["term", "Photosynthesis", "6CO2 + 6H2O + light energy -> C6H12O6 + 6O2 (in chloroplasts)."],
            ["term", "Cellular respiration", "C6H12O6 + 6O2 -> 6CO2 + 6H2O + energy (ATP) (in mitochondria)."],
            ["h", "3. Energy flow in ecosystems"],
            ["p", "Producers (plants) make food; consumers eat other organisms; decomposers (bacteria, fungi) break down dead matter. Only about 10% of the energy at one level passes to the next (the 10% rule)."],
            ["table", {
                labels: true,
                rows: [
                    ["Level", "Grass", "Grasshopper", "Frog", "Snake", "Eagle"],
                    ["Energy (kJ)", "10,000", "1,000", "100", "10", "1"]
                ]
            }],
            ["h", "4. Biodiversity"],
            ["p", "Biodiversity is the variety of life at three levels: genetic, species, and ecosystem. The Philippines is one of the world's megadiverse countries, home to unique species such as the Philippine eagle and the tarsier."],
            ["p", "Main threats: habitat loss, invasive species, pollution, overharvesting, and climate change."],
            ["note", "Photosynthesis and cellular respiration are opposite processes: the products of one are the reactants of the other."]
        ],
        questions: [
            "Arrange from smallest to largest: organ, cell, organism, tissue.",
            "In the food chain above, why is there so little energy left for the eagle?",
            "What is the role of decomposers in an ecosystem?",
            "Give two threats to biodiversity in the Philippines."
        ],
        answers: [
            "Cell, tissue, organ, organism.",
            "Each level uses most of its energy for life processes and loses it as heat; only about 10% passes to the next level.",
            "They break down dead organisms and return nutrients to the soil.",
            "Any two: deforestation and habitat loss, invasive species, pollution, overfishing or poaching, climate change."
        ]
    },

    // ----- General Biology 1 -----------------------------------------------

    "GENBIO1:Course Foundations": {
        objectives: [
            "explain the postulates of the cell theory and the scientists behind it;",
            "compute the total magnification of a compound microscope;",
            "distinguish prokaryotic from eukaryotic cells."
        ],
        content: [
            ["h", "1. The cell theory"],
            ["bullet", "All living things are made of one or more cells."],
            ["bullet", "The cell is the basic unit of structure and function in living things."],
            ["bullet", "All cells come from pre-existing cells."],
            ["h", "2. Scientists who built the cell theory"],
            ["table", {
                widths: [0.32, 0.68],
                labels: true,
                rows: [
                    ["Scientist", "Contribution"],
                    ["Robert Hooke (1665)", "Observed cork and named the small compartments \"cells\"."],
                    ["Anton van Leeuwenhoek", "First to observe living cells (\"animalcules\") with his own lenses."],
                    ["Matthias Schleiden (1838)", "Concluded that all plants are made of cells."],
                    ["Theodor Schwann (1839)", "Concluded that all animals are made of cells."],
                    ["Rudolf Virchow (1855)", "Stated that all cells come from pre-existing cells."]
                ]
            }],
            ["h", "3. Using the microscope"],
            ["p", "Total magnification = eyepiece (ocular) magnification x objective magnification. With a 10x eyepiece and a 40x objective, the specimen appears 400x larger. Always start focusing with the lowest objective, and use only the fine adjustment knob at high power."],
            ["h", "4. Prokaryotic vs. eukaryotic cells"],
            ["table", {
                widths: [0.28, 0.36, 0.36],
                labels: true,
                rows: [
                    ["Feature", "Prokaryotic", "Eukaryotic"],
                    ["Nucleus", "None (DNA in nucleoid region)", "True nucleus with membrane"],
                    ["Organelles", "No membrane-bound organelles", "Has mitochondria, ER, Golgi, etc."],
                    ["Size", "Small (about 1 to 10 micrometers)", "Larger (about 10 to 100 micrometers)"],
                    ["Examples", "Bacteria, archaea", "Plants, animals, fungi, protists"]
                ]
            }],
            ["note", "Both cell types have a cell membrane, cytoplasm, ribosomes, and DNA. The key difference is the presence of a nucleus and membrane-bound organelles."]
        ],
        questions: [
            "State the three parts of the cell theory.",
            "What is the total magnification with a 10x eyepiece and a 100x oil immersion objective?",
            "Who concluded that all cells come from pre-existing cells?",
            "A cell has no nucleus but has ribosomes and a cell wall. Is it prokaryotic or eukaryotic?"
        ],
        answers: [
            "All living things are made of cells; the cell is the basic unit of life; all cells come from pre-existing cells.",
            "10 x 100 = 1000x.",
            "Rudolf Virchow.",
            "Prokaryotic (for example, a bacterium)."
        ]
    },

    "GENBIO1:Cell Structure and Function": {
        objectives: [
            "describe the structure and function of the major organelles;",
            "compare plant and animal cells;",
            "explain how organelles work together to make proteins."
        ],
        content: [
            ["h", "1. Organelles and their functions"],
            ["table", {
                widths: [0.3, 0.7],
                labels: true,
                rows: [
                    ["Organelle", "Function"],
                    ["Cell membrane", "Selectively permeable barrier; controls what enters and leaves."],
                    ["Nucleus", "Contains DNA; controls the cell's activities."],
                    ["Ribosome", "Makes proteins."],
                    ["Rough ER", "Has ribosomes; processes and transports proteins."],
                    ["Smooth ER", "Makes lipids; detoxifies harmful substances."],
                    ["Golgi apparatus", "Modifies, sorts, and packages proteins for delivery."],
                    ["Mitochondrion", "Site of cellular respiration; produces ATP."],
                    ["Chloroplast", "Site of photosynthesis (plants and algae)."],
                    ["Lysosome", "Digests worn-out parts and wastes (mainly animal cells)."],
                    ["Vacuole", "Stores water and materials; plants have a large central vacuole."],
                    ["Cell wall", "Rigid outer layer of cellulose that supports plant cells."]
                ]
            }],
            ["h", "2. Plant vs. animal cells"],
            ["bullet", "Only plant cells have a cell wall, chloroplasts, and a large central vacuole."],
            ["bullet", "Animal cells have centrioles and more lysosomes, and usually a rounder shape."],
            ["h", "3. Teamwork: making and shipping a protein"],
            ["p", "DNA in the nucleus carries the instructions -> ribosomes on the rough ER build the protein -> vesicles carry it to the Golgi apparatus -> the Golgi packages it -> vesicles carry it to the cell membrane for release. Mitochondria supply the ATP for all of these steps."],
            ["note", "A helpful analogy: the cell is like a school. The nucleus is the principal's office, mitochondria are the power plant, the Golgi is the mail room, and the cell membrane is the gate guard."]
        ],
        questions: [
            "Which organelle is called the powerhouse of the cell, and why?",
            "Name three structures found in plant cells but not in animal cells.",
            "What is the difference between rough ER and smooth ER?",
            "Trace the path of a protein from where it is made to where it leaves the cell."
        ],
        answers: [
            "The mitochondrion, because it produces ATP through cellular respiration.",
            "Cell wall, chloroplasts, large central vacuole.",
            "Rough ER has ribosomes and processes proteins; smooth ER has none and makes lipids and detoxifies.",
            "Ribosome on rough ER -> vesicle -> Golgi apparatus -> vesicle -> cell membrane."
        ]
    },

    "GENBIO1:Application and Review": {
        objectives: [
            "follow laboratory safety rules;",
            "prepare and observe a wet mount;",
            "compute the actual size of a specimen from a drawing."
        ],
        content: [
            ["h", "1. Laboratory safety"],
            ["bullet", "Wear a lab gown and closed shoes; tie back long hair."],
            ["bullet", "Never eat or drink in the laboratory."],
            ["bullet", "Carry the microscope with two hands: one on the arm, one under the base."],
            ["bullet", "Report broken glass or spills to your teacher right away."],
            ["h", "2. Preparing a wet mount (onion epidermis)"],
            ["term", "Step 1", "Place a drop of water in the center of a clean glass slide."],
            ["term", "Step 2", "Peel a thin, transparent layer from the inside of an onion scale and lay it flat in the water."],
            ["term", "Step 3", "Add a drop of iodine stain to make the nuclei easier to see."],
            ["term", "Step 4", "Lower the cover slip at an angle to avoid air bubbles."],
            ["term", "Step 5", "Observe under low power first, then switch to high power."],
            ["h", "3. Computing actual size"],
            ["p", "Actual size = image (drawing) size / magnification."],
            ["term", "Example", "A cell drawn 40 mm long under 400x magnification: actual size = 40 mm / 400 = 0.1 mm = 100 micrometers."],
            ["h", "4. Review checklist"],
            ["bullet", "Cell theory and the scientists behind it"],
            ["bullet", "Parts of the microscope and total magnification"],
            ["bullet", "Prokaryotic vs. eukaryotic cells"],
            ["bullet", "Organelles and their functions; plant vs. animal cells"],
            ["note", "Draw only what you actually see under the microscope, label the parts, and always write the magnification used."]
        ],
        questions: [
            "Why is the cover slip lowered at an angle?",
            "Why is iodine added to the onion cell sample?",
            "A drawing of a cell is 60 mm long at 300x magnification. What is the cell's actual size?",
            "Under the microscope you see a cell wall and a large central vacuole but no chloroplasts. Could it be a plant cell? Explain."
        ],
        answers: [
            "To keep air bubbles from being trapped under the cover slip.",
            "It stains the cells so the nucleus and cell wall are easier to see.",
            "60 mm / 300 = 0.2 mm = 200 micrometers.",
            "Yes. Some plant cells, such as onion bulb cells, grow underground and have no chloroplasts."
        ]
    },

    // ----- Personal Development --------------------------------------------

    "PERDEV:Knowing Oneself": {
        objectives: [
            "explain the importance of knowing oneself;",
            "use the Johari Window to reflect on self-awareness;",
            "identify personal strengths and areas for growth."
        ],
        content: [
            ["h", "1. Why know yourself?"],
            ["p", "Self-awareness is understanding your own thoughts, feelings, values, strengths, and limitations. Knowing yourself helps you make better decisions, build healthier relationships, and choose goals and careers that fit you."],
            ["term", "Self-concept", "how you see and describe yourself."],
            ["term", "Self-esteem", "how much you value and respect yourself."],
            ["term", "Real vs. ideal self", "Carl Rogers described the real self (who you are) and the ideal self (who you want to be). The closer they are, the healthier your self-concept."],
            ["h", "2. The Johari Window (Luft and Ingham, 1955)"],
            ["table", {
                widths: [0.22, 0.39, 0.39],
                labels: true,
                rows: [
                    ["", "Known to self", "Not known to self"],
                    ["Known to others", "OPEN: what you and others both know about you.", "BLIND: what others see in you but you do not."],
                    ["Not known to others", "HIDDEN: what you know but keep private.", "UNKNOWN: what no one knows yet."]
                ]
            }],
            ["p", "You grow the open area by sharing appropriately (shrinking the hidden area) and asking for honest feedback (shrinking the blind area)."],
            ["h", "3. Personal SWOT"],
            ["term", "Strengths", "What am I good at? e.g. drawing, patience, math."],
            ["term", "Weaknesses", "What do I need to improve? e.g. managing time, public speaking."],
            ["term", "Opportunities", "What can help me grow? e.g. clubs, mentors, online courses."],
            ["term", "Threats", "What could hold me back? e.g. procrastination, peer pressure."],
            ["note", "Knowing your weaknesses is not a sign of failure. It is the first step to growth."]
        ],
        questions: [
            "Your friends say you are a good leader, but you never noticed it. Which Johari quadrant is this?",
            "What is the difference between self-concept and self-esteem?",
            "How can you make your open area larger?",
            "Write one strength and one area for growth you have, with a short example."
        ],
        answers: [
            "The blind area.",
            "Self-concept is how you describe yourself; self-esteem is how much you value yourself.",
            "Share more about yourself appropriately and ask others for honest feedback.",
            "Answers will vary. Check that each item has a specific, honest example."
        ]
    },

    "PERDEV:Adolescent Development": {
        objectives: [
            "describe the physical, cognitive, social, and emotional changes in adolescence;",
            "identify the developmental tasks of adolescence;",
            "apply a step-by-step process to make responsible decisions."
        ],
        content: [
            ["h", "1. Aspects of development"],
            ["term", "Physical", "growth spurts, puberty, and changes in body shape and voice."],
            ["term", "Cognitive", "more abstract and critical thinking; thinking about the future."],
            ["term", "Social", "friends become more important; more independence from family."],
            ["term", "Emotional", "stronger and changing emotions; learning to manage them."],
            ["term", "Moral and spiritual", "forming one's own values and beliefs."],
            ["h", "2. Identity vs. role confusion (Erik Erikson)"],
            ["p", "In Erikson's theory, the main task of adolescence is building a clear sense of identity: who you are, what you value, and where you are going. Trying out roles, interests, and friendships is a normal part of this stage."],
            ["h", "3. Developmental tasks (Robert Havighurst)"],
            ["bullet", "Achieving more mature relationships with peers"],
            ["bullet", "Accepting one's physical appearance and using the body effectively"],
            ["bullet", "Achieving emotional independence from parents and other adults"],
            ["bullet", "Preparing for a career and economic independence"],
            ["bullet", "Developing a personal set of values and an ethical system"],
            ["bullet", "Desiring and achieving socially responsible behavior"],
            ["h", "4. Responsible decision-making"],
            ["table", {
                widths: [0.1, 0.32, 0.58],
                labels: true,
                rows: [
                    ["Step", "Action", "Ask yourself"],
                    ["1", "Identify the decision", "What exactly do I need to decide?"],
                    ["2", "Gather information", "What facts do I need? Who can I ask?"],
                    ["3", "List the options", "What are all my choices?"],
                    ["4", "Weigh the consequences", "What could happen with each choice, to me and others?"],
                    ["5", "Choose and act", "Which option fits my values and goals?"],
                    ["6", "Review the result", "Did it work? What would I do differently?"]
                ]
            }],
            ["note", "Feeling confused or moody sometimes is a normal part of adolescence. Talk to a trusted adult or your guidance counselor when feelings become hard to handle."]
        ],
        questions: [
            "Give one example each of a physical and a cognitive change in adolescence.",
            "According to Erikson, what is the main challenge of adolescence?",
            "Name two of Havighurst's developmental tasks of adolescence.",
            "Your friends invite you to skip class. Use the decision-making steps to decide what to do."
        ],
        answers: [
            "Physical: growth spurt or voice change. Cognitive: thinking abstractly or planning for the future.",
            "Identity vs. role confusion: developing a clear sense of who you are.",
            "Any two from the list in section 3.",
            "Answers will vary. A complete answer names the options, weighs the consequences of each, and explains the final choice."
        ]
    },

    "PERDEV:Career and Well-being": {
        objectives: [
            "set personal goals using the SMART method;",
            "relate personal interests to career options;",
            "identify healthy ways to cope with stress."
        ],
        content: [
            ["h", "1. Setting SMART goals"],
            ["term", "Specific", "clearly state what you want to achieve."],
            ["term", "Measurable", "decide how you will track progress."],
            ["term", "Achievable", "make it realistic with your time and resources."],
            ["term", "Relevant", "connect it to what matters to you."],
            ["term", "Time-bound", "set a deadline."],
            ["p", "Not SMART: \"I will study harder.\" SMART: \"I will review Math for 30 minutes every school night to raise my quarterly grade to at least 88 by March.\""],
            ["h", "2. Interests and careers (Holland's RIASEC)"],
            ["table", {
                widths: [0.22, 0.42, 0.36],
                labels: true,
                rows: [
                    ["Type", "Likes to...", "Sample careers"],
                    ["Realistic", "work with tools, machines, the outdoors", "Electrician, mechanic, engineer"],
                    ["Investigative", "analyze, research, solve problems", "Scientist, doctor, programmer"],
                    ["Artistic", "create and express ideas", "Designer, writer, musician"],
                    ["Social", "help, teach, care for others", "Teacher, nurse, counselor"],
                    ["Enterprising", "lead, persuade, sell", "Entrepreneur, manager, lawyer"],
                    ["Conventional", "organize data and follow procedures", "Accountant, bookkeeper, clerk"]
                ]
            }],
            ["h", "3. Stress and well-being"],
            ["p", "Eustress is positive stress that motivates you, such as preparing for a contest. Distress is negative stress that harms your health and performance."],
            ["bullet", "Healthy coping: enough sleep, exercise, planning your time, talking to someone you trust."],
            ["bullet", "Unhealthy coping: skipping meals, isolating yourself, cramming, risky behavior."],
            ["note", "Well-being includes physical, mental, emotional, and social health. Taking care of one supports the others."]
        ],
        questions: [
            "Rewrite \"I want to be healthier\" as a SMART goal.",
            "A student enjoys fixing gadgets and working with their hands. Which RIASEC type fits, and what is one possible career?",
            "What is the difference between eustress and distress?",
            "Give two healthy ways to cope with exam stress."
        ],
        answers: [
            "Example: \"I will walk for 30 minutes at least four days a week for the next two months.\"",
            "Realistic; for example, electronics technician, electrician, or mechanic.",
            "Eustress motivates and helps performance; distress harms health and performance.",
            "Any two: make a study schedule, sleep well, exercise, take short breaks, talk to a friend or counselor."
        ]
    },

    // ----- Pre-Calculus ----------------------------------------------------

    "PRECAL:Course Foundations": {
        objectives: [
            "use the distance and midpoint formulas;",
            "find the slope of a line through two points;",
            "write the equation of a line and identify parallel and perpendicular lines."
        ],
        content: [
            ["h", "1. Key formulas"],
            ["term", "Distance", "d = sqrt((x2 - x1)^2 + (y2 - y1)^2)"],
            ["term", "Midpoint", "M = ((x1 + x2) / 2, (y1 + y2) / 2)"],
            ["term", "Slope", "m = (y2 - y1) / (x2 - x1)"],
            ["h", "2. Worked example: A(1, 2) and B(4, 6)"],
            ["term", "Distance", "d = sqrt((4 - 1)^2 + (6 - 2)^2) = sqrt(9 + 16) = sqrt(25) = 5"],
            ["term", "Midpoint", "M = ((1 + 4) / 2, (2 + 6) / 2) = (2.5, 4)"],
            ["term", "Slope", "m = (6 - 2) / (4 - 1) = 4/3"],
            ["h", "3. Equations of a line"],
            ["table", {
                widths: [0.3, 0.3, 0.4],
                labels: true,
                rows: [
                    ["Form", "Equation", "Use when you know..."],
                    ["Slope-intercept", "y = mx + b", "the slope and the y-intercept"],
                    ["Point-slope", "y - y1 = m(x - x1)", "the slope and one point"],
                    ["General form", "Ax + By + C = 0", "(a standard way to write any line)"]
                ]
            }],
            ["p", "Example: the line through (1, 2) with slope 3 is y - 2 = 3(x - 1), or y = 3x - 1."],
            ["h", "4. Parallel and perpendicular lines"],
            ["bullet", "Parallel lines have equal slopes: y = 2x + 1 and y = 2x - 5."],
            ["bullet", "Perpendicular lines have slopes that are negative reciprocals: m = 2 and m = -1/2."],
            ["note", "Analytic geometry connects algebra and geometry: every line, circle, and conic can be described by an equation. This is the foundation for conic sections."]
        ],
        questions: [
            "Find the distance between (-2, 3) and (4, -5).",
            "Find the midpoint of the segment joining (-2, 3) and (4, -5).",
            "Find the slope of the line through (-2, 3) and (4, -5).",
            "Write the equation of the line through (0, 4) perpendicular to y = 2x + 1."
        ],
        answers: [
            "d = sqrt(6^2 + (-8)^2) = sqrt(100) = 10.",
            "M = (1, -1).",
            "m = (-5 - 3) / (4 - (-2)) = -8/6 = -4/3.",
            "The slope is -1/2, so y = -(1/2)x + 4."
        ]
    },

    "PRECAL:Conic Sections": {
        objectives: [
            "identify the four conic sections from their equations;",
            "find the key parts of circles, parabolas, ellipses, and hyperbolas;",
            "convert a general equation to standard form by completing the square."
        ],
        content: [
            ["h", "1. Standard forms (center or vertex at the origin)"],
            ["table", {
                widths: [0.18, 0.32, 0.5],
                labels: true,
                rows: [
                    ["Conic", "Standard form", "Key parts"],
                    ["Circle", "x^2 + y^2 = r^2", "Center (0, 0), radius r"],
                    ["Parabola", "y^2 = 4px", "Vertex (0, 0), focus (p, 0), directrix x = -p"],
                    ["Ellipse", "x^2/a^2 + y^2/b^2 = 1", "a > b; foci (+-c, 0) where c^2 = a^2 - b^2"],
                    ["Hyperbola", "x^2/a^2 - y^2/b^2 = 1", "Foci (+-c, 0) where c^2 = a^2 + b^2; asymptotes y = +-(b/a)x"]
                ]
            }],
            ["p", "For a center at (h, k), replace x with (x - h) and y with (y - k)."],
            ["h", "2. Worked examples"],
            ["term", "Circle", "x^2 + y^2 - 6x + 4y - 12 = 0. Complete the square: (x^2 - 6x + 9) + (y^2 + 4y + 4) = 12 + 9 + 4, so (x - 3)^2 + (y + 2)^2 = 25. Center (3, -2), radius 5."],
            ["term", "Parabola", "y^2 = 8x: 4p = 8, so p = 2. Focus (2, 0), directrix x = -2; opens to the right."],
            ["term", "Ellipse", "x^2/25 + y^2/9 = 1: a = 5, b = 3, c = sqrt(25 - 9) = 4. Foci (+-4, 0)."],
            ["term", "Hyperbola", "x^2/16 - y^2/9 = 1: a = 4, b = 3, c = sqrt(16 + 9) = 5. Foci (+-5, 0); asymptotes y = +-(3/4)x."],
            ["h", "3. Identifying a conic from Ax^2 + Cy^2 + Dx + Ey + F = 0"],
            ["bullet", "A = C: circle"],
            ["bullet", "A and C have the same sign (but A is not equal to C): ellipse"],
            ["bullet", "A and C have opposite signs: hyperbola"],
            ["bullet", "A = 0 or C = 0 (only one squared term): parabola"],
            ["note", "When completing the square, whatever you add to one side of the equation, add to the other side too."]
        ],
        questions: [
            "Write the equation of the circle with center (-1, 4) and radius 3.",
            "Find a, b, and c for 4x^2 + 9y^2 = 36.",
            "For x^2 = -12y, find p, the focus, the directrix, and the direction of opening.",
            "Identify the conic: 3x^2 - 5y^2 + 6x - 2 = 0."
        ],
        answers: [
            "(x + 1)^2 + (y - 4)^2 = 9.",
            "Divide by 36: x^2/9 + y^2/4 = 1, so a = 3, b = 2, c = sqrt(5).",
            "4p = -12, p = -3. Focus (0, -3), directrix y = 3, opens downward.",
            "Hyperbola, since A and C have opposite signs."
        ]
    },

    "PRECAL:Application and Review": {
        objectives: [
            "apply conic sections to real-life problems;",
            "solve performance-task style problems step by step;",
            "review the key ideas of analytic geometry and conic sections."
        ],
        content: [
            ["h", "1. Conics in real life"],
            ["term", "Parabola", "satellite dishes and car headlights: signals or light at the focus reflect in parallel lines."],
            ["term", "Ellipse", "planet orbits, with the Sun at one focus; whispering galleries."],
            ["term", "Hyperbola", "cooling towers of power plants; some navigation systems."],
            ["term", "Circle", "wheels, gears, and the range of a cell tower's signal."],
            ["h", "2. Worked problem: satellite dish"],
            ["p", "A parabolic dish is 60 cm wide and 10 cm deep. Where should the receiver be placed?"],
            ["term", "Set up", "Put the vertex at (0, 0), opening upward: x^2 = 4py. The rim passes through (30, 10)."],
            ["term", "Solve", "30^2 = 4p(10), so 900 = 40p and p = 22.5."],
            ["term", "Answer", "Place the receiver at the focus, 22.5 cm above the center of the dish."],
            ["h", "3. Worked problem: whispering gallery"],
            ["p", "An elliptical room is 20 m long and 8 m wide. Where should two people stand to hear each other whisper?"],
            ["term", "Solve", "a = 10, b = 4, c = sqrt(100 - 16) = sqrt(84), about 9.17 m."],
            ["term", "Answer", "Stand at the foci: about 9.17 m from the center, along the long axis."],
            ["h", "4. Review checklist"],
            ["bullet", "Distance, midpoint, and slope formulas"],
            ["bullet", "Standard forms and key parts of each conic"],
            ["bullet", "Completing the square to find the center or vertex"],
            ["bullet", "Identifying a conic from its general equation"],
            ["note", "In word problems, draw a diagram first and place the vertex or center at the origin. It makes the equation much simpler."]
        ],
        questions: [
            "A parabolic headlight is 16 cm wide and 4 cm deep. How far from the vertex is the bulb?",
            "An ellipse has a = 13 and b = 5. How far from the center are the foci?",
            "Why is a satellite receiver placed at the focus of the dish?",
            "Identify the conic: x^2 + y^2 - 4x = 0, then find its center and radius."
        ],
        answers: [
            "x^2 = 4py through (8, 4): 64 = 16p, so p = 4 cm from the vertex.",
            "c = sqrt(169 - 25) = sqrt(144) = 12 units.",
            "Signals arriving parallel to the axis all reflect off the dish to the focus.",
            "Circle: (x - 2)^2 + y^2 = 4, center (2, 0), radius 2."
        ]
    }
};

export const handouts = {
    ...firstModuleHandouts,
    ...Object.fromEntries(
        subjects.flatMap(({ code, modules }) =>
            modules.filter((module) => module.handout).map((module) => [`${code}:${module.title}`, module.handout])
        )
    )
};
