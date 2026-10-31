// Inquiries, Investigations and Immersion (III): planning, doing, and
// presenting a research study. Format: see index.js.

export default {
    code: "III",
    modules: [
        {
            title: "Identifying a Research Problem",
            description: "Choosing a topic, writing research questions, variables, and hypotheses",
            term: "1st Term",
            handout: {
                objectives: [
                    "narrow a broad topic into a researchable problem;",
                    "write clear research questions and identify variables;",
                    "state null and alternative hypotheses for a quantitative study."
                ],
                content: [
                    ["h", "1. From topic to problem"],
                    ["p", "Start broad and narrow down: Social media -> Social media and students -> Time spent on social media and the academic performance of Grade 12 students in one school. A good research problem is specific, can be answered with data you can collect, and matters to someone."],
                    ["p", "The FINER criteria help judge a question: Feasible (time, money, skills), Interesting, Novel (adds something new), Ethical, and Relevant."],
                    ["h", "2. Research questions"],
                    ["p", "Research questions are usually a general question followed by specific ones. Example: General: What is the relationship between daily social media use and academic performance? Specific: (1) How many hours a day do respondents spend on social media? (2) What is their general weighted average? (3) Is there a significant relationship between the two?"],
                    ["h", "3. Variables"],
                    ["table", {
                        widths: [0.28, 0.72],
                        labels: true,
                        rows: [
                            ["Variable", "Meaning and example"],
                            ["Independent", "The presumed cause, or what the researcher changes: hours of social media use."],
                            ["Dependent", "The presumed effect, or what is measured: academic performance."],
                            ["Controlled", "Kept the same so it does not affect the result: same grade level and school."]
                        ]
                    }],
                    ["h", "4. Hypotheses"],
                    ["term", "Null hypothesis (Ho)", "There is no significant relationship (or difference). Example: There is no significant relationship between social media use and academic performance."],
                    ["term", "Alternative hypothesis (Ha)", "There is a significant relationship (or difference)."],
                    ["note", "Qualitative studies usually do not test hypotheses; they ask open questions about experiences and meanings."]
                ],
                questions: [
                    "Narrow the topic 'climate change' into a researchable problem for a senior high student.",
                    "What does each letter of FINER stand for?",
                    "In a study of whether fertilizer amount affects plant height, name the independent and dependent variables.",
                    "Write the null hypothesis for the study in item 3.",
                    "Do qualitative studies usually test hypotheses?"
                ],
                answers: [
                    "Any specific, feasible problem, for example: the waste disposal practices of households in one barangay and their awareness of climate change.",
                    "Feasible, Interesting, Novel, Ethical, Relevant.",
                    "Independent: amount of fertilizer; dependent: plant height.",
                    "There is no significant difference in plant height among the different amounts of fertilizer.",
                    "No; they usually explore open questions about experiences and meanings."
                ]
            },
            assignments: [
                { title: "Research Topic Proposal", rubric: [["Three topics narrowed to specific problems", 9], ["FINER evaluation of each", 6], ["Final choice with justification", 5]], instructions: "Propose three possible research topics related to your strand or community. Narrow each into a specific research problem, evaluate each with the FINER criteria, and choose one, explaining why. Groups submit one file listing all members." },
                { title: "Research Questions and Hypotheses", rubric: [["One general and at least three specific questions", 8], ["Variables correctly identified", 6], ["Null and alternative hypotheses correctly written", 6]], instructions: "For your chosen problem, write the research title, one general question, and at least three specific questions. Identify the independent, dependent, and controlled variables, and write the null and alternative hypotheses (or, for a qualitative study, explain why none are needed)." }
            ]
        },
        {
            title: "Review of Related Literature and Citation",
            description: "Finding sources, synthesizing literature, and citing in APA style",
            term: "1st Term",
            handout: {
                objectives: [
                    "find and evaluate sources for a review of related literature;",
                    "synthesize sources instead of only summarizing them;",
                    "cite sources in APA 7th edition style and avoid plagiarism."
                ],
                content: [
                    ["h", "1. Purpose of the RRL"],
                    ["p", "The review of related literature (RRL) shows what is already known about your topic, what is still missing (the research gap), and how your study fits in. It also helps you choose your methods and explain your results later."],
                    ["h", "2. Finding and judging sources"],
                    ["p", "Use journal articles (Google Scholar, the Philippine E-Journals), books, theses, and reports from government agencies. Judge each source by its author's expertise, date (prefer the last 5 to 10 years unless it is a classic), evidence, and purpose."],
                    ["h", "3. Synthesis, not a list of summaries"],
                    ["p", "Group sources by idea. Weak: 'Santos (2021) found... Cruz (2022) found...' Better: 'Several studies link heavy social media use with lower grades (Cruz, 2022; Santos, 2021), but others found no relationship when study habits were considered (Reyes & Lim, 2023).'"],
                    ["h", "4. APA 7th edition"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Source", "Reference list format"],
                            ["Book", "Author, A. A. (Year). Title of the book in italics. Publisher."],
                            ["Journal article", "Author, A. A., & Author, B. B. (Year). Title of the article. Journal Name in Italics, volume(issue), pages. https://doi.org/..."],
                            ["Web page", "Author or Organization. (Year, Month Day). Title of the page. Site Name. URL"]
                        ]
                    }],
                    ["p", "In-text citations: one author (Santos, 2021); two authors (Santos & Cruz, 2021); three or more (Santos et al., 2021). Arrange the reference list alphabetically by the first author's surname."],
                    ["note", "Plagiarism is presenting others' words or ideas as your own. Cite every idea you take from a source, and use quotation marks with a page number for exact words."]
                ],
                questions: [
                    "What is a research gap?",
                    "Give two criteria for judging a source.",
                    "Write the in-text citation for a 2022 article by Reyes, Cruz, and Lim.",
                    "How is the reference list arranged?",
                    "What must you add when you copy an author's exact words?"
                ],
                answers: [
                    "Something about the topic that existing studies have not yet answered.",
                    "Any two: author's expertise, date, evidence, purpose.",
                    "(Reyes et al., 2022).",
                    "Alphabetically by the first author's surname.",
                    "Quotation marks and a citation with the page number."
                ]
            },
            assignments: [
                { title: "Annotated Bibliography", rubric: [["At least eight relevant, credible sources", 8], ["Correct APA 7 references", 8], ["Useful annotations (summary and relevance)", 9]], instructions: "Find at least eight credible sources for your study, at least four of them journal articles. For each, write the APA 7 reference and a three- to five-sentence annotation summarizing it and explaining how it relates to your study." },
                { title: "Synthesis Matrix", rubric: [["Matrix of at least six sources by theme", 10], ["Research gap identified", 5], ["Correct citations", 5]], instructions: "Make a synthesis matrix: list at least six sources down the side and your study's main themes across the top, and fill each cell with what the source says on that theme. Below the matrix, write one paragraph naming the research gap your study will address." },
                { title: "Review of Related Literature Draft", rubric: [["Organized by themes with synthesis", 10], ["Research gap and link to your study", 6], ["Correct in-text citations and reference list", 6], ["Clarity and grammar", 3]], instructions: "Write a three- to five-page draft of your RRL organized by theme (not source by source), ending with the research gap and how your study addresses it. Include a complete APA 7 reference list." }
            ]
        },
        {
            title: "Research Design and Sampling",
            description: "Quantitative, qualitative, and mixed designs; population, sample, and sampling techniques",
            term: "2nd Term",
            handout: {
                objectives: [
                    "choose a research design that fits the research questions;",
                    "distinguish probability and non-probability sampling techniques;",
                    "compute a sample size using Slovin's formula."
                ],
                content: [
                    ["h", "1. Research designs"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Design", "Used to"],
                            ["Descriptive (quantitative)", "Describe a group's characteristics: survey of students' study habits."],
                            ["Correlational", "Find whether two variables are related, without manipulating them."],
                            ["Experimental", "Test cause and effect by manipulating a variable, with random assignment."],
                            ["Quasi-experimental", "Test an intervention without random assignment (e.g. intact sections)."],
                            ["Phenomenology (qualitative)", "Understand people's lived experiences."],
                            ["Case study (qualitative)", "Study one person, group, or event in depth."],
                            ["Mixed methods", "Combine quantitative and qualitative data."]
                        ]
                    }],
                    ["h", "2. Population and sample"],
                    ["p", "The population is the whole group you want to study; the sample is the part you actually collect data from."],
                    ["term", "Probability sampling", "Every member has a known chance of selection: simple random, systematic (every kth person), stratified (random samples from each subgroup), cluster (random whole groups)."],
                    ["term", "Non-probability sampling", "Not random: convenience, purposive (chosen for set criteria), snowball (participants refer others), quota."],
                    ["h", "3. Slovin's formula"],
                    ["p", "n = N / (1 + N e^2), where N is the population and e is the margin of error. For N = 500 students and e = 0.05: n = 500 / (1 + 500 x 0.0025) = 500 / 2.25 = 222.2, rounded up to 223 respondents."],
                    ["note", "Always round a sample size up. Slovin's formula is a simple guide often used in school research; published studies may use other methods."]
                ],
                questions: [
                    "Which design fits the question 'What are the experiences of working students?'",
                    "What is the difference between a population and a sample?",
                    "Is choosing every 10th name on a class list probability or non-probability sampling? Name it.",
                    "Use Slovin's formula for N = 1000 and e = 0.05.",
                    "When is purposive sampling appropriate?"
                ],
                answers: [
                    "A qualitative design, such as phenomenology.",
                    "The population is the whole group of interest; the sample is the part data is collected from.",
                    "Probability sampling: systematic sampling.",
                    "n = 1000 / (1 + 2.5) = 285.7, so 286 respondents.",
                    "When participants must meet specific criteria, for example students who are also working."
                ]
            },
            assignments: [
                { title: "Research Design Justification", rubric: [["Appropriate design chosen", 6], ["Justification linked to the research questions", 8], ["Comparison with one other design", 6]], instructions: "State the research design of your study and justify it in one to two pages, linking it to your research questions. Explain why one other design would be less suitable." },
                { title: "Sampling Plan", rubric: [["Population clearly described", 4], ["Correct sample size computation", 8], ["Appropriate sampling technique with steps", 8]], instructions: "Describe your study's population and how many members it has. Compute your sample size (Slovin's formula or a method your teacher approves), choose a sampling technique, and explain step by step how you will select your respondents." },
                { title: "Sampling Techniques Exercise", rubric: [["Correct technique identified in ten scenarios", 10], ["Correct sample sizes for five populations", 10]], instructions: "Write ten short research scenarios and name the sampling technique used in each (include all eight techniques in the handout at least once). Then compute Slovin's sample size for five populations of different sizes at e = 0.05, showing your work." }
            ]
        },
        {
            title: "Data Collection and Research Ethics",
            description: "Questionnaires, interviews, validity, reliability, and informed consent",
            term: "2nd Term",
            handout: {
                objectives: [
                    "construct a questionnaire with a Likert scale and an interview guide;",
                    "explain validity and reliability of instruments;",
                    "apply ethical principles, including informed consent and data privacy."
                ],
                content: [
                    ["h", "1. Data collection instruments"],
                    ["term", "Questionnaire", "Written questions answered by respondents. A Likert scale measures agreement, for example 4 = Strongly agree, 3 = Agree, 2 = Disagree, 1 = Strongly disagree."],
                    ["term", "Interview guide", "Open-ended questions for qualitative interviews, with follow-up probes such as 'Can you tell me more about that?'"],
                    ["term", "Observation checklist", "A list of behaviors to watch for and record."],
                    ["h", "2. Validity and reliability"],
                    ["p", "Validity: the instrument measures what it is meant to measure; it is often checked by experts (content validation). Reliability: it gives consistent results; it is often checked by a pilot test and Cronbach's alpha, where 0.70 or higher is commonly accepted."],
                    ["h", "3. Writing good questions"],
                    ["bullet", "Ask one thing per item (avoid 'Do you like math and science?')."],
                    ["bullet", "Avoid leading questions ('Don't you agree that...')."],
                    ["bullet", "Use simple words your respondents understand; translate if needed."],
                    ["h", "4. Research ethics"],
                    ["table", {
                        widths: [0.3, 0.7],
                        labels: true,
                        rows: [
                            ["Principle", "In practice"],
                            ["Informed consent", "Explain the study, its risks, and the right to withdraw; get written consent. Minors need a parent's consent and their own assent."],
                            ["Voluntary participation", "No one is forced or rewarded unfairly for joining."],
                            ["Confidentiality", "Use codes instead of names; report only group results."],
                            ["Data privacy", "Collect only what you need and keep it secure, following the Data Privacy Act of 2012 (RA 10173)."]
                        ]
                    }],
                    ["note", "Never invent or change data. Honest reporting is the most important rule in research."]
                ],
                questions: [
                    "What is the difference between validity and reliability?",
                    "What Cronbach's alpha value is commonly accepted as reliable?",
                    "What is wrong with the item 'Do you study and sleep well?'",
                    "What two permissions are needed when the participant is a minor?",
                    "Which Philippine law governs the handling of personal data?"
                ],
                answers: [
                    "Validity: it measures what it should; reliability: it gives consistent results.",
                    "0.70 or higher.",
                    "It asks two things in one item (double-barreled).",
                    "A parent's or guardian's consent and the minor's own assent.",
                    "The Data Privacy Act of 2012 (RA 10173)."
                ]
            },
            assignments: [
                { title: "Research Instrument Draft", rubric: [["Items match every research question", 10], ["Well-written items with a proper scale or probes", 10], ["Clear directions and layout", 5]], instructions: "Draft your data collection instrument: a questionnaire with a Likert scale (at least 15 items) or an interview guide (at least 8 main questions with probes). Show which research question each part answers. Include directions for respondents." },
                { title: "Informed Consent and Assent Forms", rubric: [["All required parts of the consent form", 10], ["Age-appropriate assent form", 6], ["Privacy measures explained", 4]], instructions: "Write an informed consent form (for parents or adult respondents) and an assent form (for minors) for your study. Include the title and purpose, what participants will do, risks and benefits, the right to withdraw, how data will be kept confidential under the Data Privacy Act, and contact details for the researchers." }
            ]
        },
        {
            title: "Analyzing and Presenting Data",
            description: "Descriptive statistics, weighted mean, tables and graphs, and thematic analysis",
            term: "3rd Term",
            handout: {
                objectives: [
                    "compute and interpret frequency, percentage, mean, and weighted mean;",
                    "present data in properly labeled tables and graphs;",
                    "do a simple thematic analysis of interview data."
                ],
                content: [
                    ["h", "1. Descriptive statistics"],
                    ["term", "Percentage", "(frequency / total) x 100. If 18 of 60 respondents chose 'daily', that is 30%."],
                    ["term", "Mean", "The sum divided by the number of values: scores 4, 5, 3, 4, 4 have a mean of 20 / 5 = 4.0."],
                    ["term", "Standard deviation", "How spread out the values are around the mean."],
                    ["h", "2. Weighted mean for a Likert item"],
                    ["p", "Multiply each scale value by its frequency, add, and divide by the number of respondents. Example with 20 respondents: 10 chose 4, 6 chose 3, 3 chose 2, and 1 chose 1. Weighted mean = (40 + 18 + 6 + 1) / 20 = 65 / 20 = 3.25."],
                    ["table", {
                        widths: [0.35, 0.65],
                        labels: true,
                        rows: [
                            ["Mean range", "Interpretation (4-point scale)"],
                            ["3.25 to 4.00", "Strongly agree"],
                            ["2.50 to 3.24", "Agree"],
                            ["1.75 to 2.49", "Disagree"],
                            ["1.00 to 1.74", "Strongly disagree"]
                        ]
                    }],
                    ["p", "To test relationships or differences, researchers use inferential statistics such as Pearson's r (relationship) and the t-test (difference between two means)."],
                    ["h", "3. Tables and graphs"],
                    ["p", "Number and title each table above it (Table 1. Respondents' Daily Social Media Use) and each figure below it. Use bar graphs to compare categories, line graphs for change over time, and pie charts for parts of a whole. Explain every table in the text: state the highest and lowest values and what they mean."],
                    ["h", "4. Thematic analysis"],
                    ["p", "For qualitative data: transcribe the interviews, read them several times, code meaningful statements, group codes into themes, check the themes against the data, then name and describe each theme with quotes from participants (identified by codes such as P1, P2)."],
                    ["note", "A table does not explain itself: always write what the numbers mean for your research question."]
                ],
                questions: [
                    "45 of 150 respondents answered 'yes'. What percentage is this?",
                    "Find the mean of 2, 4, 4, 5, and 5.",
                    "Twenty respondents answer a 4-point item: 5 chose 4, 10 chose 3, 5 chose 2. Find the weighted mean and its interpretation.",
                    "Where do the table title and the figure title go?",
                    "What is a theme in thematic analysis?"
                ],
                answers: [
                    "30%.",
                    "4.0.",
                    "(20 + 30 + 10) / 20 = 3.00, 'Agree'.",
                    "A table title goes above the table; a figure title goes below the figure.",
                    "A pattern of meaning built from grouped codes across the data."
                ]
            },
            assignments: [
                { title: "Data Analysis Exercise", rubric: [["Correct frequencies and percentages", 6], ["Correct weighted means and interpretations", 10], ["Properly labeled table and graph", 4]], instructions: "Using the sample data set your teacher gives (or your own pilot data), compute frequencies, percentages, and weighted means for at least five Likert items, interpret each using the scale, and present the results in a properly titled table and one graph. A spreadsheet is welcome." },
                { title: "Results and Discussion Draft", rubric: [["Results presented per research question", 10], ["Correct tables and figures", 6], ["Discussion linked to the RRL", 6], ["Clarity", 3]], instructions: "Write the draft of your Results and Discussion chapter. Present the findings for each research question with tables or themes, explain what they mean, and compare them with at least three studies from your RRL." },
                { title: "Thematic Coding Practice", rubric: [["Meaningful codes from the transcript", 8], ["Codes grouped into at least three themes", 8], ["Supporting quotes for each theme", 4]], instructions: "Code an interview transcript of at least one page (from your study, or a practice interview with a classmate about their study habits, with their consent). List your codes, group them into at least three themes, and support each theme with a direct quote, using a participant code instead of a name." }
            ]
        },
        {
            title: "Conclusions, Recommendations, and the Research Defense",
            description: "Writing conclusions and recommendations, the abstract, and presenting research",
            term: "3rd Term",
            handout: {
                objectives: [
                    "write conclusions that answer the research questions;",
                    "write recommendations based on the findings;",
                    "prepare an abstract and present the study in a research defense."
                ],
                content: [
                    ["h", "1. Parts of a senior high research paper"],
                    ["table", {
                        widths: [0.22, 0.78],
                        labels: true,
                        rows: [
                            ["Chapter", "Contents (a common Philippine format)"],
                            ["1", "The Problem and Its Background: introduction, research questions, hypotheses, significance, scope"],
                            ["2", "Review of Related Literature"],
                            ["3", "Methodology: design, respondents, sampling, instruments, data collection, analysis, ethics"],
                            ["4", "Results and Discussion"],
                            ["5", "Summary, Conclusions, and Recommendations"]
                        ]
                    }],
                    ["h", "2. Conclusions and recommendations"],
                    ["p", "Conclusions answer each research question in order, based only on your findings; they do not add new data. Recommendations say what should be done because of the conclusions, and to whom (students, teachers, parents, the school, future researchers)."],
                    ["p", "Example. Finding: the mean daily social media use was 5.2 hours, and use was negatively related to grades. Conclusion: heavier social media use is associated with lower academic performance among the respondents. Recommendation: the school may hold time management seminars; future researchers may study the effect of study habits."],
                    ["h", "3. The abstract"],
                    ["p", "An abstract of about 150 to 250 words summarizes the purpose, method, main findings, and conclusion, with three to five keywords."],
                    ["h", "4. The research defense"],
                    ["bullet", "Prepare clear slides: one idea per slide, large text, tables and graphs instead of long paragraphs."],
                    ["bullet", "Divide the parts among members; everyone should understand the whole study."],
                    ["bullet", "Practice answering likely questions about your method, sample, and findings."],
                    ["bullet", "Thank the panel, listen to the whole question, and answer honestly; say 'we will consider that' if you do not know."],
                    ["note", "A correlation does not prove causation. Write 'is associated with', not 'causes', unless you did an experiment."]
                ],
                questions: [
                    "What do conclusions answer?",
                    "Can conclusions include data not found in your results?",
                    "To whom are recommendations addressed?",
                    "How long is a typical abstract?",
                    "Why should you avoid saying one variable 'causes' another in a correlational study?"
                ],
                answers: [
                    "The research questions, in order.",
                    "No; they are based only on the findings.",
                    "To the people who can act on them: students, teachers, parents, the school, future researchers.",
                    "About 150 to 250 words.",
                    "Correlation shows a relationship, not cause and effect."
                ]
            },
            assignments: [
                { title: "Conclusions and Recommendations Draft", rubric: [["One conclusion for each research question", 10], ["Recommendations based on the conclusions and addressed to specific groups", 10]], instructions: "Write the conclusions and recommendations of your study. Give one conclusion for each research question, in order, and at least five recommendations that follow from the conclusions, each addressed to a specific group." },
                { title: "Research Abstract and Defense Slides", rubric: [["Abstract of 150 to 250 words with all parts and keywords", 10], ["Clear slides covering the whole study", 10], ["List of likely panel questions with answers", 5]], instructions: "Write the abstract of your study (150 to 250 words, with three to five keywords) and prepare your defense slides (12 to 15 slides). Add a list of at least five questions the panel may ask, with your prepared answers. Submit the abstract and slides together, as one file or a ZIP." }
            ]
        }
    ]
};
