// Personal Development (PERDEV): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "PERDEV",
    modules: [
        {
            title: "Knowing Oneself",
            description: "Self-awareness, strengths, and areas for growth",
            term: "1st Quarter",
            assignment: "Self-Concept Reflection",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This is your class assignment \"Self-Concept Reflection\". Complete the three parts below and submit your work in the Assignments tab as a document or a clear photo of your handwritten work."],
                ["h", "Part 1: My Johari Window"],
                ["bullet", "Draw the four quadrants: open, blind, hidden, and unknown."],
                ["bullet", "Write at least three traits in your open area and two in your hidden area (only things you are comfortable sharing)."],
                ["bullet", "Ask two people you trust (a family member, friend, or classmate) to describe you in three words. Write any trait you had not noticed in your blind area."],
                ["bullet", "In the unknown area, write one thing you would like to discover about yourself, e.g. \"Can I lead a big project?\""],
                ["h", "Part 2: Personal SWOT"],
                ["p", "List at least two items each for your strengths, weaknesses, opportunities, and threats, with a short real-life example for each."],
                ["h", "Part 3: Reflection essay (150-250 words)"],
                ["p", "Answer these questions: How do you describe yourself (self-concept)? How close is your real self to your ideal self? What did you learn from the feedback in your blind area? What is one step you will take to grow?"],
                ["h", "How it is checked (25 points)"],
                ["table", {
                    widths: [0.36, 0.14, 0.5],
                    labels: true,
                    rows: [
                        ["Criteria", "Points", "Full marks if..."],
                        ["Johari Window", "7", "All four quadrants are filled in, including feedback from others."],
                        ["Personal SWOT", "6", "Two or more specific items with examples in each part."],
                        ["Depth of reflection", "8", "Honest, thoughtful answers that use the terms self-concept, real self, and ideal self."],
                        ["Growth step", "2", "One concrete, realistic action for growth."],
                        ["Organization", "2", "Clear, complete, and neatly presented."]
                    ]
                }],
                ["note", "Your reflection will be read only by your teacher. Share only what you are comfortable sharing; honesty matters more than sounding perfect."]
            ],
            quiz: [
                {
                    question: "Mia keeps her love of writing poems private and has not told anyone. In the Johari Window, where does this trait belong?",
                    choices: ["Open area", "Blind area", "Hidden area", "Unknown area"],
                    answer: 2,
                    explanation: "The hidden area holds things you know about yourself but keep from others."
                },
                {
                    question: "Paolo often thinks, \"I am a good friend, but I am bad at math.\" This description of himself is his:",
                    choices: ["Self-concept", "Self-esteem", "Ideal self", "Blind area"],
                    answer: 0,
                    explanation: "Self-concept is how a person sees and describes himself or herself."
                },
                {
                    question: "According to Carl Rogers, when is a person's self-concept healthiest?",
                    choices: ["When the ideal self is much higher than the real self", "When the real self and ideal self are close", "When the person has no ideal self", "When others decide who the person should be"],
                    answer: 1,
                    explanation: "Rogers taught that a smaller gap between the real self and the ideal self leads to a healthier self-concept."
                },
                {
                    question: "In a personal SWOT, a student lists \"the school's free coding club.\" Which part of the SWOT is this?",
                    choices: ["Strength", "Weakness", "Threat", "Opportunity"],
                    answer: 3,
                    explanation: "An outside resource that can help you grow is an opportunity."
                },
                {
                    question: "Which action helps make your Johari open area larger by reducing your blind area?",
                    choices: ["Asking trusted friends for honest feedback", "Keeping your feelings to yourself", "Avoiding new experiences", "Comparing yourself with classmates online"],
                    answer: 0,
                    explanation: "Feedback from others reveals what they see in you that you do not, which shrinks the blind area."
                }
            ]
        },
        {
            title: "Developing the Whole Person",
            description: "Physical, cognitive, emotional, social, and spiritual aspects",
            term: "1st Quarter",
            assignment: "Developing the Whole Person Activity",
            handout: {
                objectives: [
                    "describe the physical, cognitive, emotional, social, and spiritual aspects of the whole person;",
                    "explain how thoughts, feelings, and behaviors affect one another;",
                    "identify practical ways to develop each aspect of oneself."
                ],
                content: [
                    ["h", "1. What is holistic development?"],
                    ["p", "A person is not only a body or only a mind. Holistic development means growing in all aspects of the self in a balanced way. These aspects are connected: when one is neglected, the others are affected. For example, lack of sleep (physical) can make it hard to focus (cognitive) and easy to get irritated (emotional)."],
                    ["h", "2. The aspects of the whole person"],
                    ["table", {
                        widths: [0.18, 0.42, 0.4],
                        labels: true,
                        rows: [
                            ["Aspect", "What it covers", "Ways to develop it"],
                            ["Physical", "Body, health, growth, energy", "Sleep 8-10 hours, eat balanced meals, exercise, avoid vices"],
                            ["Cognitive", "Thinking, learning, memory, problem-solving", "Read, ask questions, solve puzzles, learn new skills"],
                            ["Emotional", "Recognizing and managing feelings", "Name your feelings, journal, talk to someone you trust"],
                            ["Social", "Relationships and belonging", "Join clubs, practice listening, help in the community"],
                            ["Spiritual", "Meaning, purpose, values, faith", "Reflect, pray or meditate, live out your values"]
                        ]
                    }],
                    ["p", "The spiritual aspect does not always mean religion. It includes a sense of purpose and the values that guide your choices, whatever your faith or beliefs."],
                    ["h", "3. Thoughts, feelings, and behaviors"],
                    ["p", "Our thoughts, feelings, and behaviors are linked. What we think about a situation affects how we feel, and how we feel affects what we do. What we do, in turn, shapes how we think and feel. This idea is used in cognitive behavioral approaches to well-being."],
                    ["term", "Thoughts", "what we tell ourselves about a situation, e.g. \"I will surely fail this exam.\""],
                    ["term", "Feelings", "the emotions that follow, e.g. worry, fear, discouragement."],
                    ["term", "Behaviors", "the actions we take, e.g. not studying because \"it is useless anyway.\""],
                    ["p", "Changing one part changes the others. If the student thinks instead, \"The exam is hard, but I can review one topic at a time,\" they may feel calmer and start studying, which then makes the thought \"I can do this\" more believable."],
                    ["h", "4. Building a balanced self"],
                    ["bullet", "Notice which aspect you tend to neglect, and set one small goal for it."],
                    ["bullet", "Check your thoughts: Is this thought true? Is it helpful? What would I tell a friend?"],
                    ["bullet", "Remember that development is gradual; small daily habits add up."],
                    ["note", "No one is perfectly balanced all the time. During exam week the cognitive side may take more time; afterwards, give time back to rest, family, and friends."]
                ],
                questions: [
                    "Name the five aspects of the whole person and give one way to develop each.",
                    "Explain, with an example, how a thought can affect your feelings and behavior.",
                    "Why does neglecting one aspect of the self affect the others?",
                    "Which aspect of yourself do you most need to develop right now, and what is one step you will take?"
                ],
                answers: [
                    "Physical (e.g. regular exercise), cognitive (e.g. reading), emotional (e.g. journaling), social (e.g. joining a club), spiritual (e.g. reflecting on one's values or praying).",
                    "Example: thinking \"Nobody likes me\" can lead to feeling lonely and then avoiding classmates, which makes it harder to make friends.",
                    "The aspects are connected; for example, poor physical health can lower concentration and mood, and stress can affect sleep and relationships.",
                    "Answers will vary. A complete answer names one aspect, gives an honest reason, and states a specific, realistic step."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Developing the Whole Person Activity\". You will check the balance of the five aspects of your life and practice reframing an unhelpful thought. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: My balance check"],
                ["bullet", "Step 1: Rate each aspect from 1 (needs a lot of attention) to 5 (doing very well): physical, cognitive, emotional, social, spiritual."],
                ["bullet", "Step 2: For each rating, write one sentence explaining why you gave it."],
                ["bullet", "Step 3: Circle your lowest-rated aspect and write one small action you can do this week to develop it."],
                ["h", "Part B: Thought-feeling-behavior chain"],
                ["p", "Recall a recent situation that made you feel upset or discouraged. Complete the chain twice: first with the thought you actually had, then with a more balanced thought."],
                ["table", {
                    widths: [0.22, 0.39, 0.39],
                    labels: true,
                    rows: [
                        ["", "Unhelpful version", "Balanced version"],
                        ["Situation", "Got a low score in a quiz", "Got a low score in a quiz"],
                        ["Thought", "\"Bobo talaga ako.\"", "\"I missed some topics; I can ask for help.\""],
                        ["Feeling", "Ashamed, hopeless", "Disappointed but hopeful"],
                        ["Behavior", "Stops trying in the subject", "Reviews and asks the teacher"]
                    ]
                }],
                ["h", "Before you submit, check that"],
                ["term", "Honest ratings", "each rating is explained with a specific reason."],
                ["term", "Realistic action", "your action is small enough to do this week."],
                ["term", "Balanced thought", "the new thought is realistic, not just \"positive\"; it is something you can actually believe."],
                ["note", "Keep this page. You can repeat the balance check at the end of the term to see how you have grown."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done", "6"],
                        ["Honest, specific examples from your own life", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Jose joins a volunteer group that cleans the coastline every month and makes new friends there. Which aspect of the self is he mainly developing?",
                    choices: ["Cognitive", "Social", "Physical", "Spiritual"],
                    answer: 1,
                    explanation: "Building relationships and a sense of belonging develops the social aspect."
                },
                {
                    question: "A student stays up late gaming every night and now finds it hard to focus in class. What does this show?",
                    choices: ["The aspects of the self are connected.", "The cognitive aspect is unrelated to health.", "Only the emotional aspect matters in school.", "Gaming develops the spiritual aspect."],
                    answer: 0,
                    explanation: "Neglecting the physical need for sleep affects the cognitive ability to focus, showing that the aspects are connected."
                },
                {
                    question: "Ella thinks, \"I'll embarrass myself if I speak,\" so she feels nervous and stays quiet in class. Which part of the chain led to her feeling and behavior?",
                    choices: ["Her behavior", "Her physical health", "Her thought", "Her social group"],
                    answer: 2,
                    explanation: "Her thought about the situation shaped her nervous feeling, which led to her behavior of staying quiet."
                },
                {
                    question: "Which activity most directly develops the spiritual aspect of a person?",
                    choices: ["Solving math puzzles", "Doing push-ups", "Chatting with friends", "Reflecting on one's values and life purpose"],
                    answer: 3,
                    explanation: "The spiritual aspect deals with meaning, purpose, values, and faith."
                },
                {
                    question: "Which thought is the most balanced response to failing a long test?",
                    choices: ["\"I'm hopeless at everything.\"", "\"It doesn't matter; grades are useless.\"", "\"I didn't do well this time, but I can find out what I missed and improve.\"", "\"The teacher just doesn't like me.\""],
                    answer: 2,
                    explanation: "A balanced thought is realistic and helpful: it admits the problem and points to a way forward."
                }
            ]
        },
        {
            title: "Adolescent Development",
            description: "Developmental tasks and responsible decision-making",
            term: "2nd Quarter",
            assignment: "Personal Timeline",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This is your class assignment \"Personal Timeline\". Create a timeline of your life from early childhood to the present, plus your hopes for the next few years, and submit it in the Assignments tab as a document, slide, or clear photo of your hand-drawn work."],
                ["h", "Task"],
                ["bullet", "Step 1: Mark at least eight important events or changes in your life, from early childhood to today (e.g. first day of school, moving to a new place, joining a team, a growth spurt, a new friendship)."],
                ["bullet", "Step 2: Label each event with the aspect of development it shows: physical, cognitive, social, emotional, or moral/spiritual. Use each aspect at least once."],
                ["bullet", "Step 3: Highlight two events from adolescence and connect each to one of Havighurst's developmental tasks."],
                ["bullet", "Step 4: Choose one important decision you made (or will soon make) and show how you used, or would use, the six decision-making steps."],
                ["bullet", "Step 5: Extend the timeline with two or three goals for the next five years."],
                ["bullet", "Step 6: Write a short paragraph (80-120 words) on how your answer to \"Who am I?\" has changed over time, connecting it to Erikson's identity vs. role confusion."],
                ["h", "How it is checked (30 points)"],
                ["table", {
                    widths: [0.36, 0.14, 0.5],
                    labels: true,
                    rows: [
                        ["Criteria", "Points", "Full marks if..."],
                        ["Events and labels", "8", "Eight or more events, correctly labeled, all aspects used."],
                        ["Developmental tasks", "6", "Two adolescent events clearly linked to Havighurst's tasks."],
                        ["Decision-making", "6", "All six steps are applied to a real decision."],
                        ["Future goals and paragraph", "6", "Realistic goals; paragraph connects to identity formation."],
                        ["Presentation", "4", "Neat, readable, and creatively presented."]
                    ]
                }],
                ["note", "You do not need to include private or painful events. Choose moments you are comfortable sharing with your teacher."]
            ],
            quiz: [
                {
                    question: "Carlo used to accept everything his parents believed, but now he asks \"why\" and forms his own opinions about social issues. Which aspect of development does this mainly show?",
                    choices: ["Physical", "Cognitive", "Social", "Emotional"],
                    answer: 1,
                    explanation: "Thinking more abstractly and critically is a cognitive change in adolescence."
                },
                {
                    question: "According to Erik Erikson, what is the main psychosocial challenge of adolescence?",
                    choices: ["Trust vs. mistrust", "Industry vs. inferiority", "Intimacy vs. isolation", "Identity vs. role confusion"],
                    answer: 3,
                    explanation: "Erikson described adolescence as the stage of identity vs. role confusion, when young people build a sense of who they are."
                },
                {
                    question: "A Grade 11 student starts researching courses and part-time jobs to support herself in the future. Which of Havighurst's developmental tasks is she working on?",
                    choices: ["Preparing for a career and economic independence", "Accepting one's physical appearance", "Achieving mature relationships with peers", "Developing an ethical system"],
                    answer: 0,
                    explanation: "Exploring courses and work relates to the task of preparing for a career and economic independence."
                },
                {
                    question: "You are deciding whether to join a varsity team. After listing your options, what is the next step in responsible decision-making?",
                    choices: ["Review the result", "Choose and act immediately", "Weigh the consequences of each option", "Identify the decision"],
                    answer: 2,
                    explanation: "After listing options, you weigh the possible consequences of each before choosing."
                },
                {
                    question: "Which statement about mood changes in adolescence is most accurate?",
                    choices: ["They mean something is seriously wrong.", "They should always be hidden from others.", "They only affect girls.", "They are common, and talking to a trusted adult helps when feelings become hard to handle."],
                    answer: 3,
                    explanation: "Emotional changes are a normal part of adolescence; seeking support is wise when they become difficult."
                }
            ]
        },
        {
            title: "The Powers of the Mind",
            description: "The brain, learning styles, and multiple intelligences",
            term: "2nd Quarter",
            assignment: "The Powers of the Mind Activity",
            handout: {
                objectives: [
                    "identify the main parts of the brain and their functions;",
                    "explain how the two hemispheres of the brain work together;",
                    "describe Howard Gardner's multiple intelligences and recognize your own;",
                    "apply study strategies that use your strengths."
                ],
                content: [
                    ["h", "1. The brain: your thinking organ"],
                    ["p", "The brain controls your body, your thinking, your memory, and your emotions. It keeps changing throughout life, especially in adolescence, as new connections form and unused ones are pruned. The parts that support planning and self-control, in the front of the brain, are among the last to fully mature, usually by the mid-twenties."],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Part", "Main functions"],
                            ["Cerebrum", "The largest part; thinking, learning, memory, language, and voluntary movement."],
                            ["Cerebellum", "Balance, posture, and coordination of movement."],
                            ["Brainstem", "Automatic functions such as breathing, heartbeat, and sleep."]
                        ]
                    }],
                    ["h", "2. The lobes of the cerebrum"],
                    ["term", "Frontal lobe", "planning, decision-making, self-control, and speech production."],
                    ["term", "Parietal lobe", "touch, temperature, pain, and sense of space."],
                    ["term", "Temporal lobe", "hearing, memory, and understanding language."],
                    ["term", "Occipital lobe", "vision."],
                    ["h", "3. Left and right hemispheres"],
                    ["p", "The cerebrum has a left and a right hemisphere connected by the corpus callosum. Some functions are more associated with one side; for most people, language is mainly processed on the left, while the right is more involved in spatial attention and recognizing faces. Roger Sperry's split-brain research (Nobel Prize, 1981) helped show this specialization."],
                    ["p", "However, the popular idea that people are either \"left-brained\" (logical) or \"right-brained\" (creative) is not supported by research. Both hemispheres work together in almost every task."],
                    ["h", "4. Multiple intelligences (Howard Gardner)"],
                    ["p", "In Frames of Mind (1983), psychologist Howard Gardner proposed that intelligence is not a single ability measured by an IQ test. He described several intelligences, later adding the naturalist intelligence."],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Intelligence", "Strength in..."],
                            ["Linguistic", "Words: reading, writing, speaking, storytelling"],
                            ["Logical-mathematical", "Numbers, patterns, reasoning, problem-solving"],
                            ["Spatial", "Pictures, maps, design, imagining in 3D"],
                            ["Bodily-kinesthetic", "Movement, sports, dance, working with the hands"],
                            ["Musical", "Rhythm, melody, sounds, music"],
                            ["Interpersonal", "Understanding and working with others"],
                            ["Intrapersonal", "Understanding oneself, reflection, self-discipline"],
                            ["Naturalist", "Recognizing and classifying plants, animals, nature"]
                        ]
                    }],
                    ["h", "5. Learning styles and study strategies"],
                    ["p", "Many people say they prefer to learn by seeing (visual), hearing (auditory), or doing (kinesthetic). These preferences are real, but studies have not shown that teaching only in a person's preferred style improves learning. It is better to use several methods: say it, see it, write it, and do it."],
                    ["bullet", "Test yourself instead of only rereading notes."],
                    ["bullet", "Space out your review over several days instead of cramming."],
                    ["bullet", "Explain the lesson in your own words, as if teaching a friend."],
                    ["note", "Everyone has a mix of intelligences, and all of them can be developed. Use your strengths to learn, and practice your weaker areas to grow."]
                ],
                questions: [
                    "Which part of the brain controls balance and coordination, and which lobe processes vision?",
                    "Is it accurate to say that a person is either \"left-brained\" or \"right-brained\"? Explain.",
                    "A student loves classifying insects and plants in the school garden. Which of Gardner's intelligences does this show?",
                    "Name your two strongest intelligences and describe one study strategy that uses each."
                ],
                answers: [
                    "The cerebellum controls balance and coordination; the occipital lobe processes vision.",
                    "No. Some functions are associated more with one hemisphere, but both hemispheres work together in nearly every task, and research does not support dividing people into left-brained and right-brained types.",
                    "Naturalist intelligence.",
                    "Answers will vary. A complete answer names two of Gardner's intelligences and gives a specific study strategy for each, e.g. musical: make a song to memorize the steps of mitosis."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"The Powers of the Mind Activity\". You will reflect on your own mix of intelligences and design a study plan that uses them. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: My intelligence profile"],
                ["bullet", "Step 1: For each of Gardner's eight intelligences, rate yourself from 1 (not like me) to 5 (very much like me). Give one example from your life for each rating of 4 or 5."],
                ["bullet", "Step 2: Ask a classmate or family member which two intelligences they see as your strongest. Compare with your own ratings."],
                ["bullet", "Step 3: Choose an upcoming lesson in any subject. Plan three ways to study it: one using a strong intelligence, one using a weaker intelligence, and one evidence-based strategy (self-testing, spaced review, or explaining it to someone)."],
                ["bullet", "Step 4: Try the plan for one week and write 3-4 sentences on what helped most."],
                ["h", "Example plan"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Approach", "Lesson: Parts of the cell"],
                        ["Strong: Spatial", "Draw and label a large diagram of the cell."],
                        ["Weaker: Musical", "Make a short rhyme for the organelles and their jobs."],
                        ["Evidence-based", "Quiz myself with flashcards on three different days."]
                    ]
                }],
                ["h", "Before you submit, check that"],
                ["term", "Honest profile", "ratings are supported by real examples."],
                ["term", "Specific plan", "each study method names exactly what you will do."],
                ["note", "There is no \"best\" intelligence. The goal is to know your strengths and keep growing in all areas."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done", "6"],
                        ["Honest, specific examples from your own life", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Who proposed the theory of multiple intelligences?",
                    choices: ["Carl Rogers", "Daniel Goleman", "Howard Gardner", "Erik Erikson"],
                    answer: 2,
                    explanation: "Howard Gardner proposed the theory of multiple intelligences in Frames of Mind (1983)."
                },
                {
                    question: "Bea easily senses when her friends are upset and is often chosen to settle group conflicts. Which intelligence is strong in her?",
                    choices: ["Interpersonal", "Intrapersonal", "Linguistic", "Naturalist"],
                    answer: 0,
                    explanation: "Understanding and working well with other people is interpersonal intelligence."
                },
                {
                    question: "After a head injury, a basketball player has trouble keeping his balance and coordinating his movements. Which part of the brain was most likely affected?",
                    choices: ["Occipital lobe", "Brainstem", "Temporal lobe", "Cerebellum"],
                    answer: 3,
                    explanation: "The cerebellum coordinates movement, balance, and posture."
                },
                {
                    question: "Which statement about the brain's hemispheres is accurate?",
                    choices: ["Creative people use only the right hemisphere.", "Some functions are specialized, but both hemispheres work together in most tasks.", "Logical people use only the left hemisphere.", "The hemispheres are not connected to each other."],
                    answer: 1,
                    explanation: "The hemispheres have some specialized functions but are connected by the corpus callosum and work together; the left-brained/right-brained personality idea is a myth."
                },
                {
                    question: "Which study habit is best supported by research for long-term learning?",
                    choices: ["Rereading notes many times the night before", "Studying only with your preferred learning style", "Highlighting the whole textbook", "Testing yourself and spacing out review sessions"],
                    answer: 3,
                    explanation: "Self-testing and spaced review are well-supported strategies; research does not show that matching teaching to one learning style improves learning."
                }
            ]
        },
        {
            title: "Mental Health and Coping with Stress",
            description: "Recognizing stress and seeking help",
            term: "3rd Quarter",
            assignment: "Mental Health and Coping with Stress Activity",
            handout: {
                objectives: [
                    "explain what mental health is and why it matters;",
                    "recognize the physical, emotional, cognitive, and behavioral signs of stress;",
                    "compare problem-focused and emotion-focused ways of coping;",
                    "identify when and where to seek help for oneself or a friend."
                ],
                content: [
                    ["h", "1. What is mental health?"],
                    ["p", "The World Health Organization describes mental health as a state of well-being that lets a person cope with the normal stresses of life, realize their abilities, learn and work well, and contribute to their community. Mental health is more than the absence of a mental disorder. Like physical health, everyone has mental health, and it can change over time."],
                    ["p", "In the Philippines, the Mental Health Act (Republic Act No. 11036, 2018) recognizes mental health as part of health and supports mental health services, including in schools."],
                    ["h", "2. Stress and the stress response"],
                    ["term", "Stress", "the body's and mind's reaction to a demand or challenge (a stressor), such as exams, conflicts, or big changes."],
                    ["term", "Fight-or-flight response", "the body's automatic reaction to a threat: the heart beats faster, breathing quickens, and muscles tense, preparing you to act."],
                    ["p", "Short-term stress can help you focus. Stress that is very intense or lasts a long time, without rest or support, can harm your health, sleep, mood, and schoolwork. Building on the Career and Well-being module's idea of eustress and distress, this module focuses on recognizing distress early and responding to it."],
                    ["h", "3. Signs of stress"],
                    ["table", {
                        widths: [0.2, 0.8],
                        labels: true,
                        rows: [
                            ["Type", "Common signs"],
                            ["Physical", "Headaches, stomachaches, tense muscles, tiredness, changes in sleep or appetite"],
                            ["Emotional", "Irritability, worry, sadness, feeling overwhelmed"],
                            ["Cognitive", "Trouble concentrating, forgetfulness, constant negative thoughts"],
                            ["Behavioral", "Withdrawing from others, procrastinating, crying easily, using unhealthy habits to cope"]
                        ]
                    }],
                    ["h", "4. Ways of coping"],
                    ["p", "Psychologists Richard Lazarus and Susan Folkman described two broad ways of coping:"],
                    ["term", "Problem-focused coping", "acting on the cause of stress, e.g. making a study schedule, asking a teacher for help, breaking a big task into parts."],
                    ["term", "Emotion-focused coping", "managing the feelings when the problem cannot be changed right away, e.g. slow breathing, journaling, praying, talking to a friend, taking a walk."],
                    ["p", "Both are useful. Use problem-focused coping when you can change the situation, and emotion-focused coping to calm down or when the situation is outside your control. Avoid unhealthy coping such as isolating yourself, skipping meals or sleep, or using alcohol, smoking, or vaping."],
                    ["h", "5. When and where to seek help"],
                    ["p", "Seek help when stress or sadness lasts for weeks, makes it hard to do daily activities, or comes with thoughts of hurting yourself. Asking for help is a sign of strength, not weakness."],
                    ["bullet", "Talk to a trusted adult: a parent, relative, teacher, or adviser."],
                    ["bullet", "Visit your school guidance counselor; conversations are handled with respect and care."],
                    ["bullet", "The National Center for Mental Health (NCMH) runs a crisis hotline that you can call any time if you or someone you know is in crisis."],
                    ["bullet", "If a friend shares that they are struggling, listen without judging, take it seriously, and encourage them to talk to a trusted adult. Do not promise to keep it secret if their safety is at risk."],
                    ["note", "You are not alone. If you ever feel unsafe or think about hurting yourself, tell a trusted adult right away, or contact the NCMH crisis hotline."]
                ],
                questions: [
                    "In your own words, what is mental health, and why is it more than \"not having a mental illness\"?",
                    "Give one physical, one emotional, and one behavioral sign of stress.",
                    "What is the difference between problem-focused and emotion-focused coping? Give an example of each.",
                    "A friend tells you they have felt hopeless for weeks. What should you do?"
                ],
                answers: [
                    "Mental health is a state of well-being in which a person can cope with normal stresses, use their abilities, learn and work well, and contribute to the community. It includes positive well-being, not just the absence of disorder.",
                    "Examples: physical (headache, poor sleep), emotional (irritability, worry), behavioral (withdrawing from friends, procrastinating).",
                    "Problem-focused coping deals with the cause of stress (e.g. making a study schedule); emotion-focused coping manages the feelings (e.g. deep breathing or talking to a friend).",
                    "Listen without judging, take it seriously, encourage them to talk to a trusted adult or the guidance counselor, and tell a trusted adult yourself if their safety may be at risk. The NCMH crisis hotline can also help."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Mental Health and Coping with Stress Activity\". You will make a personal stress management plan. Only your teacher will see what you submit. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: My stress signals"],
                ["bullet", "Step 1: List three situations that commonly cause you stress (e.g. many deadlines in one week, conflict at home, performing in front of others)."],
                ["bullet", "Step 2: For each, write the signs you notice in yourself: physical, emotional, cognitive, or behavioral."],
                ["h", "Part B: My coping toolbox"],
                ["p", "For each stressor, write one problem-focused and one emotion-focused coping strategy you can actually use."],
                ["table", {
                    widths: [0.3, 0.35, 0.35],
                    labels: true,
                    rows: [
                        ["Stressor", "Problem-focused", "Emotion-focused"],
                        ["Three deadlines this week", "List tasks and schedule each one", "Take a 10-minute walk after studying"],
                        ["Argument with a friend", "Talk calmly when both are ready", "Write my feelings in a journal first"]
                    ]
                }],
                ["h", "Part C: My support circle"],
                ["bullet", "Write the names of at least two trusted adults you can talk to (e.g. a parent, relative, teacher, or adviser)."],
                ["bullet", "Find out where your school guidance office is and when it is open."],
                ["bullet", "Write down that the National Center for Mental Health (NCMH) has a crisis hotline; ask your guidance counselor for the current number and save it in your phone."],
                ["h", "Practice: slow breathing"],
                ["p", "Try this for one minute: breathe in slowly through your nose for about four counts, hold briefly, then breathe out slowly through your mouth for about six counts. Notice how your body feels before and after."],
                ["note", "If working on this activity brings up difficult feelings, pause and talk to a trusted adult or your guidance counselor. Reaching out is a healthy and brave step."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done", "6"],
                        ["Honest, specific examples from your own life", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Before a major exam, Lia's heart races, her palms sweat, and her breathing becomes fast. What is her body experiencing?",
                    choices: ["A cognitive distortion", "The fight-or-flight response", "Emotion-focused coping", "A learning style"],
                    answer: 1,
                    explanation: "A racing heart, sweating, and fast breathing are part of the body's automatic fight-or-flight response to a perceived threat."
                },
                {
                    question: "Nico feels overwhelmed by his projects, so he lists all his tasks and makes a schedule to finish them one by one. What type of coping is this?",
                    choices: ["Emotion-focused coping", "Avoidance", "Problem-focused coping", "Unhealthy coping"],
                    answer: 2,
                    explanation: "Taking action on the cause of the stress is problem-focused coping."
                },
                {
                    question: "Which statement about mental health is most accurate?",
                    choices: ["Only people with a mental disorder have mental health.", "Mental health includes well-being and the ability to cope with normal stresses of life.", "Mental health does not change over time.", "Asking for help is a sign of weakness."],
                    answer: 1,
                    explanation: "Everyone has mental health; it includes well-being and coping, can change over time, and seeking help is a sign of strength."
                },
                {
                    question: "Which is a behavioral sign of stress?",
                    choices: ["Frequent headaches", "Feeling irritable", "Having trouble concentrating", "Withdrawing from friends and activities"],
                    answer: 3,
                    explanation: "Withdrawing from others is something a person does, so it is a behavioral sign; the others are physical, emotional, and cognitive signs."
                },
                {
                    question: "A classmate tells you she has been feeling hopeless for weeks and asks you not to tell anyone. What is the best response?",
                    choices: ["Listen without judging and encourage her to talk to a trusted adult or the guidance counselor, telling an adult yourself if her safety may be at risk", "Promise to keep it a secret no matter what", "Tell her it is just a phase and she will get over it", "Post about it online to get advice from others"],
                    answer: 0,
                    explanation: "Listening with care and connecting her to a trusted adult or counselor is the safest and most supportive response, especially if her safety may be at risk."
                }
            ]
        },
        {
            title: "Emotional Intelligence",
            description: "Understanding and managing emotions",
            term: "3rd Quarter",
            assignment: "Emotional Intelligence Activity",
            handout: {
                objectives: [
                    "define emotional intelligence and explain why it matters;",
                    "describe Daniel Goleman's five components of emotional intelligence;",
                    "apply strategies to recognize and manage emotions in daily situations."
                ],
                content: [
                    ["h", "1. What is emotional intelligence?"],
                    ["p", "Emotional intelligence (EI) is the ability to recognize, understand, and manage your own emotions and to recognize and respond well to the emotions of others. Psychologists Peter Salovey and John Mayer introduced the concept in 1990. Psychologist and science journalist Daniel Goleman made it widely known in his book Emotional Intelligence (1995)."],
                    ["p", "EI matters because emotions affect how we think, decide, learn, and relate to others. Unlike some traits, emotional skills can be learned and improved with practice."],
                    ["h", "2. Goleman's five components"],
                    ["table", {
                        widths: [0.22, 0.4, 0.38],
                        labels: true,
                        rows: [
                            ["Component", "What it means", "Example"],
                            ["Self-awareness", "Knowing your emotions, strengths, and limits as they happen", "\"I'm snapping at people because I'm anxious about the exam.\""],
                            ["Self-regulation", "Managing impulses and expressing emotions appropriately", "Pausing and breathing instead of shouting back."],
                            ["Motivation", "Driving yourself toward goals despite setbacks", "Practicing again after losing a debate round."],
                            ["Empathy", "Understanding others' feelings and perspectives", "Noticing a quiet classmate looks upset and checking in."],
                            ["Social skills", "Building relationships, communicating, and resolving conflict", "Helping groupmates agree on a fair division of tasks."]
                        ]
                    }],
                    ["p", "The first three components are about managing yourself; empathy and social skills are about relating to others."],
                    ["h", "3. Understanding emotions"],
                    ["term", "Emotions are signals", "every emotion, even anger or sadness, gives information about what matters to us; no emotion is \"bad\" in itself."],
                    ["term", "Feeling vs. acting", "we cannot always choose what we feel, but we can choose how we respond."],
                    ["term", "Naming emotions", "using precise words (frustrated, disappointed, nervous) instead of only \"bad\" or \"okay\" helps you understand and manage what you feel."],
                    ["h", "4. Strategies to build emotional intelligence"],
                    ["bullet", "Self-awareness: check in with yourself a few times a day; ask, \"What am I feeling, and why?\""],
                    ["bullet", "Self-regulation: pause before reacting; count to ten, breathe slowly, or step away until you are calm."],
                    ["bullet", "Motivation: set small goals and remind yourself why they matter to you."],
                    ["bullet", "Empathy: listen fully, without interrupting, and imagine the situation from the other person's view."],
                    ["bullet", "Social skills: use \"I\" statements in conflict, e.g. \"I feel left out when plans change without telling me.\""],
                    ["note", "Being emotionally intelligent does not mean always being happy or hiding emotions. It means understanding your feelings and expressing them in ways that respect yourself and others."]
                ],
                questions: [
                    "Who introduced the concept of emotional intelligence, and who made it widely known?",
                    "Name Goleman's five components of emotional intelligence.",
                    "Your groupmate did not do his part, and you feel like scolding him in front of everyone. Which component should you use, and how?",
                    "Rewrite this as an \"I\" statement: \"You never listen to me!\""
                ],
                answers: [
                    "Peter Salovey and John Mayer introduced the concept in 1990; Daniel Goleman popularized it in his 1995 book.",
                    "Self-awareness, self-regulation, motivation, empathy, and social skills.",
                    "Self-regulation: pause and calm down, then talk to him privately and calmly to find out what happened and agree on a plan (also using empathy and social skills).",
                    "Example: \"I feel hurt when I am interrupted, because I want my ideas to be heard.\""
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Emotional Intelligence Activity\". You will keep a short emotion journal and practice responding to emotional situations using Goleman's five components. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Three-day emotion journal"],
                ["bullet", "Step 1: Once a day for three days, write down one moment when you felt a strong emotion."],
                ["bullet", "Step 2: For each moment, record: the situation, the emotion (use a precise word), how strong it was from 1 to 10, what you did, and what you could do next time."],
                ["table", {
                    widths: [0.2, 0.2, 0.12, 0.24, 0.24],
                    labels: false,
                    rows: [
                        ["Situation", "Emotion", "1-10", "What I did", "Next time"],
                        ["Teammate was late", "Frustrated", "7", "Complained loudly", "Breathe, then ask calmly"]
                    ]
                }],
                ["h", "Part B: What would an emotionally intelligent person do?"],
                ["p", "With a partner, discuss each situation. Write the best response and name the EI component it uses."],
                ["bullet", "1. You lost a contest you prepared for weeks."],
                ["bullet", "2. Your friend suddenly stops replying to your messages."],
                ["bullet", "3. A classmate laughs when you make a mistake during a report."],
                ["bullet", "4. Two groupmates argue about whose idea to use."],
                ["h", "Before you submit, check that"],
                ["term", "Precise emotion words", "you used specific words, not only \"good\" or \"bad\"."],
                ["term", "Respectful responses", "each response respects both yourself and others."],
                ["note", "Noticing patterns in your journal (what triggers strong emotions) is self-awareness in action. It is the foundation of the other four components."],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done", "6"],
                        ["Honest, specific examples from your own life", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            quiz: [
                {
                    question: "Who popularized the five components of emotional intelligence in his 1995 book?",
                    choices: ["Howard Gardner", "Robert Sternberg", "Carl Rogers", "Daniel Goleman"],
                    answer: 3,
                    explanation: "Daniel Goleman's book Emotional Intelligence (1995) made the concept widely known and described its five components."
                },
                {
                    question: "Kim notices she gets irritable whenever she has not eaten and is tired. Which EI component is she showing?",
                    choices: ["Self-awareness", "Empathy", "Social skills", "Motivation"],
                    answer: 0,
                    explanation: "Recognizing your own emotions and what triggers them is self-awareness."
                },
                {
                    question: "A player is angry at a referee's call but takes a deep breath and walks away instead of arguing. Which component is this?",
                    choices: ["Motivation", "Self-regulation", "Empathy", "Self-awareness"],
                    answer: 1,
                    explanation: "Controlling an impulse and choosing a calm response is self-regulation."
                },
                {
                    question: "Seeing that a new classmate eats alone, Ramon imagines how lonely she might feel and invites her to join his group. Which component is mainly shown?",
                    choices: ["Self-regulation", "Motivation", "Empathy", "Self-awareness"],
                    answer: 2,
                    explanation: "Understanding another person's feelings and perspective is empathy."
                },
                {
                    question: "Which statement about emotions reflects emotional intelligence?",
                    choices: ["Anger and sadness are bad emotions that should always be hidden.", "We cannot control what we do when we feel strongly.", "Emotionally intelligent people never feel upset.", "Every emotion gives useful information, and we can choose how we respond to it."],
                    answer: 3,
                    explanation: "EI treats emotions as signals to understand and manage, not as feelings to deny or act on without thinking."
                }
            ]
        },
        {
            title: "Personal Relationships",
            description: "Attraction, love, commitment, and healthy relationships",
            term: "3rd Quarter",
            assignment: "Personal Relationships Activity",
            handout: {
                objectives: [
                    "identify factors that influence attraction between people;",
                    "explain Robert Sternberg's triangular theory of love;",
                    "distinguish healthy from unhealthy relationships;",
                    "show respect, consent, and clear communication in relationships."
                ],
                content: [
                    ["h", "1. Relationships in adolescence"],
                    ["p", "In adolescence, relationships with friends grow deeper, and many teens start to feel attraction or form crushes. These feelings are a normal part of development. Healthy relationships, whether friendships, family ties, or romantic ones, help us grow, feel supported, and learn about ourselves."],
                    ["h", "2. What draws people together?"],
                    ["p", "Social psychologists have identified several factors that commonly influence attraction:"],
                    ["term", "Proximity", "we tend to form bonds with people we see often, such as classmates and neighbors."],
                    ["term", "Similarity", "we are drawn to people who share our interests, values, and attitudes."],
                    ["term", "Physical attractiveness", "appearance can affect first impressions, but it matters less as people get to know each other."],
                    ["term", "Reciprocity", "we tend to like people who show that they like and value us."],
                    ["h", "3. Sternberg's triangular theory of love"],
                    ["p", "Psychologist Robert Sternberg proposed that love has three components, like the three sides of a triangle:"],
                    ["term", "Intimacy", "closeness, trust, and connection; feeling understood and supported."],
                    ["term", "Passion", "strong feelings of attraction and excitement."],
                    ["term", "Commitment", "the decision to stay in the relationship and work to maintain it."],
                    ["table", {
                        widths: [0.28, 0.32, 0.4],
                        labels: true,
                        rows: [
                            ["Kind of love", "Components", "Example"],
                            ["Liking", "Intimacy only", "A close friendship"],
                            ["Infatuation", "Passion only", "A strong crush on someone you barely know"],
                            ["Empty love", "Commitment only", "Staying together only out of duty"],
                            ["Romantic love", "Intimacy + passion", "Close and attracted, but not yet committed"],
                            ["Companionate love", "Intimacy + commitment", "Long, deep friendships; family bonds"],
                            ["Fatuous love", "Passion + commitment", "A rushed commitment based on attraction"],
                            ["Consummate love", "All three", "A complete, balanced relationship"]
                        ]
                    }],
                    ["h", "4. Healthy and unhealthy relationships"],
                    ["table", {
                        widths: [0.5, 0.5],
                        labels: false,
                        rows: [
                            ["Healthy", "Unhealthy"],
                            ["Mutual respect and trust", "Jealousy, checking phones, demanding passwords"],
                            ["Honest, open communication", "Lying, the silent treatment, constant criticism"],
                            ["Each person keeps friends, family, and interests", "Isolating a person from friends and family"],
                            ["Boundaries are respected", "Pressure, threats, or guilt-tripping"],
                            ["Disagreements are solved calmly", "Insults, yelling, or any form of violence"]
                        ]
                    }],
                    ["h", "5. Respect, consent, and communication"],
                    ["p", "Every person has the right to set boundaries about their body, time, feelings, and personal information, both offline and online. Consent means freely and clearly agreeing to something. It cannot be given under pressure, threat, or guilt; it can be withdrawn at any time; and agreeing once does not mean agreeing always. Respect a \"no\" or a hesitant answer as a no."],
                    ["bullet", "Say what you feel and need clearly, using \"I\" statements."],
                    ["bullet", "Ask instead of assuming, and accept the answer."],
                    ["bullet", "Never share someone's private messages or photos without permission."],
                    ["note", "If a relationship makes you feel afraid, controlled, or unsafe, it is not your fault. Talk to a trusted adult, such as a parent, teacher, or your guidance counselor."]
                ],
                questions: [
                    "Name two factors that influence attraction and give an example of each.",
                    "What are the three components of Sternberg's triangular theory of love?",
                    "Give two signs of an unhealthy relationship.",
                    "What does consent mean, and why does it matter in any relationship?"
                ],
                answers: [
                    "Any two: proximity (becoming friends with a seatmate), similarity (bonding with someone who likes the same music), physical attractiveness (a first impression), reciprocity (liking someone who shows they like you).",
                    "Intimacy, passion, and commitment.",
                    "Any two: excessive jealousy or checking someone's phone, isolating a person from friends and family, pressure or threats, insults or violence, constant lying or criticism.",
                    "Consent is freely and clearly agreeing to something, without pressure, and it can be withdrawn at any time. It matters because it protects each person's boundaries, safety, and dignity, and it is the basis of respect in any relationship."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Personal Relationships Activity\", done in pairs or small groups. You will analyze relationship scenarios and practice respectful communication. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Healthy or unhealthy?"],
                ["p", "Read each scenario. Decide whether it shows a healthy or unhealthy behavior, explain why, and suggest what the person could do or say."],
                ["bullet", "1. Jen's friend gets upset whenever Jen spends time with other classmates and tells her to choose."],
                ["bullet", "2. Marco asks his friend before posting a group photo online, and deletes it when the friend says no."],
                ["bullet", "3. Ana's partner demands to see her phone every day \"to prove she has nothing to hide.\""],
                ["bullet", "4. Two friends disagree about a project, take a break to cool down, and then listen to each other's ideas."],
                ["bullet", "5. Leo keeps asking a classmate out after she has already said no several times."],
                ["h", "Part B: Practice saying it respectfully"],
                ["p", "For scenarios 1, 3, and 5, write one \"I\" statement or boundary-setting line the person could use, then role-play it with your partner. Example: \"I value our friendship, but I also want to spend time with other people.\""],
                ["h", "Part C: Reflection"],
                ["p", "Write 3-4 sentences: Using Sternberg's three components, which component do you think is most important in a good friendship, and why?"],
                ["h", "Before you submit, check that"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Criteria", "What a good answer shows"],
                        ["Analysis", "Correctly identifies healthy and unhealthy behaviors with reasons."],
                        ["Communication", "Lines are clear, calm, and respect both people."],
                        ["Reflection", "Uses Sternberg's terms correctly with a personal example."]
                    ]
                }],
                ["h", "How your work is checked (20 points)"],
                ["table", {
                    widths: [0.75, 0.25],
                    labels: false,
                    rows: [
                        ["Criterion", "Points"],
                        ["All parts of the task are done", "6"],
                        ["Honest, specific examples from your own life", "6"],
                        ["Clear explanations in your own words", "5"],
                        ["Neat and organized work", "3"]
                    ]
                }]
            ],
            activityKey: [
                ["h", "Answers"],
                ["p", "Answer guide for Part A: 1 unhealthy (isolation), 2 healthy (consent and respect), 3 unhealthy (control), 4 healthy (calm conflict resolution), 5 unhealthy (not respecting a no)."]
            ],
            quiz: [
                {
                    question: "Dan and Miko became close friends after being seatmates for a whole school year. Which factor of attraction does this mainly show?",
                    choices: ["Reciprocity", "Proximity", "Physical attractiveness", "Passion"],
                    answer: 1,
                    explanation: "Seeing someone often because you are physically near them is proximity."
                },
                {
                    question: "According to Robert Sternberg, which kind of love includes intimacy, passion, and commitment?",
                    choices: ["Romantic love", "Companionate love", "Consummate love", "Fatuous love"],
                    answer: 2,
                    explanation: "Consummate love has all three components of Sternberg's triangle."
                },
                {
                    question: "A student has a very strong crush on an artist she has never met. In Sternberg's theory, this is closest to:",
                    choices: ["Infatuation", "Liking", "Empty love", "Companionate love"],
                    answer: 0,
                    explanation: "Passion without intimacy or commitment is infatuation."
                },
                {
                    question: "Which behavior is a warning sign of an unhealthy relationship?",
                    choices: ["Encouraging each other's hobbies", "Talking calmly about a disagreement", "Asking before sharing a photo", "Insisting on knowing the other person's passwords and location at all times"],
                    answer: 3,
                    explanation: "Constant monitoring and demanding passwords are signs of control, not trust."
                },
                {
                    question: "Which statement about consent is correct?",
                    choices: ["Once someone agrees, they cannot change their mind.", "Consent must be freely given and can be withdrawn at any time.", "Silence or hesitation means yes.", "Consent can be given if the person is pressured enough."],
                    answer: 1,
                    explanation: "Consent must be freely and clearly given, without pressure, and a person can withdraw it at any time."
                }
            ]
        },
        {
            title: "Career and Well-being",
            description: "Goals, relationships, stress, and future planning",
            term: "3rd Quarter",
            assignment: "Career Development Plan",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This is your class assignment \"Career Development Plan\". Prepare a plan for your path after senior high school and submit it in the Assignments tab as a document or PDF."],
                ["h", "Task"],
                ["bullet", "Step 1 - Self-assessment: Identify your top two Holland RIASEC types and explain with examples from your interests and activities. Add two strengths from your Self-Concept Reflection or intelligence profile."],
                ["bullet", "Step 2 - Career options: List two or three possible careers that match your RIASEC types. For each, find the college course or tech-voc program needed and one skill it requires."],
                ["bullet", "Step 3 - SMART goals: Write one short-term goal (this school year) and one long-term goal (within five years). Each must be specific, measurable, achievable, relevant, and time-bound."],
                ["bullet", "Step 4 - Action steps: For each goal, list at least three concrete steps and a target date for each."],
                ["bullet", "Step 5 - Support and obstacles: Name people who can support you (family, teachers, mentors) and two possible obstacles, such as financial limits or distractions, with a plan for each."],
                ["bullet", "Step 6 - Well-being: Describe how you will manage stress and keep a balance between studies, rest, and relationships as you work toward your goals."],
                ["h", "How it is checked (40 points)"],
                ["table", {
                    widths: [0.34, 0.14, 0.52],
                    labels: true,
                    rows: [
                        ["Criteria", "Points", "Full marks if..."],
                        ["Self-assessment", "8", "RIASEC types and strengths are supported by real examples."],
                        ["Career research", "8", "Careers fit the profile; courses and skills are accurate."],
                        ["SMART goals", "10", "Both goals meet all five SMART criteria."],
                        ["Action steps and obstacles", "8", "Steps are concrete and dated; obstacles have realistic plans."],
                        ["Well-being plan", "4", "Uses healthy coping strategies and a balanced routine."],
                        ["Presentation", "2", "Organized, complete, and clearly written."]
                    ]
                }],
                ["note", "Your plan can change as you learn more about yourself. Review it with your guidance counselor or a family member and update it at least once a year."]
            ],
            quiz: [
                {
                    question: "Which goal follows the SMART method?",
                    choices: ["\"I will be successful someday.\"", "\"I will improve in English.\"", "\"I will read one English novel each month and write a one-page summary until the end of the school year.\"", "\"I will study more often.\""],
                    answer: 2,
                    explanation: "It is specific, measurable, achievable, relevant, and has a time frame; the others are vague."
                },
                {
                    question: "Rina enjoys organizing records, working with numbers, and following clear procedures. Which RIASEC type fits her best?",
                    choices: ["Artistic", "Conventional", "Social", "Realistic"],
                    answer: 1,
                    explanation: "Liking to organize data and follow procedures describes the Conventional type."
                },
                {
                    question: "A student feels excited pressure while preparing for a robotics competition, and it helps him work harder. What kind of stress is this?",
                    choices: ["Eustress", "Distress", "Burnout", "Chronic stress"],
                    answer: 0,
                    explanation: "Positive stress that motivates and improves performance is eustress."
                },
                {
                    question: "Which is a healthy way to cope with the stress of choosing a college course?",
                    choices: ["Avoiding the topic until the deadline", "Choosing whatever course your friends choose", "Staying up late every night worrying", "Researching options and talking with a guidance counselor and family"],
                    answer: 3,
                    explanation: "Gathering information and seeking support address the stress directly and lead to a better decision."
                },
                {
                    question: "A student who likes helping, teaching, and caring for others is exploring careers. Which pair of careers best fits the Social type?",
                    choices: ["Accountant and clerk", "Engineer and mechanic", "Teacher and nurse", "Designer and musician"],
                    answer: 2,
                    explanation: "The Social type likes to help and care for others, which fits careers such as teacher, nurse, or counselor."
                }
            ]
        }
    ]
};
