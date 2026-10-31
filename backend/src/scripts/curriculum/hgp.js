// Homeroom Guidance Program (HGP): the personal-social, academic, and career
// domains for senior high. Outputs are reflections and plans; DepEd does not
// give HGP a numerical grade, so a teacher may score these for completeness.
// Format: see index.js.

export default {
    code: "HGP",
    modules: [
        {
            title: "Knowing and Accepting Myself",
            description: "Self-awareness, strengths, and the Johari Window",
            term: "1st Term",
            handout: {
                objectives: [
                    "describe your strengths, limitations, interests, and values;",
                    "use the Johari Window to understand how others see you;",
                    "practice self-acceptance and positive self-talk."
                ],
                content: [
                    ["h", "1. Why know yourself?"],
                    ["p", "Self-awareness is knowing your thoughts, feelings, strengths, limitations, and values. It helps you make choices that fit who you are, get along with others, and handle stress."],
                    ["h", "2. The Johari Window"],
                    ["p", "Psychologists Joseph Luft and Harrington Ingham created the Johari Window (1955), which divides what is known about a person into four areas."],
                    ["table", {
                        widths: [0.25, 0.75],
                        labels: true,
                        rows: [
                            ["Area", "What it holds"],
                            ["Open", "Known to you and to others: your name, your talent in drawing."],
                            ["Blind", "Known to others but not to you: a habit you do not notice."],
                            ["Hidden", "Known to you but not to others: a private fear."],
                            ["Unknown", "Not yet known to anyone: a talent you have not discovered."]
                        ]
                    }],
                    ["p", "Asking for feedback shrinks the blind area; sharing appropriately with people you trust shrinks the hidden area; trying new things reveals the unknown."],
                    ["h", "3. Self-acceptance"],
                    ["p", "Self-acceptance means valuing yourself as you are while still working to grow. Replace harsh self-talk ('I'm so stupid') with fair, kind statements ('I made a mistake, and I can learn from it')."],
                    ["note", "If you often feel worthless or hopeless, talk to your adviser, a guidance counselor, or a trusted adult. You can also call the National Center for Mental Health crisis hotline at 1553."]
                ],
                questions: [
                    "What is self-awareness?",
                    "Name the four areas of the Johari Window.",
                    "How can you make your blind area smaller?",
                    "Rewrite this self-talk in a kinder way: 'I'll never be good at math.'",
                    "Who can you talk to at school if you are struggling?"
                ],
                answers: [
                    "Knowing your own thoughts, feelings, strengths, limitations, and values.",
                    "Open, blind, hidden, and unknown.",
                    "By asking for and listening to feedback from others.",
                    "Any fair, kind version, for example: 'Math is hard for me now, but I can improve with practice and help.'",
                    "Your adviser, a guidance counselor, or another trusted teacher."
                ]
            },
            assignments: [
                { title: "Personal Profile and Strengths Inventory", rubric: [["At least five strengths with examples", 6], ["Interests, values, and areas to grow", 6], ["Thoughtful reflection", 3]], instructions: "Make a one-page personal profile: list at least five of your strengths with an example of each, your interests, your three most important values, and two areas you want to grow in. End with a short reflection on what you learned about yourself. Share only what you are comfortable sharing." },
                { title: "My Johari Window", rubric: [["Words chosen for yourself and by two others", 6], ["Window correctly filled in", 6], ["Reflection on the blind area", 3]], instructions: "Choose five or six words that describe you from a list of positive traits, and ask two people who know you well to choose words for you too. Place the words in the open, blind, and hidden areas of your own Johari Window, and reflect on what surprised you." }
            ]
        },
        {
            title: "Setting SMART Goals",
            description: "Writing goals that are specific, measurable, achievable, relevant, and time-bound",
            term: "1st Term",
            handout: {
                objectives: [
                    "write goals using the SMART format;",
                    "break a long-term goal into short-term steps;",
                    "monitor progress and adjust goals when needed."
                ],
                content: [
                    ["h", "1. What makes a goal SMART"],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Letter", "Meaning"],
                            ["Specific", "Says exactly what you will do."],
                            ["Measurable", "Has a number or sign that shows progress."],
                            ["Achievable", "Realistic with your time, skills, and resources."],
                            ["Relevant", "Matters to your bigger plans."],
                            ["Time-bound", "Has a deadline."]
                        ]
                    }],
                    ["term", "Not SMART", "I will do better in school."],
                    ["term", "SMART", "I will raise my General Mathematics grade by 3 points by the end of the 2nd Term by answering 10 practice problems every Monday, Wednesday, and Friday."],
                    ["h", "2. From long-term to short-term"],
                    ["p", "A long-term goal (graduating with honors, getting into a course) is reached through short-term goals (this term's grades) and daily actions (study schedule). Write them as a ladder from today to the final goal."],
                    ["h", "3. Tracking progress"],
                    ["p", "Check your goals every week. Ask: What did I do? What got in the way? What will I change? Adjusting a goal is not failing; it is planning with better information."],
                    ["note", "Share your goal with a friend or family member who can encourage you and check on you."]
                ],
                questions: [
                    "What does SMART stand for?",
                    "Make this goal SMART: 'I want to read more.'",
                    "What is the difference between a long-term and a short-term goal?",
                    "Name three questions to ask when checking your progress.",
                    "Is changing a goal a sign of failure? Explain."
                ],
                answers: [
                    "Specific, Measurable, Achievable, Relevant, Time-bound.",
                    "Any SMART version, for example: 'I will read one book a month for the next three months, reading 20 minutes every night.'",
                    "A long-term goal takes months or years; short-term goals are the steps toward it.",
                    "What did I do? What got in the way? What will I change?",
                    "No; it is adjusting the plan with better information."
                ]
            },
            assignments: [
                { title: "SMART Goals Worksheet", rubric: [["Three goals that meet all SMART parts", 9], ["Action steps for each goal", 6]], instructions: "Write three SMART goals for this school year: one academic, one personal or health, and one for your family or community. For each, list at least three action steps and how you will measure progress." },
                { title: "Goal Ladder Poster", rubric: [["Clear long-term goal with short-term steps and dates", 9], ["Creative and neat presentation", 6]], instructions: "Make a goal ladder poster: write one long-term goal at the top and at least five short-term goals and actions as the steps leading to it, each with a target date. Hand-drawn (photographed) or digital is fine." },
                { title: "Goal Progress Check-in", rubric: [["Weekly record for four weeks", 9], ["Honest reflection and adjustments", 6]], instructions: "Track one of your SMART goals for four weeks. Each week, record what you did, what got in the way, and what you will change. Finish with a short reflection on how close you are to your goal." }
            ]
        },
        {
            title: "Effective Study Habits and Time Management",
            description: "Study strategies, the Pomodoro technique, and managing priorities",
            term: "2nd Term",
            handout: {
                objectives: [
                    "use study strategies such as SQ3R, active recall, and spaced practice;",
                    "plan your time with a weekly schedule and the priority matrix;",
                    "reduce distractions while studying."
                ],
                content: [
                    ["h", "1. Study strategies that work"],
                    ["term", "SQ3R", "Survey (skim headings), Question (turn headings into questions), Read, Recite (answer from memory), Review."],
                    ["term", "Active recall", "Test yourself instead of rereading: close the notes and write what you remember."],
                    ["term", "Spaced practice", "Review a topic over several days instead of cramming the night before."],
                    ["h", "2. The Pomodoro technique"],
                    ["p", "Work with full focus for 25 minutes, then take a 5-minute break. After four rounds, take a longer break of 15 to 30 minutes. Put your phone out of reach during each work period."],
                    ["h", "3. The priority matrix"],
                    ["table", {
                        widths: [0.5, 0.5],
                        labels: false,
                        rows: [
                            ["Urgent and important: do it now (a project due tomorrow)", "Important, not urgent: schedule it (studying for next week's exam)"],
                            ["Urgent, not important: limit or ask for help (some messages and calls)", "Neither: drop or save for free time (endless scrolling)"]
                        ]
                    }],
                    ["p", "Most stress comes from leaving important tasks until they become urgent. Schedule important tasks early."],
                    ["note", "Sleep is part of studying: teenagers need about 8 to 10 hours of sleep, and memory is strengthened during sleep."]
                ],
                questions: [
                    "What do the letters of SQ3R stand for?",
                    "Why is active recall better than rereading?",
                    "Describe one Pomodoro round.",
                    "Where does 'studying for next week's exam' belong in the priority matrix?",
                    "How many hours of sleep do teenagers need?"
                ],
                answers: [
                    "Survey, Question, Read, Recite, Review.",
                    "Retrieving information from memory strengthens it more than reading it again.",
                    "25 minutes of focused work followed by a 5-minute break.",
                    "Important but not urgent: schedule it.",
                    "About 8 to 10 hours."
                ]
            },
            assignments: [
                { title: "Weekly Time Audit", rubric: [["Complete record of seven days", 6], ["Time totals by category", 5], ["Reflection on changes to make", 4]], instructions: "Record how you spend your time for seven days (school, study, chores, sleep, screen time, rest, others), in hours. Total each category, make a simple chart, and write what you will change." },
                { title: "Study Plan Using the Priority Matrix", rubric: [["Tasks correctly placed in the matrix", 6], ["Realistic weekly study schedule", 6], ["Strategies (Pomodoro, active recall) included", 3]], instructions: "List all your tasks for the coming week and place them in the four boxes of the priority matrix. Then make a weekly study schedule that includes at least three Pomodoro sessions and one active recall or spaced review session per subject." }
            ]
        },
        {
            title: "Healthy Relationships and Respect",
            description: "Friendship, assertive communication, boundaries, consent, and resolving conflict",
            term: "2nd Term",
            handout: {
                objectives: [
                    "describe signs of healthy and unhealthy relationships;",
                    "communicate assertively using I-statements;",
                    "set boundaries, respect consent, and resolve conflict peacefully."
                ],
                content: [
                    ["h", "1. Healthy and unhealthy relationships"],
                    ["table", {
                        widths: [0.5, 0.5],
                        labels: false,
                        rows: [
                            ["Healthy", "Unhealthy"],
                            ["Respect and trust", "Control and jealousy"],
                            ["Honest communication", "Lying, threats, or the silent treatment"],
                            ["Each person keeps their own friends and interests", "Isolation from friends and family"],
                            ["Disagreements solved fairly", "Name-calling, hitting, or pressure"]
                        ]
                    }],
                    ["h", "2. Three ways to communicate"],
                    ["term", "Passive", "Hiding your feelings to avoid conflict."],
                    ["term", "Aggressive", "Attacking or blaming the other person."],
                    ["term", "Assertive", "Stating your feelings and needs clearly and respectfully. Use I-statements: 'I feel upset when plans change without notice. Please tell me ahead of time.'"],
                    ["h", "3. Boundaries and consent"],
                    ["p", "Boundaries are limits that keep you safe and comfortable, about your body, time, belongings, and online life. Consent means a clear, freely given yes; it can be taken back at any time, and silence or pressure is not consent. Respect others' boundaries as you want yours respected."],
                    ["h", "4. Resolving conflict"],
                    ["p", "Cool down first, listen to understand, state the problem without blaming, list possible solutions together, and agree on one to try. Ask a teacher or counselor to help if you cannot solve it alone."],
                    ["note", "Bullying, including online bullying, is never acceptable. Report it to your adviser or the guidance office; schools must act on it under the Anti-Bullying Act of 2013 (RA 10627)."]
                ],
                questions: [
                    "Give two signs of an unhealthy relationship.",
                    "Change this into an I-statement: 'You never listen to me!'",
                    "What is consent?",
                    "List the steps in resolving conflict.",
                    "What law requires schools to act on bullying?"
                ],
                answers: [
                    "Any two: control, jealousy, lying, threats, isolation, name-calling, violence.",
                    "Any assertive version, for example: 'I feel ignored when I'm interrupted. I'd like to finish what I'm saying.'",
                    "A clear, freely given yes that can be taken back at any time.",
                    "Cool down, listen to understand, state the problem without blaming, list solutions together, agree on one to try.",
                    "The Anti-Bullying Act of 2013 (RA 10627)."
                ]
            },
            assignments: [
                { title: "Assertive Communication Scripts", rubric: [["Five situations with assertive responses using I-statements", 10], ["Passive and aggressive versions correctly contrasted", 5]], instructions: "Write five everyday situations (for example a classmate copying your work, a friend always borrowing money). For each, write a passive, an aggressive, and an assertive response, using an I-statement for the assertive one." },
                { title: "Relationship Reflection Journal", rubric: [["Thoughtful reflection on healthy relationship qualities", 8], ["Personal goals for being a better friend or family member", 7]], instructions: "Write a one-page reflection on the qualities of a healthy relationship you see in your own family or friendships (without naming anyone who does not want to be named), what you do well, and two things you will do to be a better friend or family member." },
                { title: "Anti-Bullying Campaign Material", rubric: [["Accurate message about bullying and how to report it", 8], ["Creative, age-appropriate design", 7]], instructions: "Create an anti-bullying poster, comic, or set of social media cards for your school. Include what bullying is (including online bullying), how to respond, and where to report it at school." }
            ]
        },
        {
            title: "Exploring Career Pathways",
            description: "Interests and careers, the senior high curriculum exits, and career information",
            term: "3rd Term",
            handout: {
                objectives: [
                    "match your interests and strengths with possible careers;",
                    "describe the four exits of the senior high school curriculum;",
                    "gather reliable information about a course or career."
                ],
                content: [
                    ["h", "1. Interests and careers"],
                    ["p", "John Holland's RIASEC model groups interests into six types. Most people are a mix of two or three."],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Type", "Likes, and sample careers"],
                            ["Realistic", "Working with tools and machines: technician, engineer, farmer"],
                            ["Investigative", "Solving problems and research: scientist, doctor, analyst"],
                            ["Artistic", "Creating and expressing: designer, writer, musician"],
                            ["Social", "Helping and teaching: teacher, nurse, counselor"],
                            ["Enterprising", "Leading and persuading: entrepreneur, manager, lawyer"],
                            ["Conventional", "Organizing data and records: accountant, clerk, bank teller"]
                        ]
                    }],
                    ["h", "2. The four senior high exits"],
                    ["p", "Senior high school prepares you for four paths after graduation: higher education (college), employment, entrepreneurship, and middle-level skills development (technical-vocational training, for example TESDA courses and National Certificates)."],
                    ["h", "3. Researching a career"],
                    ["bullet", "What does the job involve day to day?"],
                    ["bullet", "What education, license, or certificate does it need?"],
                    ["bullet", "Which schools offer the course, and what are the costs and scholarships?"],
                    ["bullet", "What is the demand for it in the Philippines and abroad?"],
                    ["note", "Talk to people who do the job. Their experience is one of the best sources of career information."]
                ],
                questions: [
                    "What does RIASEC stand for?",
                    "Which RIASEC type fits a person who enjoys helping and teaching others?",
                    "Name the four senior high exits.",
                    "Give two questions to ask when researching a career.",
                    "Why is it useful to talk to people who do the job?"
                ],
                answers: [
                    "Realistic, Investigative, Artistic, Social, Enterprising, Conventional.",
                    "Social.",
                    "Higher education, employment, entrepreneurship, and middle-level skills development.",
                    "Any two of the four in the handout.",
                    "They can tell you what the work is really like, beyond what is written about it."
                ]
            },
            assignments: [
                { title: "Career Interest Profile", rubric: [["Interest results and top RIASEC types", 6], ["Three matching careers with reasons", 6], ["Reflection", 3]], instructions: "Take a RIASEC interest inventory given by your adviser or guidance office. Report your top two or three types, list three careers that match them, and explain why each interests you." },
                { title: "Career Research Report", rubric: [["Complete answers to the four research questions", 10], ["Reliable sources cited", 5]], instructions: "Research one career you are considering. Answer the four questions in the handout (work, education and license, schools and costs, demand) and cite at least two reliable sources, such as school websites, CHED, TESDA, or PRC." },
                { title: "Career Interview Summary", rubric: [["Interview of at least eight questions", 8], ["Summary of insights and how they affect your plans", 7]], instructions: "Interview someone working in a career you are interested in (in person, by phone, or by message). Ask at least eight questions about their work, how they prepared, and their advice for students. Summarize the answers and explain how they affect your plans." }
            ]
        },
        {
            title: "Making Responsible Decisions",
            description: "A decision-making process, peer pressure, and planning after senior high",
            term: "3rd Term",
            handout: {
                objectives: [
                    "use a step-by-step process to make decisions;",
                    "resist negative peer pressure;",
                    "make a personal plan for life after senior high school."
                ],
                content: [
                    ["h", "1. A decision-making process"],
                    ["term", "1. Define the decision", "What exactly must be decided, and by when?"],
                    ["term", "2. Gather information", "Facts, advice from trusted people, and your own values."],
                    ["term", "3. List the options", "Include ones you had not first considered."],
                    ["term", "4. Weigh the consequences", "For each option: benefits, risks, and effects on others."],
                    ["term", "5. Decide and act", "Choose the option that best fits your values and goals."],
                    ["term", "6. Review", "Did it work? What would you do differently?"],
                    ["h", "2. Peer pressure"],
                    ["p", "Peer pressure can be positive (friends encouraging you to study) or negative (pressure to cheat, smoke, vape, or skip class). Ways to say no: say no clearly and firmly, give a reason or not, suggest something else, leave the situation, and spend time with friends who respect your choices."],
                    ["h", "3. Planning after senior high"],
                    ["p", "Your plan should include your chosen path (college, work, business, or skills training), what you need to get there (requirements, entrance tests, money, scholarships), a timeline, and a back-up plan."],
                    ["note", "Talk big decisions over with your family and adviser; you are not expected to decide alone."]
                ],
                questions: [
                    "List the six steps of the decision-making process.",
                    "Give an example of positive peer pressure.",
                    "Give two ways to say no to negative peer pressure.",
                    "Why should a post-senior-high plan include a back-up plan?",
                    "In which step do you think about effects on other people?"
                ],
                answers: [
                    "Define the decision, gather information, list the options, weigh the consequences, decide and act, review.",
                    "Any reasonable example, such as friends encouraging each other to study or exercise.",
                    "Any two: say no firmly, suggest something else, leave the situation, stay with friends who respect your choices.",
                    "The first plan may not work out (entrance tests, costs), so a back-up keeps you moving forward.",
                    "Step 4, weighing the consequences."
                ]
            },
            assignments: [
                { title: "Decision-Making Case Analysis", rubric: [["All six steps applied to the case", 9], ["Realistic options and consequences", 6]], instructions: "Choose a realistic decision a senior high student might face (for example choosing between a college course and working to help the family). Apply all six steps of the decision-making process, listing at least three options with their consequences, and explain the decision you would make." },
                { title: "Saying No Role-Play Script", rubric: [["Realistic peer pressure situation", 5], ["At least three refusal strategies used", 7], ["Positive ending", 3]], instructions: "Write a short role-play script (one to two pages) in which a student faces negative peer pressure and uses at least three refusal strategies from the handout. Label each strategy in the margin." },
                { title: "My Post-Senior High Plan", rubric: [["Clear chosen path and reasons", 5], ["Requirements, costs, and timeline", 7], ["Back-up plan", 3]], instructions: "Write your plan for after senior high: your chosen path and why, the requirements and costs, possible scholarships or support, a month-by-month timeline until you start, and a back-up plan. Discuss it with a family member and note their advice." }
            ]
        }
    ]
};
