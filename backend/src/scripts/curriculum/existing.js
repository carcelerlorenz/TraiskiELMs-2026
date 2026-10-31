// Subjects whose classes already have modules (from the example course
// outline in ../content/, written for the subject each class had before the
// strengthened curriculum). The modules and their handout text stay; only
// the handout PDFs are made again under the subject's current name, and each
// term gets five pre-made assignments.
//   handoutsFrom   the code the handout text is keyed by in handoutContent.js
//   assignments    { "<module title>": [assignment, ...] }, five per term

export default [
    {
        code: "EFFCOM",
        handoutsFrom: "ORALCOM",
        assignments: {
            "Communication Foundations": [
                { title: "Communication Process Diagram", rubric: [["All elements correctly labeled", 8], ["Accurate example from daily life", 8], ["Neat, clear diagram", 4]], instructions: "Draw a diagram of the communication process for a real conversation you had this week (for example asking a teacher about a deadline). Label the sender, message, channel, receiver, feedback, noise, and context, and explain each in one sentence." },
                { title: "Communication Models Comparison", rubric: [["Linear, interactive, and transactional models explained correctly", 12], ["One original example for each", 6], ["Organization", 2]], instructions: "Make a table comparing the linear, interactive, and transactional models of communication: who developed a well-known version of each, how it works, and its strengths and limits. Give an original example of a situation that fits each model." }
            ],
            "Communication Breakdown and Intercultural Communication": [
                { title: "Communication Breakdown Case Analysis", rubric: [["Three cases described clearly", 6], ["Barriers correctly identified", 8], ["Practical solutions", 6]], instructions: "Describe three situations where communication broke down (from experience, the news, or a film; do not name private persons). For each, identify the barrier (physical, psychological, semantic, cultural, or technical) and explain how it could have been avoided." },
                { title: "Intercultural Communication Interview", rubric: [["Interview with at least eight questions", 8], ["Analysis of cultural differences in communication", 8], ["Reflection", 4]], instructions: "With permission, interview someone from a different region, ethnic group, or country about how people in their culture greet, show respect, disagree, and use gestures. Write up the interview and analyze the differences and similarities with your own culture." }
            ],
            "Speech Context and Styles": [
                { title: "Speech Styles Script", rubric: [["Five scenes, one per speech style", 10], ["Appropriate language and context for each", 7], ["Labels and explanations", 3]], instructions: "Write five short dialogues, one for each of Martin Joos's speech styles: intimate, casual, consultative, formal, and frozen. For each, describe the setting and speakers and explain why that style fits." }
            ],
            "Speech Acts": [
                { title: "Speech Acts Identification", rubric: [["Locutionary, illocutionary, and perlocutionary acts identified for five utterances", 10], ["Searle's classification applied correctly", 6], ["Clear explanations", 4]], instructions: "Collect five utterances from conversations, films, or advertisements. For each, identify the locutionary, illocutionary, and perlocutionary act, and classify the illocutionary act using Searle's types (assertive, directive, commissive, expressive, declaration)." },
                { title: "Speech Acts in Advertisements", rubric: [["Three advertisements analyzed", 9], ["Correct identification of speech acts", 7], ["Insight into how they persuade", 4]], instructions: "Analyze three advertisements (TV, radio, or online). Transcribe the main lines, identify the speech acts used, and explain how they try to make viewers act." }
            ],
            "Communicative Strategies": [
                { title: "Communicative Strategies in a Conversation", rubric: [["Conversation transcript of at least one page", 6], ["Seven strategies correctly identified", 10], ["Effectiveness evaluated", 4]], instructions: "Record (with permission) or write a realistic conversation of at least one page among three people planning a group project. Mark where each communicative strategy appears: nomination, restriction, turn-taking, topic control, topic shifting, repair, and termination. Evaluate how well each was used." },
                { title: "Panel Discussion Plan", rubric: [["Topic, roles, and guide questions", 8], ["Planned use of strategies by the moderator", 8], ["Clear format", 4]], instructions: "Plan a 10-minute panel discussion on a school issue. Write the topic, the roles (moderator and three panelists), the guide questions, and notes on how the moderator will use nomination, turn-taking, topic control, and termination." }
            ],
            "Types of Speeches": [
                { title: "Speech Types Matrix", rubric: [["Speeches by purpose and by delivery explained correctly", 12], ["One real example of each", 8]], instructions: "Make a matrix explaining speeches according to purpose (informative, persuasive, entertainment) and according to delivery (reading from a manuscript, memorized, impromptu, extemporaneous). Give one real example of each, such as a news report or a valedictory address, and explain why it fits." }
            ],
            "Principles of Speech Writing": [
                { title: "Audience Analysis for a Speech", rubric: [["Demographic and situational analysis", 10], ["How the analysis shapes the speech", 6], ["Clarity", 4]], instructions: "For a speech you will give to Grade 7 students about adjusting to high school, analyze your audience: age, interests, knowledge, attitudes, and the setting and time. Explain how each finding affects your topic, language, examples, and length." },
                { title: "Informative or Persuasive Speech Outline", rubric: [["Clear purpose and thesis", 5], ["Logical outline with introduction, body, and conclusion", 10], ["Supporting details and sources", 5]], instructions: "Choose a topic for a three-minute informative or persuasive speech. Write the general purpose, specific purpose, and thesis, then a full outline: an attention-getting introduction, three main points with supporting details, and a conclusion. Cite your sources." },
                { title: "Speech Manuscript Draft", rubric: [["Complete manuscript following the outline", 10], ["Language suited to the audience", 6], ["Grammar and citations", 4]], instructions: "Write the full manuscript of your speech (about 400 to 500 words) from your outline. Use language suited to your audience and include transitions between points." }
            ],
            "Effective Speech Delivery": [
                { title: "Delivery Self-Evaluation", rubric: [["Practice recorded with notes on each delivery aspect", 10], ["Honest self-rating with evidence", 6], ["Improvement plan", 4]], instructions: "Practice your speech at least three times in front of a mirror or a family member. After each, rate yourself on articulation, modulation, stage presence, facial expressions and gestures, and audience rapport, with notes. Submit the ratings and a plan to improve; photos of a practice session are welcome." },
                { title: "Speech Delivery Peer Feedback Report", rubric: [["Feedback from two listeners recorded", 8], ["Revisions made based on the feedback", 8], ["Reflection", 4]], instructions: "Deliver your speech to two listeners (classmates or family) and ask each to fill in a feedback form you make on delivery and content. Submit the completed forms, a list of the changes you made because of them, and a short reflection." }
            ]
        }
    },
    {
        code: "GENMATH",
        handoutsFrom: "GENMATH",
        assignments: {
            "Functions and Their Graphs": [
                { title: "Functions in Real Life", rubric: [["Five correct real-life functions with rules", 10], ["Tables of values and graphs", 6], ["Domain and range stated", 4]], instructions: "Write five functions that model real situations (for example the cost of load per peso, a jeepney fare by distance, a taxi meter). For each, give the rule, a table of at least five values, a graph, and the domain and range in context." },
                { title: "Piecewise Functions Problem Set", rubric: [["Correct piecewise rules for four situations", 10], ["Correct evaluations", 6], ["Graphs", 4]], instructions: "Write piecewise functions for four situations with different rates (for example electricity billing tiers, parking fees, internet data packages, or delivery fees by weight; values may be hypothetical). Evaluate each at three inputs and graph each one." }
            ],
            "Rational Functions": [
                { title: "Rational Equations and Inequalities", rubric: [["Five equations solved with extraneous roots checked", 10], ["Five inequalities solved with sign charts", 10]], instructions: "Solve five rational equations and five rational inequalities. Check every answer for extraneous solutions, and use a sign chart or number line for the inequalities. Show all steps." },
                { title: "Rational Function Graph Analysis", rubric: [["Correct intercepts and asymptotes for three functions", 12], ["Accurate graphs", 8]], instructions: "For three rational functions of your own design (of the form (ax + b)/(cx + d)), find the domain, intercepts, and vertical and horizontal asymptotes, make a table of values, and sketch each graph on graphing paper." }
            ],
            "Inverse Functions": [
                { title: "Inverse Functions Practice", rubric: [["One-to-one test applied correctly", 5], ["Correct inverses for six functions", 10], ["Verification by composition", 5]], instructions: "Test six functions for being one-to-one, find the inverse of each one-to-one function, and verify each inverse by showing f(f^-1(x)) = x. Include at least two linear, two rational, and one function with a restricted domain." }
            ],
            "Exponential and Logarithmic Functions": [
                { title: "Exponential Growth and Decay Problems", rubric: [["Correct models for five situations", 10], ["Correct computations", 10]], instructions: "Solve five real-life problems: population growth, bacteria growth, radioactive half-life, depreciation, and compound growth of savings. Write the exponential model for each and compute the requested values." },
                { title: "Laws of Logarithms Worksheet", rubric: [["Correct expansions and condensations", 8], ["Correct solutions of logarithmic and exponential equations", 8], ["Extraneous solutions rejected", 4]], instructions: "Expand five logarithmic expressions, condense five, and solve five exponential and five logarithmic equations. Check each logarithmic solution and reject any that are extraneous." }
            ],
            "Financial Mathematics": [
                { title: "Simple and Compound Interest Comparison", rubric: [["Correct simple interest computations", 6], ["Correct compound interest computations", 10], ["Comparison and conclusion", 4]], instructions: "Choose an amount to save (for example PHP 10,000). Compute the future value after 1, 3, and 5 years at 5% simple interest and at 5% compounded annually, quarterly, and monthly. Present the results in a table and explain which grows fastest and why." },
                { title: "Annuity and Savings Plan", rubric: [["Correct future value of an annuity", 10], ["Realistic savings plan", 6], ["Clear explanation", 4]], instructions: "Plan to save a fixed amount every month for a goal (for example a laptop or college fees). Use the future value formula of a simple annuity to compute how much you will have at a stated interest rate after the chosen period, and adjust the monthly amount to reach your goal." }
            ],
            "Stocks, Bonds, and Loans": [
                { title: "Loan Amortization Computation", rubric: [["Correct amortization payment", 10], ["Correct total payment and interest", 6], ["Interpretation", 4]], instructions: "For a hypothetical loan (for example PHP 50,000 at 12% a year compounded monthly for 2 years), compute the monthly amortization, the total amount paid, and the total interest. Compare with a shorter term and explain which you would choose." }
            ],
            "Propositions and Logical Connectives": [
                { title: "Propositions and Connectives Exercises", rubric: [["Propositions correctly identified", 5], ["Correct symbolic translations of ten statements", 10], ["Correct truth values", 5]], instructions: "Identify which of ten sentences are propositions. Then translate ten compound statements from everyday life into symbols using negation, conjunction, disjunction, conditional, and biconditional, and give the truth value of each when the simple propositions' truth values are given." },
                { title: "Conditional Statements in Everyday Life", rubric: [["Five conditionals with converse, inverse, and contrapositive", 15], ["Correct truth values", 5]], instructions: "Write five conditional statements from school rules, advertisements, or sayings. For each, write the converse, inverse, and contrapositive, and say which of them are logically equivalent to the original." },
                { title: "Logic Puzzle Set", rubric: [["Five puzzles solved with reasoning shown", 15], ["Clear explanations", 5]], instructions: "Solve five logic puzzles (knights-and-knaves or grid puzzles) given by your teacher or from a reliable puzzle book, writing out the reasoning for each step in terms of propositions and connectives." }
            ],
            "Truth Tables and Valid Arguments": [
                { title: "Truth Tables Practice", rubric: [["Correct truth tables for six compound propositions", 12], ["Tautologies and contradictions identified", 8]], instructions: "Construct complete truth tables for six compound propositions, including at least two with three simple propositions. Identify which are tautologies, contradictions, or neither." },
                { title: "Validity of Arguments", rubric: [["Arguments written in symbolic form", 6], ["Validity tested correctly for six arguments", 10], ["Rules of inference or fallacies named", 4]], instructions: "Test the validity of six arguments using truth tables or rules of inference. Include modus ponens, modus tollens, hypothetical syllogism, and at least two fallacies (affirming the consequent, denying the antecedent), and name the rule or fallacy for each." }
            ]
        }
    },
    {
        code: "GENSCI",
        handoutsFrom: "ELS",
        assignments: {
            "Earth Systems": [
                { title: "Earth Subsystems Interaction Map", rubric: [["All four subsystems correctly described", 8], ["At least six interactions explained", 8], ["Clear map", 4]], instructions: "Make a concept map showing how the atmosphere, hydrosphere, geosphere, and biosphere interact in your community (for example rain eroding soil, plants releasing oxygen). Explain at least six interactions." },
                { title: "Layers of the Atmosphere Model", rubric: [["All five layers in the correct order", 8], ["Correct features of each layer", 8], ["Labels and neatness", 4]], instructions: "Make a labeled model or poster of the layers of the atmosphere: troposphere, stratosphere, mesosphere, thermosphere, and exosphere. For each, give its approximate height, a key feature, and one thing found or happening there (weather, ozone layer, meteors burning up, auroras, satellites)." }
            ],
            "Earth Materials": [
                { title: "Rock Collection and Classification", rubric: [["Five rocks collected and photographed", 6], ["Correct classification as igneous, sedimentary, or metamorphic", 10], ["Description of properties", 4]], instructions: "Collect five rock samples around your area (safely, and without taking from protected places). Photograph each, describe its color, texture, and grain size, and classify it as igneous, sedimentary, or metamorphic with your reasons." },
                { title: "Rock Cycle Diagram", rubric: [["All three rock types and processes shown", 12], ["Correct arrows and labels", 8]], instructions: "Draw a complete rock cycle diagram showing how igneous, sedimentary, and metamorphic rocks form and change into one another. Label every process (melting, cooling and crystallization, weathering and erosion, deposition, compaction and cementation, heat and pressure)." }
            ],
            "Exogenic Processes": [
                { title: "Weathering and Erosion Photo Journal", rubric: [["Six original photos of weathering, erosion, or deposition", 12], ["Correct identification and explanation", 8]], instructions: "Take six original photos around your community that show weathering, erosion, mass wasting, or deposition (for example cracked pavement, a riverbank, roots splitting rock). Identify the process in each and explain the agent involved." }
            ],
            "Endogenic Processes": [
                { title: "Plate Boundaries Map", rubric: [["Major plates and boundaries correctly shown", 10], ["Philippine trenches and fault correctly located", 6], ["Legend and labels", 4]], instructions: "On a world or Asia-Pacific map, mark the major tectonic plates and their divergent, convergent, and transform boundaries. Mark the Philippine Trench, the Manila Trench, and the Philippine Fault Zone, and explain why the Philippines has many earthquakes and volcanoes." },
                { title: "Volcano Profile", rubric: [["Accurate information on a Philippine volcano", 10], ["Type of volcano and eruption history", 6], ["Sources from PHIVOLCS or reliable references", 4]], instructions: "Make a profile of an active Philippine volcano (for example Mayon, Taal, Kanlaon, or Pinatubo). Include its location, type, notable eruptions with dates, hazards, and how PHIVOLCS monitors it. Cite your sources." }
            ],
            "Natural Hazards and Disaster Preparedness": [
                { title: "Hazard Map of Your Barangay", rubric: [["Hazards correctly identified for your area", 8], ["Safe areas, evacuation route, and key places marked", 8], ["Legend and source", 4]], instructions: "Using the hazard maps on the GeoRiskPH or Project NOAH websites, or your barangay's own map, draw a simple hazard map of your barangay. Mark the flood, landslide, or other hazards, safe areas, evacuation centers, health centers, and an evacuation route from your home." },
                { title: "Go Bag Checklist and Photo", rubric: [["Complete checklist for three days", 10], ["Explanation of each item", 6], ["Photo of the prepared bag", 4]], instructions: "Prepare a family emergency go bag for three days. Write the checklist (water, food, first aid, flashlight, radio, documents in a waterproof bag, medicines, hygiene items, cash), explain why each item is needed, and submit a photo of the packed bag." }
            ],
            "Life Processes": [
                { title: "Photosynthesis and Respiration Comparison", rubric: [["Correct equations for both processes", 8], ["Correct comparison of where, when, and why", 8], ["Diagram", 4]], instructions: "Write the overall equations for photosynthesis and cellular respiration, and compare them in a table: where they happen, what they need, what they produce, and which organisms do them. Draw a diagram showing how the two processes are connected." }
            ],
            "Heredity and Genetics": [
                { title: "Punnett Square Problem Set", rubric: [["Ten crosses solved correctly", 15], ["Ratios given correctly", 5]], instructions: "Solve ten genetics problems using Punnett squares: six monohybrid crosses and four involving incomplete dominance, codominance, or blood types. Give the genotypic and phenotypic ratios for each." },
                { title: "Inherited Traits Family Chart", rubric: [["Traits recorded for at least six family members", 8], ["Possible genotypes", 8], ["Reflection", 4]], instructions: "Record three visible traits often used in class (such as earlobe attachment or tongue rolling) for at least six family members across two or three generations. Make a family chart, suggest possible genotypes, and reflect on what you can and cannot conclude." },
                { title: "DNA Extraction Activity Report", rubric: [["Procedure done safely and recorded", 8], ["Observations with photos", 6], ["Explanation of each step", 6]], instructions: "With adult supervision, extract DNA from a banana or strawberry using dishwashing liquid, salt, and cold alcohol (ethanol or isopropyl). Record the procedure and observations with photos, and explain the purpose of each ingredient." }
            ],
            "Evolution and Natural Selection": [
                { title: "Evidence of Evolution Poster", rubric: [["Four kinds of evidence explained", 12], ["Accurate examples and pictures", 8]], instructions: "Make a poster explaining four kinds of evidence for evolution (fossils, comparative anatomy, embryology, molecular biology), each with an example and a picture or drawing." },
                { title: "Natural Selection Case Study", rubric: [["Accurate description of the case", 8], ["Explanation using the steps of natural selection", 10], ["Sources", 2]], instructions: "Research one real example of natural selection (for example antibiotic resistance in bacteria, the peppered moth, or pesticide resistance in insects). Describe it and explain it using variation, overproduction, competition, and differential survival and reproduction. Cite your sources." }
            ]
        }
    },
    {
        code: "LIFESKILLS",
        handoutsFrom: "PERDEV",
        assignments: {
            "Knowing Oneself": [
                { title: "Personal SWOT Analysis", rubric: [["At least three points in each SWOT box", 12], ["Action plan based on the SWOT", 8]], instructions: "Make a personal SWOT analysis with at least three strengths, weaknesses, opportunities, and threats. Then write an action plan: how you will use your strengths and opportunities, and how you will work on your weaknesses and guard against threats." },
                { title: "Self-Concept Collage", rubric: [["Collage shows several aspects of yourself", 8], ["Written explanation", 8], ["Creativity", 4]], instructions: "Create a collage (hand-made and photographed, or digital) that represents who you are: your interests, values, roles, and dreams. Write a short explanation of the main parts." }
            ],
            "Developing the Whole Person": [
                { title: "Holistic Wellness Plan", rubric: [["Goals for the physical, mental, emotional, social, and spiritual aspects", 10], ["Specific weekly actions", 6], ["Reflection", 4]], instructions: "Rate yourself on the physical, mental (intellectual), emotional, social, and spiritual aspects of the whole person. Write one goal and two weekly actions for each aspect, and reflect on which aspect needs the most attention." },
                { title: "Thought-Feeling-Behavior Journal", rubric: [["Five entries with thought, feeling, and behavior", 10], ["Alternative helpful thoughts", 6], ["Reflection", 4]], instructions: "For five days, record one situation each day, the thought you had, the feeling it caused, and what you did. For each, write a more helpful thought and how it might have changed your feeling and action." }
            ],
            "Adolescent Development": [
                { title: "Developmental Tasks Interview", rubric: [["Interview with an adult on their adolescence", 8], ["Comparison with your own experience", 8], ["Link to developmental tasks", 4]], instructions: "Interview a parent or older relative about their teenage years: changes they went through, challenges, and how they coped. Compare their experience with yours and link both to the developmental tasks of adolescence discussed in class." }
            ],
            "The Powers of the Mind": [
                { title: "Multiple Intelligences Profile", rubric: [["Rating of all eight intelligences with evidence", 10], ["Study strategies matched to strengths", 6], ["Reflection", 4]], instructions: "Rate yourself on Howard Gardner's eight intelligences, giving evidence from your life for each rating. Choose your top three and list study strategies that use them, and plan how to strengthen one weaker intelligence." },
                { title: "Brain and Learning Infographic", rubric: [["Accurate information on brain parts and functions", 10], ["Practical study tips based on the brain", 6], ["Design and sources", 4]], instructions: "Make an infographic on the parts of the brain (including the four lobes of the cerebrum) and their functions, and give five study tips that make use of how the brain learns (such as sleep, spaced practice, and exercise). Cite your sources." }
            ],
            "Mental Health and Coping with Stress": [
                { title: "Stress Diary and Coping Plan", rubric: [["Seven-day stress diary", 8], ["Healthy coping strategies matched to stressors", 8], ["Support network listed", 4]], instructions: "Keep a stress diary for seven days: the stressor, how your body and mind reacted, and what you did. Then write a coping plan that matches healthy strategies to your common stressors and lists the people and services you can turn to for help." },
                { title: "Mental Health Awareness Material", rubric: [["Accurate, stigma-free information", 10], ["Where to get help, including hotlines", 6], ["Design", 4]], instructions: "Create a poster, leaflet, or set of social media cards that promotes mental health among senior high students: common signs of stress, healthy ways to cope, and where to get help (school guidance office, NCMH crisis hotline 1553). Use respectful, stigma-free language." }
            ],
            "Emotional Intelligence": [
                { title: "Emotional Intelligence Scenarios", rubric: [["Five scenarios analyzed with Goleman's components", 12], ["Emotionally intelligent responses", 8]], instructions: "Write five realistic scenarios involving strong emotions (for example a low grade, an argument with a friend). For each, identify which of Goleman's five components (self-awareness, self-regulation, motivation, empathy, social skills) is needed and write an emotionally intelligent response." }
            ],
            "Personal Relationships": [
                { title: "Healthy Relationships Guide", rubric: [["Signs of healthy and unhealthy relationships", 8], ["Communication and consent tips", 8], ["Design", 4]], instructions: "Make a one-page guide for teenagers on healthy relationships (family, friends, and romantic): signs of healthy and unhealthy relationships, how to communicate respectfully, what consent means, and where to get help." },
                { title: "Conflict Resolution Role-Play Script", rubric: [["Realistic conflict", 5], ["Steps of conflict resolution applied", 10], ["Respectful, assertive language", 5]], instructions: "Write a role-play script in which two friends or family members resolve a conflict using the steps: cool down, listen, state the problem with I-statements, find solutions together, and agree on one. Label each step." },
                { title: "Gratitude Letter", rubric: [["Sincere, specific letter", 10], ["Reflection on how it affects the relationship", 6], ["Grammar and organization", 4]], instructions: "Write a letter of gratitude to someone who has helped you grow (you choose whether to give it). Be specific about what they did and how it affected you. Add a short reflection on how expressing gratitude can strengthen relationships." }
            ],
            "Career and Well-being": [
                { title: "Career Path Research", rubric: [["Two careers researched with requirements", 10], ["Match with personal strengths and interests", 6], ["Sources", 4]], instructions: "Research two careers that match your strengths and interests: what the work involves, the education or training needed, where it can be studied, and the job outlook. Explain how each fits you and cite your sources." },
                { title: "Life and Career Plan", rubric: [["Short- and long-term goals", 8], ["Steps, timeline, and resources", 8], ["Well-being considered", 4]], instructions: "Write your life and career plan for the next ten years: short- and long-term goals, the steps and timeline, resources and support you will need, and how you will take care of your health and well-being along the way." }
            ]
        }
    }
];
