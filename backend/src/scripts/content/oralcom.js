// Oral Communication in Context (ORALCOM): eight modules, two per grading period.
// Format: see index.js.

export default {
    code: "ORALCOM",
    modules: [
        {
            title: "Communication Foundations",
            description: "Models, elements, and purposes of communication",
            term: "1st Quarter",
            assignment: "Communication Foundations Activity",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Communication Foundations Activity\". It helps you apply the elements, models, and functions of communication to a real conversation from your own day. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: Map a real conversation"],
                ["bullet", "Step 1: Recall one conversation you had today or yesterday (with a family member, classmate, teacher, or friend). Write a short description of it in 3-4 sentences."],
                ["bullet", "Step 2: Identify each element of communication in that conversation: sender, message, channel, receiver, feedback, context, and any barrier (noise)."],
                ["bullet", "Step 3: Decide which model (linear, interactive, or transactional) best describes the conversation, and explain why in 2-3 sentences."],
                ["bullet", "Step 4: Name the main function of communication in the conversation (regulation, social interaction, motivation, information, or emotional expression)."],
                ["bullet", "Step 5: Share your map with a seatmate and ask if they agree with your choice of model and function."],
                ["h", "Example"],
                ["table", {
                    widths: [0.26, 0.74],
                    labels: true,
                    rows: [
                        ["Element", "Example: Nanay reminds me to bring an umbrella"],
                        ["Sender", "My mother"],
                        ["Message", "\"Magdala ka ng payong, uulan daw mamaya.\""],
                        ["Channel", "Face-to-face talk in the kitchen"],
                        ["Receiver", "Me"],
                        ["Feedback", "I nodded and said \"Opo\" while putting on my shoes."],
                        ["Barrier", "The TV was loud, so she had to repeat it."]
                    ]
                }],
                ["h", "Before you submit, check that"],
                ["term", "Complete", "all seven elements are identified with details from your conversation."],
                ["term", "Accurate", "the model and function you chose match the definitions in the handout."],
                ["term", "Explained", "your reason for the model mentions how feedback happened (one-way, taking turns, or at the same time)."],
                ["note", "Most face-to-face conversations are transactional: both people send and receive messages, including nonverbal ones, at the same time."],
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
                    question: "A student watches a recorded lecture online and cannot ask questions while it plays. Which model of communication best describes this situation?",
                    choices: ["Transactional model", "Interactive model", "Linear model", "Barnlund's model"],
                    answer: 2,
                    explanation: "The message flows one way from the speaker to the viewer with no immediate feedback, which is how a linear model describes communication."
                },
                {
                    question: "During a group chat, your classmate replies with a thumbs-up emoji after you post the meeting time. Which element of communication is the emoji?",
                    choices: ["Feedback", "Channel", "Context", "Noise"],
                    answer: 0,
                    explanation: "The thumbs-up is the receiver's response to your message, which is feedback."
                },
                {
                    question: "A barangay captain announces over the public speaker that classes are suspended because of a storm. What is the main function of this communication?",
                    choices: ["Emotional expression", "Social interaction", "Motivation", "Information"],
                    answer: 3,
                    explanation: "The announcement gives facts that people need to know, so its main function is information."
                },
                {
                    question: "Which model of communication explains that each person interprets messages through their own \"field of experience\" as they take turns?",
                    choices: ["Aristotle's model", "Schramm's model", "Shannon-Weaver model", "Barnlund's model"],
                    answer: 1,
                    explanation: "Wilbur Schramm's interactive model highlights the field of experience of the sender and receiver, who take turns sending messages."
                },
                {
                    question: "You said something hurtful to a friend and immediately apologized, but your friend still remembered it. Which characteristic of communication does this show?",
                    choices: ["Communication is linear.", "Communication is always verbal.", "Communication is irreversible.", "Communication needs no context."],
                    answer: 2,
                    explanation: "Once a message is sent, it cannot be taken back, so communication is irreversible."
                }
            ]
        },
        {
            title: "Communication Breakdown and Intercultural Communication",
            description: "Barriers to communication and communicating across cultures",
            term: "1st Quarter",
            assignment: "Communication Breakdown and Intercultural Communication Activity",
            handout: {
                objectives: [
                    "identify the common barriers that cause communication breakdown;",
                    "suggest ways to overcome each type of barrier;",
                    "explain the stages of intercultural sensitivity in Bennett's model;",
                    "show respect and sensitivity when communicating with people from other cultures."
                ],
                content: [
                    ["h", "1. What is communication breakdown?"],
                    ["p", "Communication breakdown happens when the message received is not the message the sender intended, or when the message does not get through at all. It is usually caused by barriers, also called noise, at any point in the communication process: in the sender, the channel, the receiver, or the context."],
                    ["h", "2. Barriers to communication"],
                    ["table", {
                        widths: [0.22, 0.42, 0.36],
                        labels: true,
                        rows: [
                            ["Barrier", "What it is", "Example"],
                            ["Physical", "Problems in the environment or the channel.", "Loud jeepney traffic, weak signal in an online class."],
                            ["Physiological", "Conditions of the body that affect sending or receiving.", "Hunger, illness, hearing difficulty, fatigue."],
                            ["Psychological", "Thoughts and feelings that block understanding.", "Anger, anxiety, prejudice, not paying attention."],
                            ["Semantic / language", "Words that are unclear or understood differently.", "Jargon, slang, words with two meanings."],
                            ["Cultural", "Different values, customs, and ways of speaking.", "Gestures that are polite in one culture but rude in another."]
                        ]
                    }],
                    ["h", "3. Overcoming barriers"],
                    ["bullet", "Choose a setting and channel with little noise, and check your connection or equipment."],
                    ["bullet", "Use simple, clear words; explain technical terms or avoid them with a general audience."],
                    ["bullet", "Listen actively: give full attention, set aside judgment, and ask clarifying questions."],
                    ["bullet", "Ask for and give feedback, e.g. \"So what you mean is...?\""],
                    ["bullet", "Manage your emotions first; talk about a problem when you are calm."],
                    ["h", "4. Intercultural communication"],
                    ["p", "Intercultural communication is communication between people of different cultures, including different nationalities, ethnic groups, regions, religions, generations, and social groups. In the Philippines, with more than a hundred languages, intercultural communication happens every day, even inside one classroom."],
                    ["term", "Culture", "the shared beliefs, values, customs, and language of a group, learned and passed on over time."],
                    ["term", "Ethnocentrism", "judging other cultures by the standards of your own and seeing your own as superior."],
                    ["term", "Stereotype", "an oversimplified belief that all members of a group are the same."],
                    ["h", "5. Bennett's Developmental Model of Intercultural Sensitivity"],
                    ["p", "Milton Bennett described six stages people go through as they become more sensitive to cultural difference. The first three are ethnocentric (one's own culture is the center); the last three are ethnorelative (cultures are understood in relation to each other)."],
                    ["table", {
                        widths: [0.2, 0.46, 0.34],
                        labels: true,
                        rows: [
                            ["Stage", "Description", "Sample thought"],
                            ["Denial", "Does not notice or care about cultural difference.", "\"All people are just like us.\""],
                            ["Defense", "Sees difference as a threat; us vs. them.", "\"Our way is the right way.\""],
                            ["Minimization", "Admits difference but stresses sameness.", "\"Deep down, we are all the same.\""],
                            ["Acceptance", "Recognizes and respects differences.", "\"Their customs make sense in their context.\""],
                            ["Adaptation", "Can shift perspective and behavior.", "\"I can adjust how I speak with them.\""],
                            ["Integration", "Moves comfortably between cultures.", "\"I feel at home in more than one culture.\""]
                        ]
                    }],
                    ["note", "Being sensitive to culture does not mean giving up your own. It means listening first, asking instead of assuming, and showing respect for differences."]
                ],
                questions: [
                    "During an online report, your audio keeps breaking up so your classmates miss your main point. What type of barrier is this, and how can you overcome it?",
                    "What is the difference between ethnocentric and ethnorelative stages in Bennett's model?",
                    "A transferee from another region says, \"Your way of celebrating fiestas is wrong; ours is better.\" Which stage of intercultural sensitivity does this show?",
                    "Give two ways a student can show cultural sensitivity when talking with classmates from different backgrounds."
                ],
                answers: [
                    "A physical (technical) barrier. Possible fixes: check the connection beforehand, move closer to the router, turn on the camera only when needed, or share notes in the chat.",
                    "In ethnocentric stages (denial, defense, minimization) a person sees their own culture as the center; in ethnorelative stages (acceptance, adaptation, integration) a person understands and respects cultures in relation to one another.",
                    "Defense: the speaker treats the difference as a threat and sees their own culture as superior.",
                    "Any two: listen without judging, ask respectful questions instead of assuming, avoid stereotypes and offensive jokes, learn simple greetings or customs of others, use clear language and avoid slang the other person may not know."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Communication Breakdown and Intercultural Communication Activity\", done in pairs. You will diagnose communication breakdowns and practice responding with cultural sensitivity. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Part A: Diagnose the breakdown"],
                ["p", "Read each situation with your partner. Name the barrier and write one way to fix it."],
                ["bullet", "1. A Grade 11 student explains a computer error to her lola using words like \"cache\", \"RAM\", and \"reboot\"."],
                ["bullet", "2. A student cannot focus on the lecture because he skipped breakfast and has a headache."],
                ["bullet", "3. Two friends argue; one keeps interrupting because she is still angry about an earlier joke."],
                ["bullet", "4. A foreign exchange student is confused when classmates say \"Mamaya na lang\" and do not come back for an hour."],
                ["h", "Part B: Intercultural role-play"],
                ["bullet", "Step 1: Choose a situation: welcoming a classmate from another region or country, or working on a project with a classmate who speaks a different first language."],
                ["bullet", "Step 2: Act out a 1-minute conversation twice: first showing an ethnocentric stage (denial, defense, or minimization), then showing an ethnorelative stage (acceptance, adaptation, or integration)."],
                ["bullet", "Step 3: Write 3-4 sentences on what changed in the words, tone, and body language between the two versions."],
                ["h", "Before you submit, check that"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Criteria", "What a good answer shows"],
                        ["Barrier named", "Each situation is matched to the correct type of barrier."],
                        ["Solution", "Each fix is practical and addresses the cause of the barrier."],
                        ["Role-play", "The two versions clearly show different stages of Bennett's model."],
                        ["Reflection", "Explains specific differences in language and behavior."]
                    ]
                }],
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
                ["p", "Answer key for Part A: 1 semantic (jargon), 2 physiological, 3 psychological, 4 cultural (different ideas about time)."]
            ],
            quiz: [
                {
                    question: "A speaker uses the word \"bias\" in a statistics talk, but the audience understands it as \"unfair prejudice.\" What type of barrier is this?",
                    choices: ["Physical barrier", "Semantic barrier", "Physiological barrier", "Cultural barrier"],
                    answer: 1,
                    explanation: "The word carries a different meaning for the speaker and the listeners, which is a semantic (language) barrier."
                },
                {
                    question: "A student cannot hear the teacher clearly because of a construction project beside the classroom. Which barrier is this?",
                    choices: ["Psychological barrier", "Semantic barrier", "Cultural barrier", "Physical barrier"],
                    answer: 3,
                    explanation: "Noise from the environment is a physical barrier."
                },
                {
                    question: "A student says, \"Different cultures are interesting, but deep down everyone is basically the same as us.\" Which stage of Bennett's model does this show?",
                    choices: ["Minimization", "Integration", "Denial", "Adaptation"],
                    answer: 0,
                    explanation: "Minimization admits that differences exist but stresses sameness, often using one's own culture as the standard."
                },
                {
                    question: "Which response best shows cultural sensitivity when a classmate from Mindanao explains a custom you have never heard of?",
                    choices: ["\"That's weird. We don't do that here.\"", "\"Everyone from Mindanao does that, right?\"", "\"Interesting! Can you tell me more about what it means to your family?\"", "\"Our way is simpler, you should try it.\""],
                    answer: 2,
                    explanation: "Asking a respectful question shows openness and avoids judging or stereotyping, which are signs of an ethnorelative attitude."
                },
                {
                    question: "Which is the best way to overcome a psychological barrier during a disagreement with a friend?",
                    choices: ["Use more technical words", "Calm down first and listen actively before responding", "Move to a quieter room", "Speak louder so your friend hears you"],
                    answer: 1,
                    explanation: "Psychological barriers come from emotions and attitudes, so managing your emotions and listening without judgment addresses the cause."
                }
            ]
        },
        {
            title: "Speech Context and Styles",
            description: "Applying appropriate language in different situations",
            term: "2nd Quarter",
            assignment: "Audience Analysis Worksheet",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This is your class assignment \"Audience Analysis Worksheet\". Complete the worksheet below and submit it in the Assignments tab as a document or a clear photo of your handwritten work."],
                ["h", "Task"],
                ["p", "Choose ONE of the three speaking situations below. Analyze the audience and situation, then decide on the speech context and speech style you should use."],
                ["bullet", "A: Explaining a new school policy on ID wearing to Grade 7 students during their homeroom."],
                ["bullet", "B: Asking the barangay council to support your class's tree-planting project."],
                ["bullet", "C: Giving a short welcome message to parents during a Family Day program."],
                ["h", "Worksheet parts"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Part", "What to write"],
                        ["1. Audience profile", "Age, number of listeners, background, what they already know about the topic, and what they care about."],
                        ["2. Occasion", "Place, time, length of the talk, and how formal the event is."],
                        ["3. Purpose", "What you want the audience to know, feel, or do after you speak."],
                        ["4. Speech context", "Intrapersonal, interpersonal (dyad or small group), public, or mass; explain why."],
                        ["5. Speech style", "Frozen, formal, consultative, casual, or intimate; explain why it fits."],
                        ["6. Sample lines", "Write an opening line in your chosen style and rewrite it in an inappropriate style to show the difference."]
                    ]
                }],
                ["h", "How it is checked (20 points)"],
                ["term", "Audience and occasion (6 pts)", "specific, realistic details about the listeners and the setting."],
                ["term", "Context and style (8 pts)", "correct context and style for the situation, with clear reasons."],
                ["term", "Sample lines (4 pts)", "the two versions clearly show the difference between appropriate and inappropriate style."],
                ["term", "Clarity (2 pts)", "complete sentences, neat and organized work."],
                ["note", "The same message can be appropriate or inappropriate depending on who is listening. Let the audience and occasion guide your choice of style."]
            ],
            quiz: [
                {
                    question: "A class president delivers a speech to the whole student body during the flag ceremony. What speech context is this?",
                    choices: ["Interpersonal (dyad)", "Public", "Mass communication", "Intrapersonal"],
                    answer: 1,
                    explanation: "One person speaks to a large audience gathered in one place, which is public communication."
                },
                {
                    question: "Before answering a tough question in an interview, you silently tell yourself, \"Relax, think of an example first.\" What speech context is this?",
                    choices: ["Intrapersonal", "Interpersonal (small group)", "Public", "Mass communication"],
                    answer: 0,
                    explanation: "Talking to yourself in your mind is intrapersonal communication."
                },
                {
                    question: "A student consults the school nurse about a recurring headache. Which speech style is most appropriate?",
                    choices: ["Frozen", "Intimate", "Casual", "Consultative"],
                    answer: 3,
                    explanation: "Seeking advice from a professional calls for the consultative style, which is polite and semi-formal."
                },
                {
                    question: "Which example uses the frozen style?",
                    choices: ["Chatting with classmates at the canteen", "Reciting the Panunumpa sa Watawat", "Asking a teacher about a deadline", "A valedictory address"],
                    answer: 1,
                    explanation: "The pledge has fixed wording that does not change, which makes it frozen style."
                },
                {
                    question: "A student uses heavy slang and calls the principal \"pre\" while presenting a project proposal. What is the main problem?",
                    choices: ["The speech context is wrong.", "The message has too much feedback.", "The speech style does not fit the audience and occasion.", "The channel is not appropriate."],
                    answer: 2,
                    explanation: "Casual style with slang is not suitable for a formal presentation to the principal; the style should match the audience and occasion."
                }
            ]
        },
        {
            title: "Speech Acts",
            description: "Locutionary, illocutionary, and perlocutionary acts",
            term: "2nd Quarter",
            assignment: "Speech Acts Activity",
            handout: {
                objectives: [
                    "explain what a speech act is according to J. L. Austin;",
                    "distinguish locutionary, illocutionary, and perlocutionary acts;",
                    "classify utterances using John Searle's five types of illocutionary acts;",
                    "respond appropriately to speech acts in everyday situations."
                ],
                content: [
                    ["h", "1. Words that do things"],
                    ["p", "When we speak, we do not only say things; we also do things. Promising, apologizing, ordering, and inviting are all actions performed through words. The philosopher J. L. Austin explained this idea in his lectures published as How to Do Things with Words (1962). An utterance that performs an action is called a speech act."],
                    ["h", "2. Austin's three levels of a speech act"],
                    ["term", "Locutionary act", "the actual utterance: the words said, with their literal meaning."],
                    ["term", "Illocutionary act", "the speaker's intention, or what the speaker is doing by saying it (requesting, warning, promising)."],
                    ["term", "Perlocutionary act", "the effect of the utterance on the listener (the listener feels, thinks, or does something)."],
                    ["table", {
                        widths: [0.24, 0.38, 0.38],
                        labels: true,
                        rows: [
                            ["Level", "Example 1", "Example 2"],
                            ["Locution", "\"It's cold in here.\"", "\"I'll be at your recital on Saturday.\""],
                            ["Illocution", "Request to close the window", "Promise to attend"],
                            ["Perlocution", "A classmate closes the window.", "The friend feels supported and happy."]
                        ]
                    }],
                    ["p", "Notice that the literal words and the intention can differ. \"It's cold in here\" looks like a statement, but it works as a request. This is called an indirect speech act."],
                    ["h", "3. Searle's classification of illocutionary acts"],
                    ["p", "The philosopher John Searle built on Austin's work and grouped illocutionary acts into five types (1976)."],
                    ["table", {
                        widths: [0.2, 0.42, 0.38],
                        labels: true,
                        rows: [
                            ["Type", "The speaker...", "Example"],
                            ["Assertive", "states what they believe is true", "\"The quiz is on Friday.\""],
                            ["Directive", "tries to get the listener to do something", "\"Please pass your papers.\""],
                            ["Commissive", "commits to a future action", "\"I promise to finish my part tonight.\""],
                            ["Expressive", "expresses feelings or attitudes", "\"Salamat po sa tulong ninyo.\""],
                            ["Declaration", "changes a situation by saying it", "\"I now declare the meeting open.\""]
                        ]
                    }],
                    ["p", "Declarations only work when the speaker has the authority and the setting is right, e.g. a judge sentencing, an officiant pronouncing a couple married, or a chairperson adjourning a meeting."],
                    ["h", "4. Using speech acts well"],
                    ["bullet", "Listen for the intention, not only the words; ask if you are unsure what someone means."],
                    ["bullet", "Choose polite forms for directives, e.g. \"Could you...\" or \"Pakiabot naman...\"."],
                    ["bullet", "Keep your commissives; a promise is an action that others will rely on."],
                    ["note", "The same words can be different speech acts in different contexts. \"The door is open\" can be a statement of fact, a request to close it, or an invitation to come in."]
                ],
                questions: [
                    "Your mother says, \"Your room looks like a typhoon passed by.\" Identify the locutionary, illocutionary, and perlocutionary acts.",
                    "What is the difference between an illocutionary and a perlocutionary act?",
                    "Classify this utterance using Searle's types: \"I will return your notebook tomorrow.\"",
                    "Why can only certain people perform declarations such as \"I declare classes suspended\"?"
                ],
                answers: [
                    "Locution: the literal statement about the messy room. Illocution: an indirect request or order to clean the room. Perlocution: you clean your room (or feel embarrassed).",
                    "The illocutionary act is the speaker's intention in saying something; the perlocutionary act is the actual effect on the listener.",
                    "Commissive: the speaker commits to a future action (a promise).",
                    "A declaration changes reality only when the speaker has the proper authority and the situation is appropriate; for example, only an official with authority can suspend classes."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Speech Acts Activity\". You will collect real speech acts from your day and analyze them using Austin's three levels and Searle's five types. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: Speech act log"],
                ["bullet", "Step 1: For one day, listen for five utterances at home, in school, or online (a teacher's instruction, a friend's invitation, a parent's reminder, a store sign, a vlogger's line)."],
                ["bullet", "Step 2: Write each one down exactly as it was said."],
                ["bullet", "Step 3: For each, identify the locutionary, illocutionary, and perlocutionary act."],
                ["bullet", "Step 4: Classify the illocutionary act as assertive, directive, commissive, expressive, or declaration."],
                ["bullet", "Step 5: Mark one utterance that is an indirect speech act (the words and intention are different) and explain how you knew."],
                ["h", "Sample log entry"],
                ["table", {
                    widths: [0.22, 0.2, 0.22, 0.2, 0.16],
                    labels: false,
                    rows: [
                        ["Locution", "Illocution", "Perlocution", "Searle type", "Indirect?"],
                        ["\"Ang ingay naman dito.\"", "Request to be quiet", "Classmates lower their voices", "Directive", "Yes"],
                        ["\"Congrats sa contest!\"", "Congratulating", "Friend feels proud", "Expressive", "No"]
                    ]
                }],
                ["h", "Before you submit, check that"],
                ["term", "Accurate levels", "the illocution names an action (request, promise, warning), not just a restatement of the words."],
                ["term", "Correct type", "each Searle type matches the speaker's intention."],
                ["term", "Variety", "your five entries include at least three different Searle types."],
                ["note", "Compare your log with a classmate's. If you classified the same kind of utterance differently, discuss what context clues might change the speech act."],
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
                    question: "A teacher says, \"Some of you still haven't submitted your projects.\" The students rush to finish and submit. The students' rushing is an example of which act?",
                    choices: ["Locutionary act", "Illocutionary act", "Perlocutionary act", "Declaration"],
                    answer: 2,
                    explanation: "The effect of the utterance on the listeners is the perlocutionary act."
                },
                {
                    question: "Who first introduced the theory of locutionary, illocutionary, and perlocutionary acts?",
                    choices: ["John Searle", "J. L. Austin", "Martin Joos", "Milton Bennett"],
                    answer: 1,
                    explanation: "J. L. Austin introduced these three levels in How to Do Things with Words (1962); Searle later classified illocutionary acts."
                },
                {
                    question: "\"I'm really sorry for being late to our meeting.\" Which type of illocutionary act is this?",
                    choices: ["Expressive", "Commissive", "Assertive", "Directive"],
                    answer: 0,
                    explanation: "An apology expresses the speaker's feelings or attitude, so it is expressive."
                },
                {
                    question: "The judge says, \"I find the accused not guilty.\" Which type of speech act is this?",
                    choices: ["Assertive", "Directive", "Commissive", "Declaration"],
                    answer: 3,
                    explanation: "Said by someone with authority in the right setting, the words change the situation, which makes it a declaration."
                },
                {
                    question: "At dinner, a guest says, \"Can you reach the rice?\" What is the illocutionary act?",
                    choices: ["Asking about the listener's ability", "Requesting the listener to pass the rice", "Stating a fact about the rice", "Promising to eat the rice"],
                    answer: 1,
                    explanation: "Although phrased as a question about ability, the speaker's intention is a polite request, which makes it an indirect directive."
                }
            ]
        },
        {
            title: "Communicative Strategies",
            description: "Nomination, topic control, turn-taking, and repair",
            term: "3rd Quarter",
            assignment: "Communicative Strategies Activity",
            handout: {
                objectives: [
                    "identify the seven communicative strategies used in conversation;",
                    "explain how each strategy keeps an interaction smooth and effective;",
                    "use appropriate communicative strategies in group discussions and conversations."
                ],
                content: [
                    ["h", "1. Why communicative strategies matter"],
                    ["p", "A conversation is like a game with unwritten rules. Speakers decide when to start a topic, who speaks next, how long to stay on a topic, and how to end. Communicative strategies are the techniques speakers use to start, keep, and close a conversation smoothly so that all participants understand each other."],
                    ["h", "2. The seven communicative strategies"],
                    ["term", "Nomination", "opening a new topic or introducing a topic to start the conversation, e.g. \"Have you heard about the new science fair rules?\""],
                    ["term", "Restriction", "limiting what the other person can say, usually by setting conditions or choices, e.g. \"Answer in one word: yes or no.\""],
                    ["term", "Turn-taking", "deciding and recognizing who speaks next, so that each person has a chance and no one talks over others."],
                    ["term", "Topic control", "keeping the conversation on the topic, often by the person leading it, e.g. a facilitator asking questions only about the agenda."],
                    ["term", "Topic shifting", "moving from one topic to another, ideally with a transition, e.g. \"Speaking of projects, what about our Oral Com report?\""],
                    ["term", "Repair", "fixing a problem in speaking, hearing, or understanding, e.g. \"Sorry, I mean Thursday, not Tuesday.\""],
                    ["term", "Termination", "ending the conversation politely using verbal and nonverbal signals, e.g. \"I have to go, see you in class!\""],
                    ["h", "3. Strategies in a group discussion"],
                    ["table", {
                        widths: [0.22, 0.48, 0.3],
                        labels: true,
                        rows: [
                            ["Strategy", "Sample line", "Purpose"],
                            ["Nomination", "\"Let's talk about the theme for our booth.\"", "Starts the topic"],
                            ["Restriction", "\"Each person, give just one idea.\"", "Sets limits"],
                            ["Turn-taking", "\"Ana, your turn. Then Ben.\"", "Gives everyone a chance"],
                            ["Topic control", "\"Let's stay on the booth first.\"", "Keeps focus"],
                            ["Topic shifting", "\"Now that's settled, on to the budget.\"", "Moves on smoothly"],
                            ["Repair", "\"Wait, did you say 50 or 15 pesos?\"", "Clears confusion"],
                            ["Termination", "\"Okay, we're done. Thanks, everyone!\"", "Closes politely"]
                        ]
                    }],
                    ["h", "4. Tips for good conversations"],
                    ["bullet", "Watch for turn-taking cues: pauses, eye contact, and a falling tone often signal that a speaker is done."],
                    ["bullet", "Do not monopolize the conversation; invite quieter members to share."],
                    ["bullet", "Use repair politely; asking \"Can you say that again?\" is better than pretending to understand."],
                    ["bullet", "Signal topic shifts and endings so others are not confused or offended."],
                    ["note", "Strategies are chosen based on the situation. A teacher leading a class discussion uses more restriction and topic control than friends chatting at lunch."]
                ],
                questions: [
                    "Which strategy is used when a moderator says, \"Please limit your answer to one minute\"?",
                    "How is topic control different from topic shifting?",
                    "In a conversation, you realize you gave the wrong date for the quiz. What strategy should you use, and what might you say?",
                    "Why is turn-taking important in a group discussion?"
                ],
                answers: [
                    "Restriction: the moderator sets a limit on how participants respond.",
                    "Topic control keeps the conversation on one topic; topic shifting moves it to a new topic.",
                    "Repair. Example: \"Sorry, I made a mistake. The quiz is on the 15th, not the 13th.\"",
                    "It gives everyone a fair chance to speak, prevents people from talking over each other, and helps the group hear all ideas."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Communicative Strategies Activity\", done in groups of four or five. You will hold a short discussion and observe which communicative strategies are used. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: Fishbowl discussion"],
                ["bullet", "Step 1: Choose one topic: \"Should cellphones be allowed during class breaks?\", \"Best way to celebrate our section's Christmas party\", or \"How to reduce plastic waste in the canteen\"."],
                ["bullet", "Step 2: Assign roles: one facilitator, two or three discussants, and one observer."],
                ["bullet", "Step 3: Hold a 5-minute discussion. The facilitator must open the topic, give turns, keep the group on topic, shift to a second question, and close the discussion."],
                ["bullet", "Step 4: The observer tallies each strategy used and writes down one example line for each."],
                ["bullet", "Step 5: Switch roles and repeat with a new topic if time allows."],
                ["h", "Observer's tally sheet"],
                ["table", {
                    widths: [0.26, 0.14, 0.6],
                    labels: true,
                    rows: [
                        ["Strategy", "Tally", "Example line heard"],
                        ["Nomination", "", ""],
                        ["Restriction", "", ""],
                        ["Turn-taking", "", ""],
                        ["Topic control", "", ""],
                        ["Topic shifting", "", ""],
                        ["Repair", "", ""],
                        ["Termination", "", ""]
                    ]
                }],
                ["h", "Reflection"],
                ["p", "Each member writes 3-4 sentences: Which strategy did your group use most? Which was missing? What would you do differently next time?"],
                ["note", "A good discussion shows all seven strategies. If your group had no repair, ask yourselves whether everyone really understood each other."],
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
                    question: "At the start of a meeting, the class president says, \"Let's discuss our plans for Nutrition Month.\" Which strategy is this?",
                    choices: ["Termination", "Nomination", "Repair", "Restriction"],
                    answer: 1,
                    explanation: "Opening or introducing a topic is nomination."
                },
                {
                    question: "During a discussion, a student says, \"Sorry, I meant photosynthesis, not respiration.\" Which strategy is used?",
                    choices: ["Topic shifting", "Topic control", "Turn-taking", "Repair"],
                    answer: 3,
                    explanation: "Correcting a mistake in what was said is repair."
                },
                {
                    question: "A quiz bee host tells contestants, \"Choose only from letters A, B, C, or D.\" Which strategy does the host use?",
                    choices: ["Restriction", "Nomination", "Termination", "Topic shifting"],
                    answer: 0,
                    explanation: "Setting limits on what participants may say or answer is restriction."
                },
                {
                    question: "Friends are talking about a movie when one says, \"By the way, did you finish the Gen Math worksheet?\" Which strategy is this?",
                    choices: ["Topic control", "Repair", "Topic shifting", "Restriction"],
                    answer: 2,
                    explanation: "Moving from one topic to a different topic is topic shifting."
                },
                {
                    question: "In a group, one member keeps talking and does not let others speak. Which strategy is being ignored?",
                    choices: ["Nomination", "Turn-taking", "Termination", "Repair"],
                    answer: 1,
                    explanation: "Turn-taking ensures each person gets a chance to speak; monopolizing the conversation ignores it."
                }
            ]
        },
        {
            title: "Types of Speeches",
            description: "Informative, persuasive, and entertainment speeches",
            term: "3rd Quarter",
            assignment: "Types of Speeches Activity",
            handout: {
                objectives: [
                    "distinguish informative, persuasive, and entertainment speeches by purpose;",
                    "identify kinds of informative speeches and appeals used in persuasive speeches;",
                    "outline a persuasive speech using Monroe's Motivated Sequence;",
                    "choose an appropriate speech type for a given occasion."
                ],
                content: [
                    ["h", "1. Speeches according to purpose"],
                    ["p", "Speeches can be classified by delivery (manuscript, memorized, impromptu, extemporaneous) or by purpose. This module focuses on purpose: what the speaker wants the audience to gain. Every speech has one main purpose, even if it also does a little of the others."],
                    ["table", {
                        widths: [0.2, 0.42, 0.38],
                        labels: true,
                        rows: [
                            ["Type", "Main purpose", "Examples"],
                            ["Informative", "To teach or explain; increase the audience's knowledge.", "A lecture, a report on dengue prevention, a demo on CPR."],
                            ["Persuasive", "To change beliefs, attitudes, or actions.", "A campaign speech, a talk urging people to vote or recycle."],
                            ["Entertainment", "To amuse and give enjoyment, often while making a point.", "An after-dinner speech, a toast at a debut, a funny anecdote."]
                        ]
                    }],
                    ["h", "2. Informative speeches"],
                    ["term", "About objects", "people, places, animals, or things, e.g. the tarsier of Bohol."],
                    ["term", "About processes", "how something works or is done, e.g. how to cook adobo or how vaccines work."],
                    ["term", "About events", "things that happened or are happening, e.g. the EDSA People Power Revolution."],
                    ["term", "About concepts", "ideas, theories, or principles, e.g. climate change or freedom of speech."],
                    ["p", "A good informative speech is accurate, clear, and well organized. It uses examples, visuals, and definitions, and it avoids taking sides."],
                    ["h", "3. Persuasive speeches"],
                    ["p", "Aristotle described three modes of persuasion that speakers still use today:"],
                    ["term", "Ethos", "credibility: the audience trusts the speaker's character and knowledge."],
                    ["term", "Pathos", "emotion: the speaker connects with the audience's feelings and values."],
                    ["term", "Logos", "logic: the speaker gives reasons, facts, and evidence."],
                    ["p", "Alan Monroe's Motivated Sequence is a common way to organize a persuasive speech:"],
                    ["table", {
                        widths: [0.08, 0.22, 0.7],
                        labels: true,
                        rows: [
                            ["#", "Step", "What the speaker does"],
                            ["1", "Attention", "Grabs interest with a story, question, or striking fact."],
                            ["2", "Need", "Shows that a problem exists and affects the audience."],
                            ["3", "Satisfaction", "Presents a solution to the problem."],
                            ["4", "Visualization", "Helps the audience picture the results of acting or not acting."],
                            ["5", "Action", "Tells the audience exactly what to do."]
                        ]
                    }],
                    ["h", "4. Entertainment speeches"],
                    ["p", "Entertainment speeches aim to make the audience enjoy the moment. They are light and lively, use humor, stories, and vivid language, and still have a clear central idea. Humor should fit the audience and occasion and should never insult a person or group."],
                    ["note", "Identify your purpose before you write. Ask: Do I want my audience to learn something, to believe or do something, or to enjoy themselves?"]
                ],
                questions: [
                    "A student explains the steps in filing for a PhilSys national ID. What type of speech is this, and what kind?",
                    "Name Aristotle's three modes of persuasion and give a one-line example of each.",
                    "List the five steps of Monroe's Motivated Sequence in order.",
                    "Why should humor in an entertainment speech be chosen carefully?"
                ],
                answers: [
                    "An informative speech about a process.",
                    "Ethos (credibility), e.g. \"As a nurse for ten years...\"; pathos (emotion), e.g. a moving story about a flood victim; logos (logic), e.g. citing data from an official source.",
                    "Attention, need, satisfaction, visualization, action.",
                    "Humor that does not fit the audience or that insults a person or group can offend listeners and distract from the speaker's message."
                ]
            },
            activity: [
                ["p", "This Learning Activity is your class assignment, \"Types of Speeches Activity\". You will plan three short speeches on the same topic, one for each purpose, to see how purpose changes content and language. Submit your work in the Assignments tab before the deadline your teacher sets."],
                ["h", "Task: One topic, three purposes"],
                ["bullet", "Step 1: Choose one broad topic: \"social media\", \"Filipino food\", \"public transportation\", or \"saving money\"."],
                ["bullet", "Step 2: Write a specific purpose statement for each speech type, e.g. Informative: \"To explain how jeepney routes are planned.\""],
                ["bullet", "Step 3: For the informative speech, list three main points and the kind of informative speech it is (object, process, event, or concept)."],
                ["bullet", "Step 4: For the persuasive speech, write one sentence for each step of Monroe's Motivated Sequence, and label where you use ethos, pathos, and logos."],
                ["bullet", "Step 5: For the entertainment speech, write a funny or lively opening (3-4 sentences) that still connects to a central idea."],
                ["bullet", "Step 6: Deliver one of the three openings to a partner for 30 seconds. Your partner guesses its purpose."],
                ["h", "Before you submit, check that"],
                ["table", {
                    widths: [0.3, 0.7],
                    labels: true,
                    rows: [
                        ["Criteria", "What it looks like"],
                        ["Clear purposes", "The three purpose statements are clearly different."],
                        ["Informative", "Main points are factual, organized, and do not take sides."],
                        ["Persuasive", "All five Monroe steps are present and in order; appeals are labeled."],
                        ["Entertainment", "Light and engaging; humor is respectful and fits the topic."]
                    ]
                }],
                ["note", "If your partner could not guess the purpose of your opening, revise it so the purpose is obvious within the first few lines."],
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
                    question: "A health worker explains to residents how dengue spreads and how to recognize its symptoms. What type of speech is this?",
                    choices: ["Persuasive", "Entertainment", "Informative", "Impromptu"],
                    answer: 2,
                    explanation: "The main purpose is to increase the audience's knowledge, so it is an informative speech."
                },
                {
                    question: "A candidate ends her speech with, \"So on Monday, write my name on your ballot!\" Which step of Monroe's Motivated Sequence is this?",
                    choices: ["Need", "Visualization", "Satisfaction", "Action"],
                    answer: 3,
                    explanation: "Telling the audience exactly what to do is the action step."
                },
                {
                    question: "A speaker says, \"As a doctor who has treated hundreds of heatstroke patients, I urge you to drink enough water.\" Which mode of persuasion is mainly used?",
                    choices: ["Ethos", "Pathos", "Logos", "Kairos"],
                    answer: 0,
                    explanation: "The speaker builds credibility through experience, which is ethos."
                },
                {
                    question: "Which occasion calls for an entertainment speech?",
                    choices: ["A seminar on first aid", "A toast at a friend's 18th birthday party", "A debate on the minimum wage", "A briefing on the evacuation plan"],
                    answer: 1,
                    explanation: "A birthday toast aims to give enjoyment and celebrate, which fits an entertainment speech."
                },
                {
                    question: "A student talks about the theory of supply and demand. Which kind of informative speech is this?",
                    choices: ["Speech about an object", "Speech about an event", "Speech about a process", "Speech about a concept"],
                    answer: 3,
                    explanation: "Supply and demand is an idea or theory, so it is a speech about a concept."
                }
            ]
        },
        {
            title: "Principles of Speech Writing",
            description: "Audience analysis, outlining, and drafting a speech",
            term: "3rd Quarter",
            assignment: "Speech Outline",
            handout: {
                objectives: [
                    "describe the steps in writing a speech;",
                    "conduct an audience analysis using demographic and situational information;",
                    "organize ideas using an appropriate pattern and outline;",
                    "write and revise a speech for clarity, focus, and impact."
                ],
                content: [
                    ["h", "1. The speech writing process"],
                    ["p", "Good speeches are planned, not improvised. Writing a speech is a process: you analyze the audience, choose and narrow a topic, gather information, organize your ideas into an outline, write the introduction, body, and conclusion, and then edit and revise."],
                    ["h", "2. Audience analysis"],
                    ["p", "Audience analysis means learning about your listeners so you can adapt your message to them. You already practiced this with speech contexts and styles; in speech writing it guides your topic, examples, and language."],
                    ["term", "Demographic", "age, sex, grade level, culture, religion, economic status, and language of the audience."],
                    ["term", "Situational", "size of the audience, time, venue, occasion, and how much the audience already knows."],
                    ["term", "Psychological", "the audience's values, beliefs, attitudes, and interests related to your topic."],
                    ["h", "3. Purpose, topic, and thesis"],
                    ["term", "General purpose", "to inform, to persuade, or to entertain."],
                    ["term", "Specific purpose", "exactly what you want the audience to know or do, e.g. \"To persuade my classmates to bring reusable water bottles.\""],
                    ["term", "Thesis statement", "one sentence that states the main message of the whole speech."],
                    ["p", "Narrow broad topics so they fit your time limit. \"Climate change\" is too broad for five minutes; \"How our school can reduce plastic waste\" is manageable. Gather information from reliable sources such as books, government and academic websites, and interviews with experts, and note your sources."],
                    ["h", "4. Organizing the body: patterns"],
                    ["table", {
                        widths: [0.26, 0.4, 0.34],
                        labels: true,
                        rows: [
                            ["Pattern", "How ideas are arranged", "Good for"],
                            ["Chronological", "In time order, step by step", "History, processes"],
                            ["Topical", "By subtopics or categories", "Most informative topics"],
                            ["Spatial", "By location or direction", "Places, layouts"],
                            ["Causal", "Cause and effect", "Issues and their results"],
                            ["Problem-solution", "A problem, then its solution", "Persuasive speeches"],
                            ["Comparison-contrast", "Similarities and differences", "Choosing between options"]
                        ]
                    }],
                    ["h", "5. Outlining and drafting"],
                    ["p", "An outline is the skeleton of your speech. Use Roman numerals for the introduction, body, and conclusion; capital letters for main points; and numbers for supporting details. Then draft each part:"],
                    ["bullet", "Introduction: an attention-getter, the thesis, and a preview of main points."],
                    ["bullet", "Body: two to four main points with evidence and examples, connected by transitions."],
                    ["bullet", "Conclusion: a summary of main points and a strong closing line or call to action."],
                    ["h", "6. Editing and revising"],
                    ["p", "Read your draft aloud and revise it. Speech coach Andrew Dlugan suggests six principles for editing a speech: focus, clarity, concision, continuity, variety, and impact and imagery. In practice: keep only what supports the thesis, use short and familiar words, cut repetition, link ideas smoothly, vary sentence length, and make key lines vivid and memorable."],
                    ["note", "Write for the ear, not the eye. Listeners cannot reread a sentence, so use short sentences, signposts like \"First...\" and \"Finally...\", and repeat your key message."]
                ],
                questions: [
                    "What are the three kinds of audience analysis? Give one example question for each.",
                    "Narrow the topic \"technology\" into a specific purpose for a 5-minute speech to Grade 11 students.",
                    "Which organizational pattern would you use for a speech on how to prepare a go-bag for earthquakes? Why?",
                    "Why is it important to read your speech draft aloud when revising?"
                ],
                answers: [
                    "Demographic (e.g. \"How old are my listeners?\"), situational (e.g. \"How many people and where?\"), and psychological (e.g. \"What do they already believe about the topic?\").",
                    "Answers vary. Example: \"To inform Grade 11 students how to protect their personal data on social media apps.\"",
                    "Chronological, because preparing a go-bag is a process with steps done in order.",
                    "A speech is meant to be heard; reading aloud reveals long sentences, awkward words, and weak transitions that are hard for listeners to follow."
                ]
            },
            activity: [
                ["p", "This is your class assignment \"Speech Outline\". Prepare a full-sentence outline for a 3-5 minute speech and submit it in the Assignments tab as a document or PDF. You will use this outline for your Prepared Speech Performance in the next module."],
                ["h", "Task"],
                ["bullet", "Step 1: Choose a topic that matters to you and to Grade 11 students. Decide whether your general purpose is to inform or to persuade."],
                ["bullet", "Step 2: Write a short audience analysis (3-5 sentences) covering demographic, situational, and psychological factors."],
                ["bullet", "Step 3: Write your specific purpose and one-sentence thesis statement."],
                ["bullet", "Step 4: Choose an organizational pattern (chronological, topical, spatial, causal, problem-solution, or comparison-contrast) and say why it fits."],
                ["bullet", "Step 5: Write the outline using this format: I. Introduction (attention-getter, thesis, preview); II. Body (2-4 main points, each with at least one supporting detail); III. Conclusion (summary and closing line)."],
                ["bullet", "Step 6: List at least two reliable sources you used."],
                ["h", "How it is checked (30 points)"],
                ["table", {
                    widths: [0.36, 0.14, 0.5],
                    labels: true,
                    rows: [
                        ["Criteria", "Points", "Full marks if..."],
                        ["Audience analysis", "5", "All three kinds of analysis are covered with specific details."],
                        ["Purpose and thesis", "5", "Specific purpose is clear; thesis is one focused sentence."],
                        ["Organization", "8", "Pattern fits the topic; main points are parallel and logical."],
                        ["Introduction and conclusion", "6", "Strong attention-getter, preview, summary, and closing line."],
                        ["Support and sources", "4", "Details are relevant; at least two reliable sources are listed."],
                        ["Mechanics", "2", "Correct outline format, grammar, and spelling."]
                    ]
                }],
                ["note", "Keep your topic narrow enough for 3-5 minutes. Two or three well-supported main points are better than six rushed ones."]
            ],
            quiz: [
                {
                    question: "A speaker finds out that most of the audience are senior citizens who speak mainly Cebuano. What kind of audience analysis is this?",
                    choices: ["Situational analysis", "Demographic analysis", "Psychological analysis", "Topic analysis"],
                    answer: 1,
                    explanation: "Age and language are demographic characteristics of the audience."
                },
                {
                    question: "Which is the best thesis statement for a short persuasive speech?",
                    choices: ["\"Plastic.\"", "\"Today I will talk about many things about the environment.\"", "\"Our school should ban single-use plastic in the canteen to reduce waste.\"", "\"What is plastic made of?\""],
                    answer: 2,
                    explanation: "A thesis is one clear, focused sentence that states the main message; the others are too vague or are not statements."
                },
                {
                    question: "A speech describes the different areas of a museum from the entrance to the exit. Which organizational pattern is used?",
                    choices: ["Spatial", "Causal", "Chronological", "Problem-solution"],
                    answer: 0,
                    explanation: "Arranging ideas by location or physical layout is the spatial pattern."
                },
                {
                    question: "Which part of a speech should include an attention-getter and a preview of the main points?",
                    choices: ["Body", "Conclusion", "Bibliography", "Introduction"],
                    answer: 3,
                    explanation: "The introduction gets attention, states the thesis, and previews the main points."
                },
                {
                    question: "While revising, a student removes a funny story because it does not support the thesis. Which editing principle is applied?",
                    choices: ["Variety", "Focus", "Continuity", "Imagery"],
                    answer: 1,
                    explanation: "Focus means keeping only material that supports the main message of the speech."
                }
            ]
        },
        {
            title: "Effective Speech Delivery",
            description: "Organization, confidence, voice, and audience awareness",
            term: "3rd Quarter",
            assignment: "Prepared Speech Performance",
            // Handout: existing entry in ../handoutContent.js.
            activity: [
                ["p", "This is your class assignment \"Prepared Speech Performance\". Deliver a 3-5 minute extemporaneous speech based on your Speech Outline, record it on video, and submit the video file or link in the Assignments tab."],
                ["h", "Task"],
                ["bullet", "Step 1: Turn your Speech Outline into brief speaking notes (key words only, on one or two cards). Do not read a full script."],
                ["bullet", "Step 2: Practice out loud at least three times. Time yourself and adjust so the speech fits 3-5 minutes."],
                ["bullet", "Step 3: Practice once in front of a family member or friend and ask for one strength and one thing to improve."],
                ["bullet", "Step 4: Record your speech in one continuous take, standing, with your face and upper body visible and your voice clear."],
                ["bullet", "Step 5: Submit the video together with a 3-4 sentence self-reflection: what went well, and what you would improve."],
                ["h", "How it is checked (40 points)"],
                ["table", {
                    widths: [0.34, 0.14, 0.52],
                    labels: true,
                    rows: [
                        ["Criteria", "Points", "Full marks if..."],
                        ["Organization", "10", "Clear introduction, body, and conclusion; smooth transitions."],
                        ["Content", "8", "Main points are supported by accurate, relevant details."],
                        ["Voice", "8", "Clear articulation; varied volume, pitch, and rate; few fillers."],
                        ["Body language", "6", "Good posture, natural gestures, and expressive face."],
                        ["Audience rapport", "5", "Steady eye contact with the camera; speaks to, not at, the audience."],
                        ["Time and reflection", "3", "Within 3-5 minutes; honest, specific self-reflection."]
                    ]
                }],
                ["note", "Look into the camera as if it were your audience. Glance at your notes only between ideas, then look back up."]
            ],
            quiz: [
                {
                    question: "A news anchor reads the evening news word for word from a teleprompter. Which type of delivery is this?",
                    choices: ["Impromptu", "Extemporaneous", "Memorized", "Manuscript"],
                    answer: 3,
                    explanation: "Reading a prepared text word for word is manuscript delivery."
                },
                {
                    question: "A student practices her report many times and delivers it using only a few key words on a card. Which type of delivery is this?",
                    choices: ["Extemporaneous", "Manuscript", "Impromptu", "Memorized"],
                    answer: 0,
                    explanation: "Prepared, practiced delivery from brief notes is extemporaneous."
                },
                {
                    question: "A speaker talks in the same flat tone and speed throughout, and the audience gets bored. Which principle of delivery should the speaker improve?",
                    choices: ["Stage presence", "Modulation", "Articulation", "Organization"],
                    answer: 1,
                    explanation: "Modulation is varying volume, pitch, and rate to keep listeners interested."
                },
                {
                    question: "Which is the best way to manage speech anxiety before a speech?",
                    choices: ["Avoid practicing so you sound natural", "Memorize the audience's names", "Prepare well, practice aloud, and breathe slowly before starting", "Read your speech quickly to finish sooner"],
                    answer: 2,
                    explanation: "Preparation, practice, and slow breathing help turn nervous energy into confident delivery."
                },
                {
                    question: "Which part of a speech should summarize the main points and end with a memorable line or call to action?",
                    choices: ["Introduction", "Body", "Transition", "Conclusion"],
                    answer: 3,
                    explanation: "The conclusion summarizes the main points and closes with a memorable line or call to action."
                }
            ]
        }
    ]
};
